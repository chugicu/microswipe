// Écran de jeu commun à toutes les mécaniques (lot-204.md § 6.8 et § 6.10) : barre de la partie, consigne, plateau, bandeau et panneau de correction, sortie, pause et temps.
// L'écran ne fait avancer la partie que par son déroulé ; il ne montre ni étoiles ni score (lot 207).

import { annoncer } from '../../design/annonce.js';
import { ouvrirDialogue } from '../../design/dialogue.js';
import { creerIcone } from '../../design/icones.js';
import { lireDuree, lireJeton, lireLongueur, mouvementReduit } from '../../design/mouvement.js';
import { evenements as evenementsDOrientation, orientationBloquee } from '../../coquille/orientation.js';
import { ouvrirEcranEnfant } from '../../navigation/routeur.js';
import { POURCENT } from '../moteur/constantes.js';
import { creerErreurDeJeu, texte } from '../moteur/lecture.js';
import { mecaniqueDe } from './mecaniques.js';
import {
  CORRECTIONS, formater, libelleDeLEcran, progressionDeLaPartie, suiteApresCorrection, TEXTES_DU_JEU,
} from './regles-ecran.js';

// Les événements de l'écran et les champs de leur `detail` (§ 6.10) ; chaque `detail` porte `modeTest`.
export const EVENEMENTS_DU_JEU = Object.freeze({
  'partie-ouverte': Object.freeze(['partie', 'niveau', 'modeTest']),
  'question-affichee': Object.freeze(['question', 'rang', 'total', 'modeTest']),
  'reponse-appliquee': Object.freeze(['etat', 'modeTest']),
  correction: Object.freeze(['question', 'juste', 'modeTest']),
  'partie-fermee': Object.freeze(['partie', 'raison', 'modeTest']),
});

export const evenementsDuJeu = new EventTarget();

function emettre(nom, detail) {
  evenementsDuJeu.dispatchEvent(new CustomEvent(nom, { detail: Object.freeze(detail) }));
}

const geler = (valeur) => {
  if (valeur && typeof valeur === 'object') {
    Object.values(valeur).forEach(geler);
    Object.freeze(valeur);
  }
  return valeur;
};

// --- Points de branchement (un second appel remplace le premier) ---

function finParDefaut({ fin, fermerLEcran, liberer }) {
  fermerLEcran();
  annoncer(formater(TEXTES_DU_JEU.finProvisoire, { p: Math.round(fin.score * POURCENT) }));
  liberer();
}

let finDePartie = finParDefaut;
let complementDeCorrection = () => null;
let complementDeQuestion = () => null;

// Apparence de l'écran de jeu : « clair » (paillasse claire, carte encre) ou « sombre » (paillasse sombre, verre). Lue à l'ouverture de chaque partie.
export const APPARENCES_DU_JEU = Object.freeze(['clair', 'sombre']);
let apparenceDuJeu = 'clair';

export function definirApparenceDuJeu(apparence) {
  if (!APPARENCES_DU_JEU.includes(apparence)) throw creerErreurDeJeu('apparence_inconnue');
  apparenceDuJeu = apparence;
}

export function apparenceCourante() {
  return apparenceDuJeu;
}

export function definirFinDePartie(fn) {
  if (typeof fn === 'function') finDePartie = fn;
}

export function definirComplementDeCorrection(fn) {
  if (typeof fn === 'function') complementDeCorrection = fn;
}

export function definirComplementDeQuestion(fn) {
  if (typeof fn === 'function') complementDeQuestion = fn;
}

function appelerSansErreur(fn, argument) {
  try {
    const resultat = fn(argument);
    return resultat instanceof Node ? resultat : null;
  } catch (erreur) {
    console.error(erreur);
    return null;
  }
}

let ouvert = null; // { quitter(confirmer) }

// Quitter depuis le code (sortie du mode test, lot 213) ; sans partie ouverte, ne fait rien.
export function quitterLaPartie({ confirmer = true } = {}) {
  if (ouvert) ouvert.quitter(confirmer);
}

function noeud(nom, classe, parent) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (parent) parent.append(e);
  return e;
}

