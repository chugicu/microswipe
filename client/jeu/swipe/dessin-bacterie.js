// Dessin de bactérie générique de la carte de swipe (lot-204.md § 6.4 ; briefing § 2, règle 6 ; design system § 3.9) : pur, rend un texte SVG.
// Toujours des ovales (rapport 1,3 à 1,5), d'une seule couleur tirée au hasard : ni la forme ni la couleur ne disent rien de la réponse.

import { creerErreurDeJeu } from '../moteur/lecture.js';

// Six ovales dans un carré de 100 × 100 unités : données de dessin, comme les tracés d'icônes.
export const OVALES_DU_DESSIN = Object.freeze([
  Object.freeze({ cx: 34, cy: 34, rx: 9, ry: 13, rotation: -20 }),
  Object.freeze({ cx: 60, cy: 30, rx: 9, ry: 13, rotation: 35 }),
  Object.freeze({ cx: 74, cy: 54, rx: 9, ry: 13, rotation: 80 }),
  Object.freeze({ cx: 48, cy: 56, rx: 9, ry: 12.6, rotation: -55 }),
  Object.freeze({ cx: 28, cy: 66, rx: 9, ry: 13, rotation: 15 }),
  Object.freeze({ cx: 56, cy: 78, rx: 9, ry: 13.2, rotation: 60 }),
]);

const NOMBRE_DE_COULEURS = 6;
const COULEUR_PERMISE = /^--bacterie-[1-6]$/;

// Reflet : petite ellipse au tiers haut de l'ovale (parts de ses rayons).
const REFLET_RX = 0.4;
const REFLET_RY = 0.25;
const REFLET_HAUTEUR = 1 / 3;

// La couleur ne dépend que du hasard, jamais de la question ni de sa réponse.
export function couleurDuDessin(aleatoire) {
  const n = 1 + Math.floor(aleatoire() * NOMBRE_DE_COULEURS);
  return `--bacterie-${Math.min(NOMBRE_DE_COULEURS, Math.max(1, n))}`;
}

const nombre = (n) => String(Math.round(n * 100) / 100);

export function balisageDuDessin(variable) {
  if (typeof variable !== 'string' || !COULEUR_PERMISE.test(variable)) throw creerErreurDeJeu('couleur_interdite');
  const ovales = OVALES_DU_DESSIN.map(({ cx, cy, rx, ry, rotation }) => {
    const tourner = `rotate(${nombre(rotation)} ${nombre(cx)} ${nombre(cy)})`;
    return `<g transform="${tourner}">`
      + `<ellipse cx="${nombre(cx)}" cy="${nombre(cy)}" rx="${nombre(rx)}" ry="${nombre(ry)}" style="fill: var(${variable})"/>`
      + `<ellipse cx="${nombre(cx)}" cy="${nombre(cy - ry * REFLET_HAUTEUR)}" rx="${nombre(rx * REFLET_RX)}" ry="${nombre(ry * REFLET_RY)}" style="fill: var(--objet-reflet-doux)"/>`
      + '</g>';
  }).join('');
  return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">'
    + '<circle cx="50" cy="50" r="49" style="fill: var(--dessin-champ-fond); stroke: var(--dessin-champ-bord)" stroke-width="1"/>'
    + ovales
    + '</svg>';
}
