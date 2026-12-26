// Droits admin du compte, relus dans l'onglet Profils à chaque appel, et action `profil`, qui rend aussi l'état d'arrivée (lot-302.md § 6.5 et § 6.6 ; lot-312.md § 6.7).
// Règle : une action réservée aux admins commence par exigerDroit(contexte.idCompte, '<droit>') ; si elle écrit, elle le rappelle sous le verrou, avant d'écrire.

function lireDroits(idCompte) {
  const lignes = lireColonnes(lirePropriete('ID_JOUEURS'), 'Profils', ['ID compte', 'Droit contenu', 'Droit résultats']);
  const droits = droitsDuCompte(lignes, idCompte);
  if (droits.doublon) journaliserErreur('lireDroits', new Error('Plusieurs lignes Profils pour un même compte'));
  return { contenu: droits.contenu, resultats: droits.resultats };
}

function exigerDroit(idCompte, droit) {
  if (!aLeDroit(lireDroits(idCompte), droit)) throw creerErreur('droit_refuse');
}

function actionProfil(message, contexte) {
  return reponseProfil(contexte, lireProfilComplet);
}
