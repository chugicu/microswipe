// Écrans de la fiche des outils : liste, correction de la rédaction, suggestion (lot-315.md § 6.10). Aucune règle ici : elles arrivent par les rappels.
import { creerIcone } from '../../design/icones.js';
import { libelleDeMecanique } from '../../carte/regles-carte.js';
import { MESSAGE_SIGNALEMENT_MAX, REPONSE_PROPOSEE_MAX } from '../../signalement/regles.js';
import { formater } from '../../jeu/ecran/regles-ecran.js';
import { texte } from '../../jeu/moteur/lecture.js';
import { LONGUEURS_DES_CHAMPS, TEXTES_DES_OUTILS } from './regles-outils.js';

const T = TEXTES_DES_OUTILS;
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

  return { element, liste, corriger, suggerer, occuper, erreur };
}
