// Démarrage de la fin de niveau (lot-207.md § 6.9) : branche l'explication, le re-test et l'écran de fin sur l'écran de jeu, et expose les points de branchement du lot 208.

import { annoncer } from '../../design/annonce.js';
import { definirComplementDeCorrection, definirFinDePartie } from '../ecran/ecran-de-jeu.js';
import { formater, TEXTES_DU_JEU } from '../ecran/regles-ecran.js';
import { POURCENT } from '../moteur/constantes.js';
import { ouvrirEcranDeFin } from './ecran-de-fin.js';
import { creerCorpsDExplication } from './explication.js';
import { ouvrirLeReTest } from './re-test.js';
import { explicationDe, reTestsDeLaPartie, sourcesDe } from './regles-fin.js';

export { demanderInvitation } from './invitation-fin.js';

// --- Ce que la partie débloque : c'est le lot 208 qui le calcule ---

let deblocageDeFin = () => null;

export function definirDeblocageDeFin(fn) {
  if (typeof fn === 'function') deblocageDeFin = fn;
}

function lireLeDeblocage({ fin, contexte }) {
  try {
    const t = deblocageDeFin({ fin, contexte });
    return typeof t === 'string' && t !== '' ? t : null;
  } catch (erreur) {
    console.error(erreur);
    return null;
  }
}

// --- Action propre à l'écran de fin : c'est le lot 211 qui la fournit (bouton « Nouvelle nuance ») ---

let actionDeFin = () => null;

// fn({ fin, etat, contexte, index }) → null, ou { texte, icone, ouvrir({ surFermee }) }. Un second appel remplace le premier.
export function definirActionDeFin(fn) {
  if (typeof fn === 'function') actionDeFin = fn;
}

export function lireLActionDeFin({ fin, etat, contexte, index }) {
  try {
    const a = actionDeFin({ fin, etat, contexte, index });
    if (!a || typeof a !== 'object' || typeof a.texte !== 'string' || a.texte === '' || typeof a.ouvrir !== 'function') return null;
    return a;
  } catch (erreur) {
    console.error(erreur);
    return null;
  }
}

// --- Explication, dans le bandeau « Faux » déplié ---

// Une réponse juste n'a rien ; une question sans explication non plus. Une réponse partielle du Tri n'est pas juste.
export function complement({ question, ligne, juste, index }) {
  if (juste) return null;
  const explication = explicationDe({ ligne });
  if (explication === null) return null;
  return creerCorpsDExplication({ explication, sources: sourcesDe({ question, index }) });
}

// --- Fin de partie ---

const dependancesReelles = () => ({ ouvrirEcranDeFin, ouvrirLeReTest, annoncer, definirFinDePartie, definirComplementDeCorrection });

// Les dépendances sont remplaçables pour les tests (écrans doublés).
export function creerFin(dependances = {}) {
  const d = { ...dependancesReelles(), ...dependances };

  // L'écran de fin s'ouvre d'un coup à la place de l'écran qui le précède ; si quoi que ce soit échoue, on revient au comportement du lot 204 : l'interne n'est jamais bloqué.
  function ouvrirLaFin({ fin, etat, contexte, bilan, fermerLEcran, liberer, index }) {
    try {
      fermerLEcran({ dUnCoup: true });
      d.ouvrirEcranDeFin({ fin, etat, contexte, bilan, deblocage: lireLeDeblocage({ fin, contexte }), action: lireLActionDeFin({ fin, etat, contexte, index }), liberer });
    } catch (erreur) {
      console.error(erreur);
      fermerLEcran();
      d.annoncer(formater(TEXTES_DU_JEU.finProvisoire, { p: Math.round(fin.score * POURCENT) }));
      liberer();
    }
  }

  function finDePartie({ etat, fin, contexte, fermerLEcran, liberer, index, aleatoire }) {
    const ids = reTestsDeLaPartie(etat);
    if (ids.length === 0) {
      ouvrirLaFin({ fin, etat, contexte, bilan: null, fermerLEcran, liberer, index });
      return;
    }
    try {
      d.ouvrirLeReTest({
        ids,
        etat,
        contexte,
        fermerLEcran,
        index,
        aleatoire,
        ouvrirLaFin: ({ bilan, fermerLEcran: fermerCeluiDuReTest }) => ouvrirLaFin({ fin, etat, contexte, bilan, fermerLEcran: fermerCeluiDuReTest, liberer, index }),
      });
    } catch (erreur) {
      // Le re-test n'a pas pu s'ouvrir : on passe directement à l'écran de fin.
      console.error(erreur);
      ouvrirLaFin({ fin, etat, contexte, bilan: null, fermerLEcran, liberer, index });
    }
  }

  let demarre = false;
  // Un second appel ne fait rien.
  function demarrer() {
    if (demarre) return;
    demarre = true;
    d.definirFinDePartie(finDePartie);
    d.definirComplementDeCorrection(complement);
  }

  return { finDePartie, demarrer };
}

const instance = creerFin();

export const finDePartie = (arguments_) => instance.finDePartie(arguments_);

export function demarrerFin() {
  instance.demarrer();
}
