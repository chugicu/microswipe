// Vérification d'une session ouverte dans Carnet Réa, en lecture seule ; la logique est dans logique/session-regles.js (lot-302.md § 6.4).

// Garde, pour la durée de l'exécution, les sessions déjà vérifiées (empreinte → ID compte).
const SESSIONS_VERIFIEES = {};

function verifierSession(jeton) {
  return verifierSessionAvec(jeton, {
    empreinteDuJeton: empreinteDuJeton,
    memoire: SESSIONS_VERIFIEES,
    lireCache: lireCache,
    ecrireCache: ecrireCache,
    lirePropriete: lirePropriete,
    ongletExiste: ongletExiste,
    trouverLigne: trouverLigne,
    lireColonnes: lireColonnes,
    maintenant: maintenant,
    journaliserErreur: journaliserErreur,
  });
}
