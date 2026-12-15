// Verrou d'écriture du script : seul fichier du serveur à appeler LockService (lot-301.md § 6.7).

const ATTENTE_VERROU_MS = 20000;
// Gardé pour la durée de l'exécution : permet à un appel imbriqué de ne pas redemander le verrou.
const ETAT_DU_VERROU = { tenu: false };

// Ce qui a été lu avant le verrou peut être périmé : relire sous le verrou ce dont dépend une écriture.
function sousVerrou(fn, attenteMaxMs) {
  const attente = attenteMaxMs === undefined || attenteMaxMs === null ? ATTENTE_VERROU_MS : attenteMaxMs;
  const verrou = LockService.getScriptLock();
  return executerSousVerrou(fn, attente, {
    prendre: (ms) => verrou.tryLock(ms),
    liberer: () => verrou.releaseLock(),
    forcerEcriture: forcerEcriture,
    apresObtention: oublierReglages,
    etat: ETAT_DU_VERROU,
  });
}
