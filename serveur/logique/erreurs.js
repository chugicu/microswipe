// Erreurs prévues du serveur : un code en minuscules que le routeur transforme en réponse (lot-301.md § 6.3).

function creerErreur(code) {
  const erreur = new Error(code);
  erreur.code = code;
  return erreur;
}

function codeDeLErreur(erreur) {
  if (erreur && typeof erreur.code === 'string' && erreur.code !== '') return erreur.code;
  return null;
}

if (typeof module !== 'undefined') {
  module.exports = { creerErreur, codeDeLErreur };
}
