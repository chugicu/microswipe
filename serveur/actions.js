// Table des actions du serveur : un lot enregistre une action en ajoutant une ligne à tableDesActions() (lot-301.md § 6.4).

function tableDesActions() {
  return {
    ping: { executer: actionPing, publique: true },
  };
}

// Version du lot 301 de verifierSession : aucune session n'existe encore, le lot 302 la remplace.
function refuserToutesLesSessions(jeton) {
  throw creerErreur('session_invalide');
}

function actionPing(message, contexte) {
  return {
    ok: true,
    version: VERSION_SERVEUR,
    environnement: contexte.environnement,
    maintenant: maintenant(),
  };
}
