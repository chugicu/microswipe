// Registre des mécaniques de jeu (lot-204.md § 6.2) : chaque valeur de `Mécanique` qui a un écran y enregistre sa vérification et sa vue.

import { creerErreurDeJeu } from '../moteur/lecture.js';

const registre = new Map();

// Une vérification ne lève jamais : une erreur imprévue vaut le motif « verification_impossible ».
export function verifierSansErreur(verifier, contexte) {
  try {
    const motif = verifier(contexte);
    return motif === null || motif === undefined ? null : String(motif);
  } catch (erreur) {
    console.error(erreur);
    return 'verification_impossible';
  }
}

// `enchainement` (lot-205.md § 6.6) : « pile » (cartes empilées, sans temps de lecture) ou « fondu » (question remplacée en fondu après le temps de lecture) ; absent = « pile ».
export function definirMecanique(nom, { verifier, creerVue, enchainement = 'pile' } = {}) {
  if (typeof nom !== 'string' || nom === '' || typeof verifier !== 'function' || typeof creerVue !== 'function' || !['pile', 'fondu'].includes(enchainement)) {
    throw creerErreurDeJeu('mecanique_mal_formee');
  }
  registre.set(nom, Object.freeze({ verifier, creerVue, enchainement }));
}

export function mecaniqueDe(nom) {
  return registre.get(nom) ?? null;
}

function refuser() {
  throw new TypeError('registre_gele');
}

// Copie gelée (nom → verifier sûr) pour les fonctions pures ; la modifier lève, et le registre ne change pas.
export function registreDesMecaniques() {
  const copie = new Map();
  for (const [nom, { verifier }] of registre) copie.set(nom, (contexte) => verifierSansErreur(verifier, contexte));
  for (const methode of ['set', 'delete', 'clear']) Object.defineProperty(copie, methode, { value: refuser });
  return Object.freeze(copie);
}
