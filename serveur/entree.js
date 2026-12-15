// Point d'entrée de l'application web : seul fichier du serveur à appeler ContentService (lot-301.md § 6.5).

// Les propriétés absentes sont omises : verifierConfiguration les juge.
function lireConfigurationDuScript() {
  const proprietes = {};
  ['ENVIRONNEMENT'].concat(NOMS_DE_PROPRIETES_REQUISES).forEach((nom) => {
    const valeur = lirePropriete(nom);
    if (valeur !== null) proprietes[nom] = valeur;
  });
  return proprietes;
}

function doPost(e) {
  const texteRecu = e && e.postData && typeof e.postData.contents === 'string' ? e.postData.contents : null;
  const reponse = traiterRequete(texteRecu, {
    lireConfiguration: lireConfigurationDuScript,
    actions: tableDesActions(),
    verifierSession: refuserToutesLesSessions,
    journaliserErreur: journaliserErreur,
  });
  return ContentService.createTextOutput(JSON.stringify(reponse)).setMimeType(ContentService.MimeType.JSON);
}
