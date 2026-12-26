// Noms et identifiants du journal des réponses, pour tout ce qui le relit en entier (lot-314.md § 6.2). Fonctions pures.

const MODELE_PROPRIETE_JOURNAL = /^JOURNAL_([0-9]{4})$/;
// Identifiant d'installation, tiret, numéro d'ordre (celui de la synchronisation n'est pas exporté pour Node).
const MODELE_ID_REPONSE = /^([a-z][a-z0-9]{9})-([0-9]{6,15})$/;

// Noms des propriétés du script → années des fichiers Journal, croissantes, sans doublon.
function listerAnneesDuJournal(noms) {
  const annees = new Set();
  noms.forEach((nom) => {
    const trouve = MODELE_PROPRIETE_JOURNAL.exec(nom);
    if (trouve) annees.add(Number(trouve[1]));
  });
  return Array.from(annees).sort((a, b) => a - b);
}

if (typeof module !== 'undefined') {
  module.exports = { MODELE_PROPRIETE_JOURNAL, MODELE_ID_REPONSE, listerAnneesDuJournal };
}
