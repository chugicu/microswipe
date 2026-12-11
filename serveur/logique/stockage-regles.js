// Règles pures du module de stockage (lot-301.md § 6.6) ; le lot 214 n'y écrit que texteDeCellule, le lot 301 y ajoute les autres.

// Toute comparaison de cellule passe par ce texte : une cellule Sheets peut rendre un nombre, un booléen ou une date.
function texteDeCellule(valeur) {
  if (valeur === null || valeur === undefined || valeur === '') return '';
  if (valeur instanceof Date) return valeur.toISOString();
  return String(valeur).trim();
}

if (typeof module !== 'undefined') {
  module.exports = { texteDeCellule };
}
