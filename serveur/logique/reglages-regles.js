// Règles pures de lecture de l'onglet Reglages (lot-301.md § 6.8).

// `lignes` : rendues par lireColonnes (colonnes Clé et Valeur).
function trouverReglage(lignes, cle) {
  const cleCherchee = texteDeCellule(cle);
  const trouvees = lignes.filter((ligne) => texteDeCellule(ligne.valeurs['Clé']) === cleCherchee);
  if (trouvees.length > 1) throw creerErreur('reglage_en_double');
  if (trouvees.length === 0) return null;
  return texteDeCellule(trouvees[0].valeurs['Valeur']);
}

function versEntier(texte) {
  if (typeof texte !== 'string' || !/^-?[0-9]+$/.test(texte.trim())) throw creerErreur('reglage_invalide');
  return parseInt(texte.trim(), 10);
}

if (typeof module !== 'undefined') {
  module.exports = { trouverReglage, versEntier };
}
