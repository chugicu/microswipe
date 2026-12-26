// Écran de jeu commun à toutes les mécaniques (lot-204.md § 6.8 et § 6.10) : barre de la partie, consigne, plateau, bandeau de correction (Juste ou Faux), sortie, pause et temps.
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
  attendLaLecture, CORRECTIONS, formater, libelleDeLEcran, progressionDeLaPartie, suiteApresCorrection, TEXTES_DU_JEU, transitionEntre,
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

// Pause demandée de l'extérieur pendant que l'écran de verrou recouvre la partie (lot 303 § 6.8) : le temps de réponse ne compte pas.
export const pauseDuVerrou = {
  actif: false,
  evenements: new EventTarget(),
  definir(actif) {
    if (this.actif === actif) return;
    this.actif = actif;
    this.evenements.dispatchEvent(new Event('change'));
  },
};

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
let lienDeSignalement = () => null;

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

// Lot 311 (§ 6.11) : fn({ question, ligne, index, contexte, etat, pause }) → un nœud placé à droite de la tête du bandeau « Faux », ou `null`.
export function definirLienDeSignalement(fn) {
  if (typeof fn === 'function') lienDeSignalement = fn;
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

// Pause demandée par une fiche posée sur la partie (outils du mode test, lot 315) ; sans partie ouverte, ne fait rien.
export function suspendreLaPartie() {
  if (ouvert) ouvert.pause.suspendre();
}

export function reprendreLaPartie() {
  if (ouvert) ouvert.pause.reprendre();
}

// Quitter depuis le code (sortie du mode test, lot 213) ; sans partie ouverte, ne fait rien.
export function quitterLaPartie({ confirmer = true } = {}) {
  if (ouvert) ouvert.quitter(confirmer);
}

// Minuterie qui s'arrête et repart avec le temps qui lui restait.
function creerDelai(action, duree) {
  let reste = duree;
  let depuis = 0;
  let minuterie = null;
  const delai = {
    arreter() {
      if (minuterie === null) return;
      clearTimeout(minuterie);
      minuterie = null;
      reste = Math.max(0, reste - (performance.now() - depuis));
    },
    repartir() {
      if (minuterie !== null) return;
      depuis = performance.now();
      minuterie = setTimeout(action, reste);
    },
  };
  delai.repartir();
  return delai;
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

// Lot 207 : `surFin`, `quitterVersLaFin`, `consigne` et `intercalaire` servent au re-test (lot-207.md § 6.5) ; absents, rien ne change.
export function ouvrirEcranDeJeu({
  deroule, index, contexte = {}, modeTest = false, correction = 'immediate', sansEntree = false, aleatoire, liberer = () => {},
  surFin = null, quitterVersLaFin = false, consigne: consigneDonnee = null, intercalaire = null,
}) {
  if (!CORRECTIONS.includes(correction)) throw creerErreurDeJeu('correction_inconnue');
  if (ouvert) ouvert.quitter(false);

  const reduit = () => mouvementReduit();
  // Lot 313 : au pré-test et au post-test, aucun événement du jeu, aucun complément, aucune correction.
  const muet = correction === 'aucune';
  const signaler = (nom, champs) => { if (!muet) emettre(nom, detailDe(champs)); };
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

  const consigne = consigneDonnee !== null ? texte(consigneDonnee) : texte(ligneDuNiveau.Consigne);
  if (consigne !== '') noeud('p', 'consigne-jeu', zone).textContent = consigne;

  const plateau = noeud('div', 'plateau-de-jeu', zone);
  const lue = noeud('div', 'carte-lue', zone);
  lue.setAttribute('aria-live', 'polite');
  const reserve = noeud('div', 'reserve-bandeau', zone);
  const complementSous = noeud('div', 'complement-question', reserve);

  // --- État ---

  const chrono = creerChrono(() => performance.now());
  let active = null; // vue de la question courante
  let suivante = null; // vue construite dessous
  let sortante = null; // vue qui sort en fondu (lot 205)
  let bandeau = null; // { element, minuterie, animation }
  let attenteDeFin = false; // dernière question fausse : le bandeau reste jusqu'à un appui ou --duree-bandeau-faux
  let dialogue = null;
  let signalementOuvert = false; // une fiche couvre la partie : signalement (lot 311) ou outils (lot 315)
  let finSuspendue = null; // fin arrivée sous la fiche, jouée à la reprise
  let delaiDeFin = null; // fin d'attente toute seule de la dernière question, suspendue par le signalement
  let ferme = false;
  let fermeeEmise = false;
  let finEnCours = false;
  const ecouteurs = [];

  const detailDe = (champs) => ({ ...champs, modeTest });

  function fermerToutesLesVues() {
    for (const vue of [active, suivante, sortante]) if (vue) vue.detruire();
    active = null;
    suivante = null;
    sortante = null;
  }

  function emettreFermee(raison) {
    if (fermeeEmise) return;
    fermeeEmise = true;
    signaler('partie-fermee', { partie: idPartie, raison });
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

  // Ferme l'écran ; `raison` = quittee ou terminee. `dUnCoup` : l'écran reste affiché sans rien d'actif, jusqu'à ce qu'un autre écran enfant le remplace (le routeur le retire alors sans animation) ; un appel suivant sans `dUnCoup` le ferme en fondu.
  let ecranRetire = false;
  function fermerLEcran(raison, { dUnCoup = false } = {}) {
    if (!ferme) {
      ferme = true;
      nettoyer();
      emettreFermee(raison);
    }
    if (!dUnCoup && !ecranRetire) {
      ecranRetire = true;
      ecran.fermer();
    }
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

  // La question qui suit la courante (sans la jouer) : c'est le déroulé qui la donne, pour que le même écran joue une partie ou un re-test.
  const questionApres = () => deroule.questionApres();

  // Enchaînement de la mécanique d'une question (lot 205) : « pile » ou « fondu ».
  const enchainementDe = (question) => (question ? mecaniqueDe(question.mecanique).enchainement : null);

  function construireSuivante() {
    const question = questionApres();
    if (!question || suivante) return;
    // Rien n'est préparé dessous quand la suite se fait en fondu.
    if (transitionEntre(enchainementDe(deroule.questionCourante()), enchainementDe(question)) !== 'pile') return;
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
    if (muet) return;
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
    signaler('question-affichee', { question: question.id, rang: deroule.rang(), total: deroule.total() });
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

  // Passage en fondu (lot-205.md § 6.6) : la vue courante sort, puis la suivante est construite et entre.
  function avancerEnFondu() {
    retirerBandeau(false);
    const question = deroule.questionCourante();
    const focus = indexDuFocus(active);
    const partante = active;
    active = null;
    sortante = partante;
    const r = reduit();
    const duree = r ? lireDuree('--duree-courte') : lireDuree('--duree-moyenne');
    const deplacement = lireLongueur('--deplacement-question');
    const sortie = partante.element.animate(
      r ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: `translateX(${-deplacement}px)` }],
      { duration: duree, easing: r ? 'linear' : lireJeton('--courbe-entree'), fill: 'forwards' },
    );
    sortie.finished.catch(() => {}).then(() => {
      if (ferme) return;
      partante.detruire();
      sortante = null;
      if (!question) return;
      active = creerVuePour(question);
      active.element.dataset.place = 'active';
      plateau.append(active.element);
      const entree = active.element.animate(
        r ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translateX(${deplacement}px)` }, { opacity: 1, transform: 'translateX(0)' }],
        { duration: duree, easing: r ? 'linear' : lireJeton('--courbe-sortie') },
      );
      const vue = active;
      entree.finished.catch(() => {}).then(() => {
        if (ferme || active !== vue) return;
        mettreEnJeu(vue, question, focus);
      });
    });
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
    b.element.inert = true; // plus rien à toucher pendant sa sortie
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

  // Le bandeau de correction (Juste ou Faux) prend la réserve du bas, sans rien bloquer : la carte suivante est déjà jouable. Il part tout seul après `duree`, ou dès que la réponse suivante est donnée.
  // Lot 207 : `deplie` — le complément devient le corps du bandeau « Faux », qui monte au-dessus des commandes (lot-207.md § 6.4).
  function montrerBandeau({ classe, icone: nomIcone, libelle, detail, complement, duree, deplie = false, lien = null }) {
    retirerBandeau(true);
    const hote = deplie ? noeud('div', 'bandeau-deplie', reserve) : reserve;
    const { element: tete, icone } = creerBandeau(classe, nomIcone, libelle, hote);
    const element = deplie ? hote : tete;
    element.setAttribute('role', 'status');
    if (detail) {
      const bonne = noeud('span', 'bandeau-detail', tete);
      const [avant, apres] = TEXTES_DU_JEU.bonneReponse.split('{libelle}');
      bonne.append(document.createTextNode(avant));
      noeud('strong', null, bonne).textContent = detail;
      if (apres) bonne.append(document.createTextNode(apres));
    }
    if (lien) tete.append(lien);
    if (complement && deplie) {
      complement.classList.add('bandeau-deplie-corps');
      element.append(complement);
      limiterLaHauteurDuBandeau(element);
    } else if (complement) {
      complement.classList.add('bandeau-complement');
      element.append(complement);
    }
    if (reduit()) {
      element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-courte'), easing: 'linear' });
    } else {
      const hauteur = deplie ? element.offsetHeight : lireLongueur('--hauteur-bandeau-correction');
      element.animate([{ opacity: 0, transform: `translateY(${hauteur}px)` }, { opacity: 1, transform: 'translateY(0)' }], { duration: lireDuree('--duree-moyenne'), easing: lireJeton('--courbe-sortie') });
      icone.animate([{ transform: 'scale(0.6)' }, { transform: 'scale(1.15)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: lireDuree('--duree-moyenne'), easing: lireJeton('--courbe-rebond') });
    }
    const entree = reduit() ? lireDuree('--duree-courte') : lireDuree('--duree-moyenne');
    // `duree` nulle : le bandeau reste jusqu'à ce que la réponse suivante le retire.
    bandeau = { element, minuterie: duree === null ? null : setTimeout(() => retirerBandeau(false), entree + duree) };
  }

  const montrerBandeauJuste = (complement) => montrerBandeau({ classe: 'bandeau-juste', icone: 'coche', libelle: TEXTES_DU_JEU.juste, complement, duree: lireDuree('--duree-bandeau-juste') });
  const montrerBandeauFaux = (libelle, complement, jusquAuAppui = false, titre = null, deplie = false, lien = null) => montrerBandeau({ classe: 'bandeau-faux', icone: 'fermer', libelle: titre ?? TEXTES_DU_JEU.faux, detail: libelle, complement, duree: jusquAuAppui || deplie ? null : lireDuree('--duree-bandeau-faux'), deplie, lien });

  // Le bandeau déplié ne dépasse pas --explication-hauteur-max de la zone de jeu ; au-delà, son corps défile.
  function limiterLaHauteurDuBandeau(element) {
    const part = parseFloat(lireJeton('--explication-hauteur-max')) / POURCENT;
    const appliquer = () => { element.style.maxHeight = `${Math.floor(zone.clientHeight * part)}px`; };
    appliquer();
    window.addEventListener('resize', appliquer);
    ecouteurs.push(() => window.removeEventListener('resize', appliquer));
  }

  // Attente d'un appui n'importe où (sauf Quitter) ou d'une touche. `verrou` : durée pendant laquelle un appui ne compte pas (le geste qui a amené la correction, puis le temps de lire) ; `delaiMax` : fin d'attente toute seule, absent = jamais.
  function attendreUnAppui(action, { verrou, delaiMax = null }) {
    attenteDeFin = true;
    const ouvertA = performance.now();
    function terminer() {
      if (!attenteDeFin || ferme) return;
      attenteDeFin = false;
      retirerLesEcouteurs();
      action();
    }
    // Un relâchement compte comme un appui seulement s'il n'a pas bougé de plus de --seuil-appui (on peut faire défiler une longue explication).
    const seuil = lireLongueur('--seuil-appui');
    const departs = new Map();
    // Un appui commencé ou fini sur un élément [data-hors-appui] ne mène jamais à la suite (lot 311).
    const horsAppui = (cible) => Boolean(cible?.closest?.('[data-hors-appui]'));
    const surDebut = (evenement) => departs.set(evenement.pointerId, { x: evenement.clientX, y: evenement.clientY, ignore: horsAppui(evenement.target) });
    const surAnnulation = (evenement) => departs.delete(evenement.pointerId);
    const surAppui = (evenement) => {
      if (evenement.target.closest?.('.barre-de-partie-quitter')) return;
      const depart = departs.get(evenement.pointerId);
      departs.delete(evenement.pointerId);
      if (depart?.ignore || horsAppui(evenement.target)) return;
      if (depart && Math.hypot(evenement.clientX - depart.x, evenement.clientY - depart.y) > seuil) return;
      if (performance.now() - ouvertA < verrou) return;
      terminer();
    };
    const surTouche = (evenement) => {
      if (evenement.key === 'Escape' || evenement.key === 'Tab' || evenement.metaKey || evenement.ctrlKey || evenement.altKey) return;
      if (dialogue || signalementOuvert || horsAppui(evenement.target) || evenement.target.closest?.('.barre-de-partie-quitter')) return;
      surAppui({ target: document.body });
    };
    function retirerLesEcouteurs() {
      delaiDeFin?.arreter();
      delaiDeFin = null;
      zone.removeEventListener('pointerdown', surDebut);
      zone.removeEventListener('pointercancel', surAnnulation);
      zone.removeEventListener('pointerup', surAppui);
      document.removeEventListener('keydown', surTouche);
    }
    if (delaiMax !== null) delaiDeFin = creerDelai(terminer, delaiMax);
    zone.addEventListener('pointerdown', surDebut);
    zone.addEventListener('pointercancel', surAnnulation);
    zone.addEventListener('pointerup', surAppui);
    document.addEventListener('keydown', surTouche);
    ecouteurs.push(retirerLesEcouteurs);
  }

  // Dernière question fausse : plus de carte à jouer, le bandeau reste lisible ; un appui, une touche ou --duree-bandeau-faux finissent la partie.
  const attendreLaFin = (fin) => attendreUnAppui(() => finir(fin), { verrou: lireDuree('--duree-courte'), delaiMax: lireDuree('--duree-bandeau-faux') });

  // --- Fin ---

  function finir(fin) {
    if (ferme || finEnCours) return;
    // Sans cela, l'écran de fin s'ouvrirait sous la fiche.
    if (signalementOuvert) { finSuspendue = () => finir(fin); return; }
    finEnCours = true;
    chrono.arreter();
    const fermer = (options) => fermerLEcran('terminee', options);
    try {
      (surFin ?? finDePartie)({ etat: deroule.etat(), fin, contexte, fermerLEcran: fermer, liberer, index, aleatoire, deroule });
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
    if (muet) {
      if (deroule.questionCourante() === null) finir(resultat.fin);
      else if (transitionEntre(enchainementDe(question), enchainementDe(deroule.questionCourante())) === 'fondu') avancerEnFondu();
      else avancer();
      return;
    }
    retirerBandeau(true); // rien de la correction précédente ne reste une fois la réponse suivante donnée
    emettre('reponse-appliquee', detailDe({ etat: geler(JSON.parse(JSON.stringify(resultat.etat))) }));
    const juste = resultat.correction.resultat === 1;
    vue.montrerCorrection({ juste, correction: resultat.correction });
    emettre('correction', detailDe({ question: question.id, juste }));
    const derniere = deroule.questionCourante() === null;
    const suite = suiteApresCorrection({ juste, derniere });
    const enchainement = enchainementDe(question);
    const lecture = attendLaLecture(enchainement) ? lireDuree('--duree-lecture-correction') : 0;
    const transition = transitionEntre(enchainement, enchainementDe(deroule.questionCourante()));
    // Temps de lecture de la correction sur les choix, puis la suite ; seuls Quitter et Retour agissent pendant ce temps.
    const apresLaLecture = (fn) => {
      if (lecture === 0) {
        fn();
        return;
      }
      const minuterie = setTimeout(() => {
        if (!ferme) fn();
      }, lecture);
      ecouteurs.push(() => clearTimeout(minuterie));
    };
    const complement = appelerSansErreur(complementDeCorrection, { question, ligne, correction: resultat.correction, juste, index });
    const lien = juste ? null : appelerSansErreur(lienDeSignalement, { question, ligne, index, contexte, etat: resultat.etat, pause: pauseDuSignalement });
    const libelleAttendu = vue.libelleDeLAttendu ? vue.libelleDeLAttendu() : '';
    // Lot 206 : une vue à score partiel donne le libellé du bandeau d'une réponse non entièrement juste, à la place de « Faux ».
    let titreFaux = null;
    if (!juste && typeof vue.libelleDeLaCorrection === 'function') {
      try {
        const t = vue.libelleDeLaCorrection({ correction: resultat.correction });
        if (typeof t === 'string' && t !== '') titreFaux = t;
      } catch (erreur) {
        console.error(erreur);
      }
    }
    // Lot 207 : une réponse pas entièrement juste qui a une explication déplie le bandeau, et la suite attend un appui pour toutes les mécaniques.
    const deplie = !juste && complement !== null;
    const verrouDeLecture = lireDuree('--duree-lecture-correction');
    if (suite === 'enchainer') {
      if (juste) montrerBandeauJuste(complement);
      else montrerBandeauFaux(libelleAttendu, complement, transition === 'fondu', titreFaux, deplie, lien);
      if (deplie) {
        attendreUnAppui(transition === 'fondu' ? avancerEnFondu : () => { retirerBandeau(false); avancer(); }, { verrou: verrouDeLecture });
      } else if (transition === 'fondu' && !juste) {
        // Réponse fausse en fondu : la correction reste affichée, le temps de lecture passe, puis un appui (ou une touche) mène à la question suivante.
        attendreUnAppui(avancerEnFondu, { verrou: lecture });
      } else if (transition === 'fondu') apresLaLecture(avancerEnFondu);
      else avancer();
    } else if (suite === 'finir') {
      montrerBandeauJuste(complement);
      setTimeout(() => finir(resultat.fin), lecture + lireDuree('--duree-moyenne'));
    } else {
      montrerBandeauFaux(libelleAttendu, complement, false, titreFaux, deplie, lien);
      // Déplié : l'appui finit la partie, sans fin d'attente (--duree-bandeau-faux ne s'applique pas).
      if (deplie) attendreUnAppui(() => finir(resultat.fin), { verrou: verrouDeLecture });
      else attendreLaFin(resultat.fin);
    }
  }

  // --- Intercalaire (lot-207.md § 6.5) : une carte devant la première question ; la question est prête dessous, le temps ne court pas avant le bouton. ---

  function ouvrirIntercalaire({ titre, texte: corps, bouton }) {
    const question = deroule.questionCourante();
    if (!question) {
      avancer();
      return;
    }
    active = creerVuePour(question);
    active.element.dataset.place = 'active';
    plateau.classList.add('plateau-intercalaire');
    plateau.append(active.element);
    majProgression();
    const carte = noeud('div', 'intercalaire paillasse-claire', plateau);
    carte.setAttribute('role', 'group');
    noeud('h2', 'intercalaire-titre', carte).textContent = titre;
    noeud('p', 'intercalaire-texte', carte).textContent = corps;
    const lancer = noeud('button', 'bouton-principal intercalaire-bouton', carte);
    lancer.type = 'button';
    lancer.textContent = bouton;
    const vue = active;
    lancer.addEventListener('click', () => {
      if (ferme || active !== vue || carte.dataset.parti === 'oui') return;
      carte.dataset.parti = 'oui';
      lancer.disabled = true;
      const sortie = carte.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduit() ? lireDuree('--duree-courte') : lireDuree('--duree-moyenne'), easing: reduit() ? 'linear' : lireJeton('--courbe-entree'), fill: 'forwards' });
      sortie.finished.catch(() => {}).then(() => {
        carte.remove();
        if (ferme || active !== vue) return;
        plateau.classList.remove('plateau-intercalaire');
        vue.element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduit() ? lireDuree('--duree-courte') : lireDuree('--duree-moyenne'), easing: 'linear' });
        mettreEnJeu(vue, question, null);
      });
    });
    lancer.focus();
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

  // Un geste en cours revient à sa place ; une carte déjà partie (bandeau, fin) n'est pas touchée.
  function annulerLeGeste() {
    if (active && !attenteDeFin && !finEnCours) active.annulerGeste();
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
    // Re-test : quitter mène à l'écran de fin, sans dialogue, avec les résultats déjà obtenus.
    if (quitterVersLaFin) {
      finir(null);
      return 'garder';
    }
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
  // Tant que la fiche de signalement est ouverte (lot 311) : temps arrêté, plateau inerte, fin d'attente suspendue. Un bandeau qui serait parti tout seul se retire, sauf à la dernière question, où il est la seule chose à l'écran.
  const pauseDuSignalement = {
    suspendre() {
      if (signalementOuvert || ferme) return;
      signalementOuvert = true;
      pause('signalement');
      plateau.inert = true;
      if (delaiDeFin) {
        delaiDeFin.arreter();
        clearTimeout(bandeau?.minuterie);
      } else if (bandeau && bandeau.minuterie !== null) retirerBandeau(false);
    },
    reprendre() {
      if (!signalementOuvert) return;
      signalementOuvert = false;
      plateau.inert = false;
      chrono.reprise('signalement');
      if (!ferme) delaiDeFin?.repartir();
      const fin = finSuspendue;
      finSuspendue = null;
      if (fin) fin();
    },
  };
  // Les vues du jeu écoutent les touches sur tout le document, y compris sans rien de focalisé : sous la fiche, elles n'en reçoivent aucune. Échap et Tab restent à la fiche.
  const surToucheSousLaFiche = (e) => {
    if (signalementOuvert && e.target === document.body && e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation();
  };
  document.addEventListener('keydown', surToucheSousLaFiche, true);
  ecouteurs.push(() => document.removeEventListener('keydown', surToucheSousLaFiche, true));
  const surOrientation = (e) => (e.detail && e.detail.bloquee ? pause('orientation') : chrono.reprise('orientation'));
  evenementsDOrientation.addEventListener('orientation-change', surOrientation);
  ecouteurs.push(() => evenementsDOrientation.removeEventListener('orientation-change', surOrientation));
  const surVisibilite = () => (document.hidden ? pause('visibilite') : chrono.reprise('visibilite'));
  document.addEventListener('visibilitychange', surVisibilite);
  ecouteurs.push(() => document.removeEventListener('visibilitychange', surVisibilite));
  const surVerrou = () => (pauseDuVerrou.actif ? pause('verrou') : chrono.reprise('verrou'));
  pauseDuVerrou.evenements.addEventListener('change', surVerrou);
  ecouteurs.push(() => pauseDuVerrou.evenements.removeEventListener('change', surVerrou));
  if (pauseDuVerrou.actif) chrono.pause('verrou');
  if (orientationBloquee()) chrono.pause('orientation');
  if (document.hidden) chrono.pause('visibilite');

  // --- Ouverture ---

  const controle = { quitter: (confirmer) => quitter(confirmer), pause: pauseDuSignalement };
  const ecran = ouvrirEcranEnfant({
    libelle: libelleDeLEcran(contexte.titre ?? ligneDuNiveau.Titre),
    contenu: racine,
    surRetour: () => quitter(true, true),
    sansEntree,
  });
  ecran.element.classList.add('ecran-de-jeu');
  ouvert = controle;
  signaler('partie-ouverte', { partie: idPartie, niveau: etatInitial.niveau });
  if (intercalaire) ouvrirIntercalaire(intercalaire);
  else avancer();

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
