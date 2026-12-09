// Placement des étiquettes du Tri dans les cases (lot-206.md § 6.4) : état pur et gelé, et recherche de la case sous un point.

import { creerErreurDeJeu } from '../moteur/lecture.js';

const geler = (cases, ordre, suivant, nombreDeCases) => Object.freeze({ cases: Object.freeze(cases), ordre: Object.freeze(ordre), suivant, nombreDeCases });

// Une entrée par étiquette : rang de sa case, ou null si elle est dans le plateau.
export function creerPlacement(nombreDEtiquettes, nombreDeCases) {
  return geler(Array(nombreDEtiquettes).fill(null), Array(nombreDEtiquettes).fill(0), 1, nombreDeCases);
}

export function placer(placement, rangEtiquette, rangCase) {
  const bonRang = Number.isInteger(rangEtiquette) && rangEtiquette >= 0 && rangEtiquette < placement.cases.length;
  const bonneCase = rangCase === null || (Number.isInteger(rangCase) && rangCase >= 0 && rangCase < placement.nombreDeCases);
  if (!bonRang || !bonneCase) throw creerErreurDeJeu('placement_invalide');
  const cases = [...placement.cases];
  const ordre = [...placement.ordre];
  cases[rangEtiquette] = rangCase;
  ordre[rangEtiquette] = rangCase === null ? 0 : placement.suivant;
  return geler(cases, ordre, rangCase === null ? placement.suivant : placement.suivant + 1, placement.nombreDeCases);
}

export const toutEstPlace = (placement) => placement.cases.every((c) => c !== null);

// Rangs des étiquettes de la case, dans l'ordre où elles y ont été posées.
export function etiquettesDeLaCase(placement, rangCase) {
  return placement.cases
    .map((c, rang) => ({ c, rang }))
    .filter((e) => e.c === rangCase)
    .sort((a, b) => placement.ordre[a.rang] - placement.ordre[b.rang])
    .map((e) => e.rang);
}

// Premier rectangle { gauche, haut, largeur, hauteur } qui contient le point (bords compris).
export function caseSousLePoint(rectangles, x, y) {
  const i = rectangles.findIndex((r) => x >= r.gauche && x <= r.gauche + r.largeur && y >= r.haut && y <= r.haut + r.hauteur);
  return i < 0 ? null : i;
}
