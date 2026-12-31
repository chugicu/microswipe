// Liste des traitements appliqués aux réponses acceptées, sous le verrou de la synchronisation (lot-308.md § 6.9).

// Lot 310 : progression ; lot 402 : elo. Le lot 406 y ajoute le sien, { nom, appliquer(contexte) }, en modifiant cette fonction.
function listerTraitementsDerives() {
  return [
    creerTraitementProgression(dependancesDeProgression(() => lirePropriete('ID_CONTENU'))),
    { nom: 'elo', appliquer: appliquerTraitementElo },
  ];
}
