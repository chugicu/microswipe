// Règles pures de la vibration en cas d'erreur (lot-215.md § 6.3) : textes, détection, lecture de la préférence, décision de vibrer.

export const TEXTES_DE_LA_VIBRATION = Object.freeze({
  ligneActivee: "Vibration en cas d'erreur : activée",
  ligneDesactivee: "Vibration en cas d'erreur : désactivée",
});

export const CLE_DE_LA_VIBRATION = 'vibration';
export const ORDRE_DE_LA_LIGNE = 40;
export const VIBRATION_PAR_DEFAUT = true;

// Seule détection : la fonction existe (pas de lecture de l'agent utilisateur).
export function vibrationDisponible(navigateur) {
  return Boolean(navigateur) && typeof navigateur.vibrate === 'function';
}

export function lireActive(ligne) {
  return ligne && typeof ligne.active === 'boolean' ? ligne.active : VIBRATION_PAR_DEFAUT;
}

export function ligneDePreference(active, maintenant) {
  return { cle: CLE_DE_LA_VIBRATION, active, modifieeLe: maintenant };
}

// `modeTest` n'est pas lu : vibrer n'enregistre rien (décision 4).
export function doitVibrer({ disponible, active, detail }) {
  return Boolean(disponible) && Boolean(active) && Boolean(detail) && detail.juste === false;
}

export function ligneDeProfil({ disponible, active }) {
  if (!disponible) return null;
  return {
    icone: 'vibration',
    texte: active ? TEXTES_DE_LA_VIBRATION.ligneActivee : TEXTES_DE_LA_VIBRATION.ligneDesactivee,
  };
}
