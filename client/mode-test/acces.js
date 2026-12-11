// Fournisseurs remplaçables du mode test (lot 213 § 6.1) : le droit « contenu » et le paquet « admin » arrivent par deux fonctions que d'autres lots remplacent (303, 307).
// Rien n'est gardé ici : chaque appel interroge le fournisseur.

let fournisseurDeDroits = null;
let chargeurDuPaquetAdmin = null;

const AUCUN_DROIT = () => ({ contenu: false, resultats: false });

function erreur(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

// fn() → promesse de { contenu, resultats } (forme des droits de l'action profil, lot-302.md § 6.6).
export function definirFournisseurDeDroits(fn) {
  fournisseurDeDroits = typeof fn === 'function' ? fn : null;
}

// fn() → promesse du paquet « admin » (lot-306.md § 6.2).
export function definirChargeurDuPaquetAdmin(fn) {
  chargeurDuPaquetAdmin = typeof fn === 'function' ? fn : null;
}

// Sans fournisseur, ou s'il échoue : aucun droit.
export async function lireDroits() {
  if (!fournisseurDeDroits) return AUCUN_DROIT();
  try {
    const droits = await fournisseurDeDroits();
    return { contenu: droits?.contenu === true, resultats: droits?.resultats === true };
  } catch {
    return AUCUN_DROIT();
  }
}

export function chargerPaquetAdmin() {
  if (!chargeurDuPaquetAdmin) return Promise.reject(erreur('paquet_admin_indisponible'));
  try {
    return Promise.resolve(chargeurDuPaquetAdmin());
  } catch (e) {
    return Promise.reject(e);
  }
}
