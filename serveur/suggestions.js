// Branchement de l'action `suggererCorrection` sur le module de stockage (lot-315.md § 6.5).

function actionSuggererCorrection(message, contexte) {
  return traiterSuggestion(message, contexte.idCompte, {
    exigerDroit: exigerDroit,
    lireReferences: lireReferencesDuContenu,
    sousVerrou: sousVerrou,
    lireEnTete: lireEnTeteDesSignalements,
    lireSignalements: lireSignalementsDuCompte,
    ajouterSignalements: ajouterSignalements,
    maintenant: maintenant,
  });
}
