// Règles pures de l'orientation (spec du lot 109 § 6.5) : téléphone, paysage, écran « Tourne ton téléphone ». Aucun accès au navigateur.

export const TEXTE_ORIENTATION = 'Tourne ton téléphone pour jouer.';

const positif = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

// Téléphone : le plus petit côté de l'écran de l'appareil est sous le seuil. Dans le doute, faux : l'appli ne bloque jamais à tort.
export function estTelephone({ largeurEcran, hauteurEcran, seuil } = {}) {
  if (!positif(largeurEcran) || !positif(hauteurEcran) || !positif(seuil)) return false;
  return Math.min(largeurEcran, hauteurEcran) < seuil;
}

export function estEnPaysage({ typeOrientation, largeurFenetre, hauteurFenetre } = {}) {
  if (typeof typeOrientation === 'string' && typeOrientation !== '') return typeOrientation.startsWith('landscape');
  if (Number.isFinite(largeurFenetre) && Number.isFinite(hauteurFenetre)) return largeurFenetre > hauteurFenetre;
  return false;
}

export function orientationBloquee(mesures = {}) {
  return estTelephone(mesures) && estEnPaysage(mesures);
}
