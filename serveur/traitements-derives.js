// Liste des traitements appliqués aux réponses acceptées, sous le verrou de la synchronisation (lot-308.md § 6.9).

// Lot 310 : progression. Les lots 402 et 406 y ajoutent les leurs, { nom, appliquer(contexte) }, en modifiant cette fonction.
function listerTraitementsDerives() {
  return [creerTraitementProgression(dependancesDeProgression(() => lirePropriete('ID_CONTENU')))];
}
