// Journalisation des erreurs imprévues dans les journaux d'exécution, sans écrire dans aucun fichier (lot-301.md § 6.9).

function journaliserErreur(contexte, erreur) {
  try {
    const pile = erreur && erreur.stack ? erreur.stack : String(erreur);
    console.error(contexte + ' : ' + pile);
  } catch (autre) {
    // La journalisation ne doit jamais faire échouer l'appelant.
  }
}
