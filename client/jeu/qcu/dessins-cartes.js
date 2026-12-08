// Dessins neutres des cartes du QCU : des formes géométriques sans aucun sens médical, posées par rang d'affichage, jamais par réponse.
// Aucun rond ni bâtonnet (règle pédagogique 5, par prudence) ; trait et remplissage en `currentColor`, donc la couleur suit l'état de la carte.

export const FORMES_DES_CARTES = Object.freeze([
  '<polygon points="50,12 90,82 10,82"/>',
  '<polygon points="50,8 92,50 50,92 8,50"/>',
  '<polygon points="50,8 90,38 75,88 25,88 10,38"/>',
  '<polygon points="28,14 72,14 94,50 72,86 28,86 6,50"/>',
  '<polygon points="50,6 62,38 94,50 62,62 50,94 38,62 6,50 38,38"/>',
]);

// Balisage SVG décoratif de la forme du rang donné (de 0 à 4).
export function balisageDeLaCarte(rang) {
  const forme = FORMES_DES_CARTES[rang % FORMES_DES_CARTES.length];
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" fill="currentColor" fill-opacity="0.9" stroke="currentColor" stroke-width="4" stroke-linejoin="round">${forme}</svg>`;
}