// Décompte du temps d'une question : il s'arrête pendant les pauses (téléphone tourné, page en arrière-plan).
function creerChrono(maintenant) {
  let cumul = 0;
  let depuis = null;
  let lance = false;
  const pauses = new Set();
  const courir = () => lance && pauses.size === 0;
  return {
    demarrer() {
      cumul = 0;
      lance = true;
      depuis = courir() ? maintenant() : null;
    },
    arreter() {
      lance = false;
      depuis = null;
    },
    pause(raison) {
      if (depuis !== null) cumul += maintenant() - depuis;
      depuis = null;
      pauses.add(raison);
    },
    reprise(raison) {
      pauses.delete(raison);
      if (courir() && depuis === null) depuis = maintenant();
    },
    // Temps écoulé jusqu'à `instant` (par défaut, maintenant), pauses déduites.
    lire(instant = maintenant()) {
      const fin = depuis === null ? 0 : Math.max(0, instant - depuis);
      return Math.max(0, Math.round(cumul + fin));
    },
    enPause: () => pauses.size > 0,
  };
}

export function ouvrirEcranDeJeu({ deroule, index, contexte = {}, modeTest = false, correction = 'immediate', sansEntree = false, aleatoire, liberer = () => {} }) {
  if (!CORRECTIONS.includes(correction)) throw creerErreurDeJeu('correction_inconnue');
  if (ouvert) ouvert.quitter(false);

  const reduit = () => mouvementReduit();
  const etatInitial = deroule.etat();
  const idPartie = etatInitial.partie;
  const ligneDuNiveau = index.niveauxParId.get(texte(contexte.niveau ?? etatInitial.niveau)) ?? {};

  // --- Mise en page ---

  const sombre = apparenceDuJeu === 'sombre';
  const racine = noeud('div', sombre ? 'ecran-jeu paillasse-sombre apparence-sombre' : 'ecran-jeu paillasse-claire');
  const zone = noeud('div', 'zone-de-jeu ecran-jeu-zone', racine);
  const barre = noeud('div', 'barre-de-partie', zone);
  const boutonQuitter = noeud('button', 'bouton-icone barre-de-partie-quitter', barre);
  boutonQuitter.type = 'button';
  boutonQuitter.setAttribute('aria-label', TEXTES_DU_JEU.quitter);
  boutonQuitter.append(creerIcone('fermer', 18));
  const progression = noeud('div', 'progression-partie', barre);
  progression.setAttribute('role', 'progressbar');
  progression.setAttribute('aria-valuemin', '0');
  const plein = noeud('span', 'progression-partie-plein', progression);
  const compteur = noeud('span', 'compteur-partie chiffres', barre);

  const consigne = texte(ligneDuNiveau.Consigne);
  if (consigne !== '') noeud('p', 'consigne-jeu', zone).textContent = consigne;

  const plateau = noeud('div', 'plateau-de-jeu', zone);
  const lue = noeud('div', 'carte-lue', zone);
  lue.setAttribute('aria-live', 'polite');
  const reserve = noeud('div', 'reserve-bandeau', zone);
  const complementSous = noeud('div', 'complement-question', reserve);

  const panneau = noeud('div', 'panneau-correction paillasse-claire', zone);
  panneau.hidden = true;
  panneau.tabIndex = -1;
  panneau.setAttribute('role', 'status');

  // --- État ---

  const chrono = creerChrono(() => performance.now());
  let active = null; // vue de la question courante
  let suivante = null; // vue construite dessous
  let bandeau = null; // { element, minuterie, animation }
  let panneauOuvert = false;
  let dialogue = null;
  let ferme = false;
  let fermeeEmise = false;
  let finEnCours = false;
  const ecouteurs = [];

  const detailDe = (champs) => ({ ...champs, modeTest });

  function fermerToutesLesVues() {
    for (const vue of [active, suivante]) if (vue) vue.detruire();
    active = null;
    suivante = null;
  }

  function emettreFermee(raison) {
    if (fermeeEmise) return;
    fermeeEmise = true;
    emettre('partie-fermee', detailDe({ partie: idPartie, raison }));
  }

  function nettoyer() {
    ecouteurs.splice(0).forEach((retirer) => retirer());
    if (bandeau) retirerBandeau(true);
    if (dialogue) {
      dialogue.fermer();
      dialogue = null;
    }
    chrono.arreter();
    fermerToutesLesVues();
    if (ouvert === controle) ouvert = null;
  }

  // Ferme l'écran ; `raison` = quittee ou terminee.
  function fermerLEcran(raison) {
    if (ferme) return;
    ferme = true;
    nettoyer();
    emettreFermee(raison);
    ecran.fermer();
  }

  // --- Vues ---

  function creerVuePour(question) {
    const mecanique = mecaniqueDe(question.mecanique);
    const ligne = index.questionsParId.get(question.id);
    const vue = mecanique.creerVue({
      question, ligne, niveau: ligneDuNiveau, index, zone, aleatoire,
      surReponse: (reponse) => surReponse(vue, question, ligne, reponse),
    });
    vue.element.dataset.place = 'suivante';
    vue.element.inert = true;
    vue.desactiver();
    return vue;
  }

  // La question qui suit la courante dans l'état (sans la jouer) : le déroulé ne donne que la courante, l'état donne la liste.
  function questionApres() {
    const etat = deroule.etat();
    return etat.questions[etat.reponses.length + 1] ?? null;
  }

  function construireSuivante() {
    const question = questionApres();
    if (!question || suivante) return;
    suivante = creerVuePour(question);
    plateau.prepend(suivante.element);
  }

  function majProgression() {
    const { texte: t, libelle, part } = progressionDeLaPartie({ rang: deroule.rang(), total: deroule.total() });
    compteur.textContent = t;
    plein.style.transform = `scaleX(${part})`;
    progression.setAttribute('aria-valuenow', String(deroule.rang()));
    progression.setAttribute('aria-valuemax', String(deroule.total()));
    progression.setAttribute('aria-label', libelle);
  }

  function majComplementDeQuestion(question) {
    complementSous.replaceChildren();
    const ligne = question ? index.questionsParId.get(question.id) : null;
    const n = question ? appelerSansErreur(complementDeQuestion, { question, ligne, index }) : null;
    if (n) complementSous.append(n);
  }

  // La vue du dessus devient jouable ; le temps compte à partir de là.
  function mettreEnJeu(vue, question, focusIndex) {
    vue.element.inert = false;
    majProgression();
    lue.textContent = vue.element.querySelector('[role="group"]')?.getAttribute('aria-label') ?? '';
    majComplementDeQuestion(question);
    emettre('question-affichee', detailDe({ question: question.id, rang: deroule.rang(), total: deroule.total() }));
    construireSuivante();
    return Promise.resolve(vue.activer()).then(() => {
      if (ferme || active !== vue) return;
      chrono.demarrer();
      if (chrono.enPause()) annulerLeGeste();
      if (focusIndex !== null) {
        const boutons = vue.element.querySelectorAll('button');
        if (boutons[focusIndex]) boutons[focusIndex].focus();
      }
    });
  }

  function indexDuFocus(vue) {
    if (!vue || !vue.element.contains(document.activeElement)) return null;
    const i = [...vue.element.querySelectorAll('button')].indexOf(document.activeElement);
    return i >= 0 ? i : null;
  }

  // Passe à la question suivante : la vue du dessous monte.
  function avancer() {
    const question = deroule.questionCourante();
    const focus = indexDuFocus(active);
    if (active) active.detruire();
    active = null;
    if (!question) return;
    // Après une réponse, la vue de la question est celle qui attendait dessous ; à l'ouverture, on la construit déjà en place.
    if (suivante) {
      active = suivante;
      suivante = null;
    } else {
      active = creerVuePour(question);
      active.element.dataset.place = 'active';
      plateau.append(active.element);
    }
    mettreEnJeu(active, question, focus);
  }

  // --- Bandeau « Juste » ---

  function creerBandeau(classe, icone, libelle, parent) {
    const b = noeud('div', `bandeau-correction ${classe}`, parent);
    const i = creerIcone(icone, lireLongueur('--taille-icone-correction'));
    i.classList.add('bandeau-correction-icone');
    i.setAttribute('aria-hidden', 'true');
    b.append(i);
    noeud('span', 'bandeau-correction-texte', b).textContent = libelle;
    return { element: b, icone: i };
  }

  function retirerBandeau(dUnCoup) {
    const b = bandeau;
    if (!b) return;
    bandeau = null;
    clearTimeout(b.minuterie);
    if (dUnCoup) {
      b.element.getAnimations().forEach((a) => a.cancel());
      b.element.remove();
      return;
    }
    const sortie = b.element.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: reduit() ? lireDuree('--duree-courte') : lireDuree('--duree-moyenne'),
      easing: reduit() ? 'linear' : lireJeton('--courbe-entree'),
      fill: 'forwards',
    });
    sortie.finished.then(() => b.element.remove(), () => b.element.remove());
  }

  function montrerBandeauJuste(complement) {
    retirerBandeau(true);
    const { element, icone } = creerBandeau('bandeau-juste', 'coche', TEXTES_DU_JEU.juste, reserve);
    element.setAttribute('role', 'status');
    if (complement) {
      complement.classList.add('bandeau-complement');
      element.append(complement);
    }
    if (reduit()) {
      element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-courte'), easing: 'linear' });
    } else {
      const hauteur = lireLongueur('--hauteur-bandeau-correction');
      element.animate([{ opacity: 0, transform: `translateY(${hauteur}px)` }, { opacity: 1, transform: 'translateY(0)' }], { duration: lireDuree('--duree-moyenne'), easing: lireJeton('--courbe-sortie') });
      icone.animate([{ transform: 'scale(0.6)' }, { transform: 'scale(1.15)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: lireDuree('--duree-moyenne'), easing: lireJeton('--courbe-rebond') });
    }
    const entree = reduit() ? lireDuree('--duree-courte') : lireDuree('--duree-moyenne');
    bandeau = { element, minuterie: setTimeout(() => retirerBandeau(false), entree + lireDuree('--duree-bandeau-juste')) };
  }

  // --- Panneau d'une réponse fausse ---

  function ouvrirPanneau({ libelle, complement, puis }) {
    panneauOuvert = true;
    panneau.replaceChildren();
    const colonne = noeud('div', 'colonne-de-lecture panneau-correction-contenu', panneau);
    creerBandeau('bandeau-faux', 'fermer', TEXTES_DU_JEU.faux, colonne);
    const bonne = noeud('p', 'panneau-bonne-reponse', colonne);
    const [avant, apres] = TEXTES_DU_JEU.bonneReponse.split('{libelle}');
    bonne.append(document.createTextNode(avant));
    noeud('strong', null, bonne).textContent = libelle;
    if (apres) bonne.append(document.createTextNode(apres));
    if (complement) colonne.append(complement);
    const sousQuestion = complementSous.firstChild ? complementSous.firstChild : null;
    if (sousQuestion) colonne.append(sousQuestion);
    noeud('p', 'panneau-continuer', colonne).textContent = TEXTES_DU_JEU.touchePourContinuer;
    plateau.inert = true;
    panneau.hidden = false;
    // Le panneau est tout de suite à sa place définitive : seul un fondu l'introduit (pas de translation, que le focus ou la mise en page auraient pu décaler).
    panneau.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-courte'), easing: 'linear' });
    panneau.focus({ preventScroll: true });
    const ouvertA = performance.now();
    const fermerLePanneau = () => {
      if (!panneauOuvert || ferme) return;
      panneauOuvert = false;
      retirerLesEcouteurs();
      const sortie = panneau.animate([{ opacity: 1 }, { opacity: 0 }], { duration: lireDuree('--duree-courte'), easing: 'linear', fill: 'forwards' });
      const fini = () => {
        if (ferme) return;
        sortie.cancel();
        panneau.hidden = true;
        panneau.replaceChildren();
        plateau.inert = false;
        puis();
      };
      sortie.finished.then(fini, fini);
    };
    // Un appui n'importe où reprend le jeu, sauf sur Quitter ; le geste qui a fait venir le panneau (double appui) est ignoré pendant --duree-courte.
    const surAppui = (evenement) => {
      if (evenement.target.closest?.('.barre-de-partie-quitter')) return;
      if (performance.now() - ouvertA < lireDuree('--duree-courte')) return;
      fermerLePanneau();
    };
    const surTouche = (evenement) => {
      if (evenement.key === 'Escape' || evenement.key === 'Tab' || evenement.metaKey || evenement.ctrlKey || evenement.altKey) return;
      if (dialogue || evenement.target.closest?.('.barre-de-partie-quitter')) return;
      evenement.preventDefault();
      surAppui({ target: document.body });
    };
    function retirerLesEcouteurs() {
      zone.removeEventListener('pointerup', surAppui);
      document.removeEventListener('keydown', surTouche);
    }
    zone.addEventListener('pointerup', surAppui);
    document.addEventListener('keydown', surTouche);
    ecouteurs.push(retirerLesEcouteurs);
  }

  // --- Fin ---

  function finir(fin) {
    if (ferme || finEnCours) return;
    finEnCours = true;
    chrono.arreter();
    const fermer = () => fermerLEcran('terminee');
    try {
      finDePartie({ etat: deroule.etat(), fin, contexte, fermerLEcran: fermer, liberer });
    } catch (erreur) {
      console.error(erreur);
      fermer();
      liberer();
    }
  }

  // --- Réponse ---

  function surReponse(vue, question, ligne, { reponse, reponsesProposees, decideeA } = {}) {
    if (ferme || vue !== active) return;
    vue.desactiver();
    const temps = chrono.lire(typeof decideeA === 'number' ? decideeA : undefined);
    const saisie = { reponse, temps, reponsesProposees };
    let resultat;
    try {
      resultat = deroule.appliquer(saisie);
    } catch (erreur) {
      // Défaut de la mécanique : rien n'est émis, la carte revient et se réactive.
      console.error(erreur);
      vue.annulerGeste();
      vue.activer();
      return;
    }
    chrono.arreter();
    emettre('reponse-appliquee', detailDe({ etat: geler(JSON.parse(JSON.stringify(resultat.etat))) }));
    const juste = resultat.correction.resultat === 1;
    vue.montrerCorrection({ juste, correction: resultat.correction });
    emettre('correction', detailDe({ question: question.id, juste }));
    const derniere = deroule.questionCourante() === null;
    const suite = suiteApresCorrection({ juste, derniere });
    const complement = appelerSansErreur(complementDeCorrection, { question, ligne, correction: resultat.correction, juste, index });
    if (suite === 'enchainer') {
      montrerBandeauJuste(complement);
      avancer();
    } else if (suite === 'finir') {
      montrerBandeauJuste(complement);
      setTimeout(() => finir(resultat.fin), lireDuree('--duree-moyenne'));
    } else {
      retirerBandeau(true);
      ouvrirPanneau({
        libelle: vue.libelleDeLAttendu ? vue.libelleDeLAttendu() : '',
        complement,
        puis: () => {
          vue.effacerCorrection();
          if (derniere) finir(resultat.fin);
          else avancer();
        },
      });
    }
  }

  // --- Quitter ---

  function abandonner() {
    if (ferme) return;
    ferme = true;
    nettoyer();
    emettreFermee('quittee');
    ecran.fermer();
    liberer();
  }

  // Un geste en cours revient à sa place ; une carte déjà partie (panneau, fin) n'est pas touchée.
  function annulerLeGeste() {
    if (active && !panneauOuvert && !finEnCours) active.annulerGeste();
  }

  function demanderLaSortie() {
    if (dialogue) return;
    annulerLeGeste();
    dialogue = ouvrirDialogue({
      titre: TEXTES_DU_JEU.dialogueTitre,
      texte: TEXTES_DU_JEU.dialogueTexte,
      action: { libelle: TEXTES_DU_JEU.dialogueQuitter, surAppui: () => { dialogue = null; abandonner(); } },
      secondaire: { libelle: TEXTES_DU_JEU.dialogueRester, surAppui: () => { dialogue = null; } },
      irreversible: true,
    });
  }

  // Rend « garder » quand l'écran reste ouvert (dialogue, ou fin en cours).
  function quitter(confirmer, parRetour = false) {
    if (ferme) return undefined;
    if (finEnCours) return 'garder';
    if (confirmer && deroule.aRepondu()) {
      // Par Retour, la pile remet d'abord l'écran à sa place ; le dialogue s'empile ensuite au-dessus, pour qu'un second Retour le ferme lui.
      if (parRetour) queueMicrotask(demanderLaSortie);
      else demanderLaSortie();
      return 'garder';
    }
    abandonner();
    return undefined;
  }

  boutonQuitter.addEventListener('click', () => quitter(true));

  // --- Pause ---

  function pause(raison) {
    annulerLeGeste();
    chrono.pause(raison);
  }
  const surOrientation = (e) => (e.detail && e.detail.bloquee ? pause('orientation') : chrono.reprise('orientation'));
  evenementsDOrientation.addEventListener('orientation-change', surOrientation);
  ecouteurs.push(() => evenementsDOrientation.removeEventListener('orientation-change', surOrientation));
  const surVisibilite = () => (document.hidden ? pause('visibilite') : chrono.reprise('visibilite'));
  document.addEventListener('visibilitychange', surVisibilite);
  ecouteurs.push(() => document.removeEventListener('visibilitychange', surVisibilite));
  if (orientationBloquee()) chrono.pause('orientation');
  if (document.hidden) chrono.pause('visibilite');

  // --- Ouverture ---

  const controle = { quitter: (confirmer) => quitter(confirmer) };
  const ecran = ouvrirEcranEnfant({
    libelle: libelleDeLEcran(contexte.titre ?? ligneDuNiveau.Titre),
    contenu: racine,
    surRetour: () => quitter(true, true),
    sansEntree,
  });
  ecran.element.classList.add('ecran-de-jeu');
  ouvert = controle;
  emettre('partie-ouverte', detailDe({ partie: idPartie, niveau: etatInitial.niveau }));
  avancer();

  return {
    fermer() {
      if (ferme) return;
      ferme = true;
      nettoyer();
      emettreFermee('quittee');
      ecran.fermer();
    },
  };
}
