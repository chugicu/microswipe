// Écrans de la fiche des outils : liste, correction de la rédaction, suggestion (lot-315.md § 6.10). Aucune règle ici : elles arrivent par les rappels.
import { creerIcone } from '../../design/icones.js';
import { libelleDeMecanique } from '../../carte/regles-carte.js';
import { MESSAGE_SIGNALEMENT_MAX, REPONSE_PROPOSEE_MAX } from '../../signalement/regles.js';
import { formater } from '../../jeu/ecran/regles-ecran.js';
import { texte } from '../../jeu/moteur/lecture.js';
import { LONGUEURS_DES_CHAMPS, TEXTES_DES_OUTILS } from './regles-outils.js';

const T = TEXTES_DES_OUTILS;
const LONGUEUR_D_UNE_VALEUR = 1000; // comme le serveur (lot-316.md § 6.1)
let rang = 0; // des identifiants uniques relient chaque libellé à son champ

function noeud(nom, classe, parent, contenu) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (contenu !== undefined) e.textContent = contenu;
  if (parent) parent.append(e);
  return e;
}

// Faire défiler un texte long ne doit pas tirer la fiche vers le bas : elle se fermerait.
const sansTirerLaFiche = (champ) => champ.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });

function creerChamp(parent, { libelle, valeur, longueurMax, taille, surSaisie }) {
  rang += 1;
  const bloc = noeud('div', 'champ-compte', parent);
  const etiquette = noeud('label', 'champ-libelle', bloc, libelle);
  const champ = noeud('textarea', `champ-saisie outils-champ outils-champ-${taille}`, bloc);
  champ.id = `outils-champ-${rang}`;
  etiquette.htmlFor = champ.id;
  champ.maxLength = longueurMax;
  champ.value = valeur;
  champ.addEventListener('input', surSaisie);
  sansTirerLaFiche(champ);
  const erreur = noeud('p', 'outils-erreur-champ', bloc);
  erreur.id = `${champ.id}-erreur`;
  erreur.hidden = true;
  champ.setAttribute('aria-describedby', erreur.id);
  return { champ, erreur };
}

function libelleDeLaQuestion({ id, ligne, archivee }) {
  if (archivee) return formater(T.archivee, { id });
  return `${id} · ${texte(ligne['Énoncé']) || libelleDeMecanique(texte(ligne['Mécanique']))}`;
}

