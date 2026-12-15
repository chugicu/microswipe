// Seul lecteur et écrivain de `cr:session`, la session commune à Carnet Réa, EchoLearn et MicroSwipe (lot-303.md § 6.6, décision 1) ; avec unlock.js, les deux seuls fichiers qui touchent localStorage.
import { CLE_SESSION, ecrireSessionPartagee, lireSessionPartagee } from './regles.js';

// Clés du verrou, effacées avec la session comme le fait EchoLearn ; unlock.js n'efface pas `cr:unlockAsked`.
const CLE_PROPOSITION = 'cr:unlockAsked';

function stockage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function lireLaSessionPartagee() {
  try {
    return lireSessionPartagee(stockage()?.getItem(CLE_SESSION) ?? null);
  } catch {
    return null;
  }
}

export function ecrireLaSessionPartagee(jeton, utilisateur) {
  try {
    stockage()?.setItem(CLE_SESSION, ecrireSessionPartagee(jeton, utilisateur));
  } catch {
    // stockage indisponible : la session reste en mémoire le temps de la page
  }
}

export function effacerLaSessionPartagee() {
  try {
    stockage()?.removeItem(CLE_SESSION);
    stockage()?.removeItem(CLE_PROPOSITION);
  } catch {
    // rien à effacer
  }
}

// fn(nouvelleSession | null) quand une autre page change `cr:session` (événement `storage`, cette clé seulement).
export function ecouterLaSessionPartagee(fn, cible = typeof window === 'undefined' ? null : window) {
  if (!cible) return () => {};
  const ecouteur = (evenement) => {
    if (evenement.key !== CLE_SESSION && evenement.key !== null) return;
    fn(evenement.key === null ? null : lireSessionPartagee(evenement.newValue));
  };
  cible.addEventListener('storage', ecouteur);
  return () => cible.removeEventListener('storage', ecouteur);
}
