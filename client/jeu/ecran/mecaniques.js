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

export function definirMecanique(nom, { verifier, creerVue } = {}) {
  if (typeof nom !== 'string' || nom === '' || typeof verifier !== 'function' || typeof creerVue !== 'function') {
    throw creerErreurDeJeu('mecanique_mal_formee');
  }
  registre.set(nom, Object.freeze({ verifier, creerVue }));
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
