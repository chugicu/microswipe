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

// Boîte de Petri décorative (aspect « petri ») : un disque de laboratoire et des colonies rondes et bombées (dégradé radial + reflet), placées par rang d'affichage ; elles n'apparaissent que sur un choix coché ou corrigé (CSS).
// Une colonie n'est pas une bactérie : la règle pédagogique 5 (formes de bactéries) ne s'y applique pas (décision de l'auteur, 9 décembre 2026).
export const COLONIES_DES_BOITES = Object.freeze([
  [[38, 40, 7], [62, 55, 9], [42, 65, 6]],
  [[60, 36, 8], [37, 54, 9], [60, 65, 6]],
  [[35, 46, 8], [58, 42, 7], [49, 65, 9]],
  [[41, 37, 7], [63, 52, 8], [37, 62, 7]],
  [[36, 43, 8], [60, 40, 7], [52, 64, 9]],
]);

export function balisageDeLaBoite(rang) {
  const id = `bombe-${rang % COLONIES_DES_BOITES.length}`;
  const colonies = COLONIES_DES_BOITES[rang % COLONIES_DES_BOITES.length]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.28}" fill="white" fill-opacity="0.75"/>`).join('');
  const degrade = `<defs><radialGradient id="${id}" cx="0.38" cy="0.35" r="0.75"><stop offset="0" stop-color="white" stop-opacity="0.85"/><stop offset="0.45" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0.65"/></radialGradient></defs>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${degrade}<circle class="petri-bord" cx="50" cy="50" r="46"/><circle class="petri-fond" cx="50" cy="50" r="38"/><g class="petri-colonies">${colonies}</g></svg>`;
}
