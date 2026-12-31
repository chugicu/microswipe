// Table des actions du serveur : un lot enregistre une action en ajoutant une ligne à tableDesActions() (lot-301.md § 6.4).

function tableDesActions() {
  return {
    ping: { executer: actionPing, publique: true },
    profil: { executer: actionProfil, publique: false },
    contenu: { executer: actionContenu, publique: false },
    synchroniser: { executer: actionSynchroniser, publique: false },
    consentir: { executer: actionConsentir, publique: false },
    reglerClassement: { executer: actionReglerClassement, publique: false },
    lireEvaluation: { executer: actionLireEvaluation, publique: false },
    rendreEvaluation: { executer: actionRendreEvaluation, publique: false },
    exporterResultats: { executer: actionExporterResultats, publique: false },
    corrigerQuestion: { executer: actionCorrigerQuestion, publique: false },
    archiverQuestion: { executer: actionArchiverQuestion, publique: false },
    retablirQuestion: { executer: actionRetablirQuestion, publique: false },
    suggererCorrection: { executer: actionSuggererCorrection, publique: false },
    corrigerReponse: { executer: actionCorrigerReponse, publique: false },
    validerQuestion: { executer: actionValiderQuestion, publique: false },
    etatDesSauvegardes: { executer: actionEtatDesSauvegardes, publique: false },
    noterTelechargement: { executer: actionNoterTelechargement, publique: false },
    eloRecalculEtat: { executer: actionEloRecalculEtat, publique: false },
    eloRecalculTranche: { executer: actionEloRecalculTranche, publique: false },
  };
}

function actionPing(message, contexte) {
  return {
    ok: true,
    version: VERSION_SERVEUR,
    environnement: contexte.environnement,
    maintenant: maintenant(),
  };
}
