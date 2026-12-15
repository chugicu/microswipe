// Règle pure de l'installation de l'environnement de test (lot-301.md § 6.10).

// On n'installe que sur un projet vierge : jamais par-dessus des identifiants existants, jamais en production.
function peutInstaller(proprietes) {
  const p = proprietes || {};
  if (p.ENVIRONNEMENT !== undefined && p.ENVIRONNEMENT !== null && p.ENVIRONNEMENT !== 'test') return false;
  return !['ID_DOSSIER_DONNEES', 'ID_CONTENU', 'ID_JOUEURS'].some((nom) => p[nom] !== undefined && p[nom] !== null);
}

if (typeof module !== 'undefined') {
  module.exports = { peutInstaller };
}