export function creerEcransDesOutils() {
  const element = noeud('div', 'colonne-de-lecture outils');
  let etatDeLEnvoi = null; // { principal, libelle, inactifs, encadre, valide }

  function vider() {
    element.replaceChildren();
    etatDeLEnvoi = null;
  }

  // Un écran à champs : encadré d'erreur, bouton principal, « Retour ».
  function pied({ libelle, inactifs, surRetour, surEnvoyer }) {
    const encadre = noeud('div', 'encadre-erreur', element);
    encadre.setAttribute('role', 'alert');
    encadre.hidden = true;
    const principal = noeud('button', 'bouton-principal outils-principal', element, libelle);
    principal.type = 'button';
    principal.addEventListener('click', surEnvoyer);
    const retour = noeud('button', 'lien-action outils-retour', element, T.retour);
    retour.type = 'button';
    retour.addEventListener('click', surRetour);
    etatDeLEnvoi = { principal, libelle, inactifs: [...inactifs, retour], encadre, occupe: false, valide: false };
    return etatDeLEnvoi;
  }

  const majDuPrincipal = () => {
    const e = etatDeLEnvoi;
    if (e) e.principal.disabled = e.occupe || !e.valide;
  };

  function liste({ questions, choisie, outils, surChoix, surOutil }) {
    vider();
    noeud('h2', 'outils-titre', element, T.titre);
    rang += 1;
    const bloc = noeud('div', 'champ-compte', element);
    const etiquette = noeud('label', 'champ-libelle', bloc, T.choixQuestion);
    const choix = noeud('select', 'champ-saisie outils-choix', bloc);
    choix.id = `outils-champ-${rang}`;
    etiquette.htmlFor = choix.id;
    for (const question of questions) {
      const option = noeud('option', '', choix, libelleDeLaQuestion(question));
      option.value = question.id;
    }
    choix.value = choisie;
    choix.addEventListener('change', () => surChoix(choix.value));
    sansTirerLaFiche(choix);
    const actions = noeud('div', 'outils-liste', element);
    for (const outil of outils) {
      const bouton = noeud('button', 'outils-ligne', actions);
      bouton.type = 'button';
      noeud('span', 'outils-ligne-libelle', bouton, outil.libelle);
      bouton.append(creerIcone('chevron', 20));
      bouton.addEventListener('click', () => surOutil(outil));
    }
  }

  function corriger({ id, champs, noteReponse, brouillon, verifier, surSaisie, surEnregistrer, surRetour }) {
    vider();
    noeud('p', 'outils-identifiant', element, id);
    const lus = new Map();
    const saisie = () => Object.fromEntries([...lus].map(([colonne, { champ }]) => [colonne, champ.value]));
    const controler = () => {
      const { changements, erreurs } = verifier(saisie());
      for (const [colonne, { champ, erreur }] of lus) {
        const cle = erreurs[colonne];
        erreur.textContent = cle ? T[cle] : '';
        erreur.hidden = !cle;
        champ.setAttribute('aria-invalid', String(Boolean(cle)));
      }
      etatDeLEnvoi.valide = changements.length > 0 && Object.keys(erreurs).length === 0;
      majDuPrincipal();
    };
    const surChangement = () => {
      surSaisie(saisie());
      controler();
    };
    for (const champ of champs) {
      lus.set(champ.colonne, creerChamp(element, {
        libelle: T[champ.cle],
        valeur: brouillon?.[champ.colonne] ?? champ.texte,
        longueurMax: LONGUEURS_DES_CHAMPS[champ.colonne],
        taille: champ.taille,
        surSaisie: surChangement,
      }));
    }
    if (noteReponse) {
      const note = noeud('p', 'outils-note', element, T.noteReponse);
      const leurres = lus.get('Leurres');
      if (leurres) element.insertBefore(note, leurres.champ.parentElement);
    }
    pied({ libelle: T.enregistrer, inactifs: [...lus.values()].map((c) => c.champ), surRetour, surEnvoyer: () => surEnregistrer(saisie()) });
    controler();
  }

  function suggerer({ id, brouillon, verifier, surSaisie, surEnvoyer, surRetour }) {
    vider();
    noeud('p', 'outils-identifiant', element, id);
    let message = null;
    let propose = null;
    const saisie = () => ({ message: message.champ.value, reponseProposee: propose.champ.value });
    const controler = () => {
      etatDeLEnvoi.valide = verifier(saisie()) !== null;
      majDuPrincipal();
    };
    const surChangement = () => {
      surSaisie(saisie());
      controler();
    };
    message = creerChamp(element, {
      libelle: T.champDoute, valeur: brouillon?.message ?? '', longueurMax: MESSAGE_SIGNALEMENT_MAX, taille: 'message', surSaisie: surChangement,
    });
    propose = creerChamp(element, {
      libelle: T.champPropose, valeur: brouillon?.reponseProposee ?? '', longueurMax: REPONSE_PROPOSEE_MAX, taille: 'reponse', surSaisie: surChangement,
    });
    pied({ libelle: T.envoyer, inactifs: [message.champ, propose.champ], surRetour, surEnvoyer: () => surEnvoyer(saisie()) });
    controler();
  }

  // Pendant l'envoi : le bouton porte l'indicateur, champs et « Retour » sont inactifs. Sur la liste, rien à montrer.
  function occuper(occupe) {
    const e = etatDeLEnvoi;
    if (!e) return;
    e.occupe = occupe;
    e.principal.replaceChildren();
    if (occupe) {
      noeud('span', 'indicateur', e.principal).setAttribute('aria-hidden', 'true');
      noeud('span', '', e.principal, T.enCours);
      e.encadre.hidden = true;
    } else e.principal.textContent = e.libelle;
    for (const champ of e.inactifs) champ.disabled = occupe;
    majDuPrincipal();
  }

  // Sur la liste, qui n'a pas d'encadré (archiver, rétablir), il est posé sous les lignes.
  function erreur(message) {
    let encadre = etatDeLEnvoi?.encadre ?? element.querySelector('.encadre-erreur');
    if (!encadre) {
      encadre = noeud('div', 'encadre-erreur', element);
      encadre.setAttribute('role', 'alert');
    }
    encadre.textContent = message;
    encadre.hidden = false;
    encadre.scrollIntoView?.({ block: 'nearest' });
  }

  // Une ligne par texte : libellé à gauche, valeur à droite.
  function lignes(parent, liste) {
    const bloc = noeud('dl', 'outils-fiche-lignes', parent);
    for (const { libelle, valeur, gras } of liste) {
      const ligne = noeud('div', 'outils-fiche-ligne', bloc);
      noeud('dt', 'outils-fiche-libelle', ligne, libelle);
      noeud('dd', gras ? 'outils-fiche-valeur outils-fiche-forte' : 'outils-fiche-valeur', ligne, valeur);
    }
    return bloc;
  }

  function lien(parent, classe, libelle, surAppui) {
    const bouton = noeud('button', `lien-action ${classe}`, parent, libelle);
    bouton.type = 'button';
    bouton.addEventListener('click', surAppui);
    return bouton;
  }

  function menu(parent, libelle) {
    rang += 1;
    const bloc = noeud('div', 'champ-compte', parent);
    const etiquette = noeud('label', 'champ-libelle', bloc, libelle);
    const choix = noeud('select', 'champ-saisie outils-choix', bloc);
    choix.id = `outils-champ-${rang}`;
    etiquette.htmlFor = choix.id;
    sansTirerLaFiche(choix);
    return choix;
  }

  const option = (parent, valeur, libelle) => {
    const o = noeud('option', '', parent, libelle);
    o.value = valeur;
    return o;
  };

  function corrigerReponse({
    identifiant, faits, rang: rangDuFait, montrees, actuelle, lues, autres, noteReponsePropre, brouillon, controler,
    surFait, surSaisie, surEnregistrer, surRetour,
  }) {
    vider();
    noeud('h2', 'outils-titre', element, T.corrigerReponse);
    noeud('p', 'outils-identifiant', element, identifiant);
    let choixDuFait = null;
    if (faits.length > 0) {
      choixDuFait = menu(element, T.choixFait);
      faits.forEach((libelle, i) => option(choixDuFait, String(i), libelle));
      choixDuFait.value = String(rangDuFait);
      choixDuFait.addEventListener('change', () => surFait(Number(choixDuFait.value)));
    }
    lignes(element, [...montrees, { libelle: T.valeurActuelle, valeur: actuelle || T.vide, gras: true }]);
    // Une valeur préfixée dans le menu : « Autre valeur… » ne se confond avec aucune valeur du tableur.
    const liste = menu(element, T.nouvelleValeur);
    if (actuelle === '') option(liste, 'v:', T.vide);
    for (const [titre, valeurs] of [[T.groupeLues, lues], [T.groupeAutres, autres]]) {
      if (valeurs.length === 0) continue;
      const groupe = noeud('optgroup', '', liste);
      groupe.label = titre;
      for (const valeur of valeurs) option(groupe, `v:${valeur}`, valeur);
    }
    option(liste, 'autre', T.autreValeur);
    liste.value = brouillon.choix ?? `v:${actuelle}`;
    const bloc = noeud('div', '', element);
    const saisie = () => ({ choix: liste.value, autre: autreChamp.champ.value });
    const valeur = () => (liste.value === 'autre' ? autreChamp.champ.value : liste.value.slice(2));
    const changer = () => {
      surSaisie(saisie());
      maj();
    };
    const autreChamp = creerChamp(bloc, {
      libelle: T.champAutreValeur, valeur: brouillon.autre ?? '', longueurMax: LONGUEUR_D_UNE_VALEUR, taille: 'reponse', surSaisie: changer,
    });
    if (noteReponsePropre) noeud('p', 'outils-note', element, T.noteReponsePropre);
    const inconnue = noeud('p', 'outils-note', element, T.noteValeurInconnue);
    const maj = () => {
      bloc.hidden = liste.value !== 'autre';
      const controle = controler(valeur());
      inconnue.hidden = !controle.inconnue;
      etatDeLEnvoi.valide = controle.valide;
      majDuPrincipal();
    };
    liste.addEventListener('change', changer);
    pied({
      libelle: T.enregistrer, inactifs: [liste, autreChamp.champ, ...(choixDuFait ? [choixDuFait] : [])], surRetour,
      surEnvoyer: () => surEnregistrer(valeur()),
    });
    maj();
  }

  // Au changement de question, l'écran revient en haut et le focus va au titre.
  function revenirEnHaut(titre) {
    queueMicrotask(() => {
      const corps = element.closest('.fiche-corps');
      if (corps) corps.scrollTop = 0;
      titre.focus({ preventScroll: true });
    });
  }

  let parties = null; // l'écran « Valider » affiché : ses zones qui changent sans le redessiner

  function valider({
    entete, nullePart, alertes = [], lignes: duJeu = [], faits = [], reviennentAussi, resteHorsJeu, libelleBouton, confirmation,
    surValider, surPasser, surRetour,
  }) {
    vider();
    const confirme = noeud('p', 'outils-confirmation', element, confirmation);
    confirme.setAttribute('role', 'status');
    const encadre = noeud('div', 'encadre-erreur', element);
    encadre.setAttribute('role', 'alert');
    encadre.hidden = true;
    const titre = noeud('h2', 'outils-titre', element, T.valider);
    titre.tabIndex = -1;
    const identifiant = noeud('p', 'outils-identifiant', element, entete);
    let principal = null;
    if (nullePart) {
      noeud('p', 'outils-note', element, nullePart);
    } else {
      for (const alerte of alertes) noeud('p', 'outils-note outils-alerte', element, alerte);
      lignes(element, duJeu);
      for (const fait of faits) {
        const bloc = noeud('section', 'outils-fait', element);
        noeud('h3', 'outils-identifiant', bloc, fait.titre);
        lignes(bloc, fait.lignes);
        if (fait.autres.length === 0) continue;
        const details = noeud('details', 'outils-toute-la-ligne', bloc);
        noeud('summary', '', details, T.voirLaLigne);
        lignes(details, fait.autres);
      }
      for (const phrase of [reviennentAussi, resteHorsJeu]) {
        if (phrase) noeud('p', 'outils-note', element, phrase);
      }
      // À la fin du contenu, jamais collé en bas : on ne valide que ce qu'on a fait défiler.
      principal = noeud('button', 'bouton-principal outils-principal', element, libelleBouton);
      principal.type = 'button';
      principal.addEventListener('click', surValider);
      lien(element, 'outils-retour outils-passer', T.passer, surPasser);
    }
    lien(element, 'outils-retour', T.retour, surRetour);
    parties = { confirme, encadre, identifiant, principal, libelleBouton };
    revenirEnHaut(titre);
  }

  function occuperLaValidation(occupe) {
    const bouton = parties?.principal;
    if (!bouton) return;
    bouton.disabled = occupe;
    bouton.replaceChildren();
    if (!occupe) {
      bouton.textContent = parties.libelleBouton;
      return;
    }
    noeud('span', 'indicateur', bouton).setAttribute('aria-hidden', 'true');
    noeud('span', '', bouton, T.enCours);
    parties.encadre.hidden = true;
  }

  function confirmer(message, entete) {
    if (!parties) return;
    parties.confirme.textContent = message;
    parties.identifiant.textContent = entete;
  }

  function echec(message) {
    if (!parties) return;
    parties.encadre.textContent = message;
    parties.encadre.hidden = false;
    parties.encadre.scrollIntoView?.({ block: 'nearest' });
  }

  return { element, liste, corriger, corrigerReponse, suggerer, valider, occuper, occuperLaValidation, confirmer, echec, erreur };
}
