// Suggestion de correction d'un admin : une ligne ajoutée à l'onglet Signalements, à la suite des signalements des internes (lot-315.md § 6.5).

const TYPE_SUGGESTION = 'suggestion';

// Rend null si le même auteur a déjà écrit ce contenu : un renvoi après une réponse perdue ne fait pas de doublon.
function construireSuggestion({ demande, idCompte, date, references, ids, existants }) {
  const { question } = demande;
  const message = nettoyerTexteSignale(demande.message);
  const reponseProposee = nettoyerTexteSignale(demande.reponseProposee);
  const cle = cleDuSignalement({ auteur: idCompte, question, message, reponseProposee });
  if (existants.map(cleDuSignalement).includes(cle)) return null;
  const { fait, champ } = references.get(question) || { fait: '', champ: '' };
  return [
    formaterIdentifiant(PREFIXE_SIGNALEMENT, CHIFFRES_SIGNALEMENT, prochainNumero(ids, PREFIXE_SIGNALEMENT)), date, idCompte, TYPE_SUGGESTION,
    question, fait, champ, message, reponseProposee, ETAT_SIGNALEMENT_OUVERT, '', '', '',
  ];
}

// Ni contrôle d'import, ni Historique, ni hausse de version : seule exception à la règle 11, et aucune ligne existante n'est modifiée.
function traiterSuggestion(message, idCompte, dependances) {
  const d = dependances;
  d.exigerDroit(idCompte, 'contenu');
  const demande = message || {};
  const references = typeof demande.question === 'string' && MOTIF_QUESTION.test(demande.question) ? d.lireReferences([demande.question]) : new Map();
  const defaut = validerSignalement(demande, new Set(references.keys()));
  if (defaut !== null) throw creerErreur(defaut.motif === 'question_inconnue' ? 'question_introuvable' : 'message_invalide');
  return d.sousVerrou(() => {
    d.exigerDroit(idCompte, 'contenu');
    const enTete = d.lireEnTete();
    if (enTete !== null && JSON.stringify(enTete) !== JSON.stringify(EN_TETE_SIGNALEMENTS)) throw creerErreur('signalements_indisponibles');
    const { ids, existants } = d.lireSignalements(idCompte);
    const ligne = construireSuggestion({ demande, idCompte, date: d.maintenant(), references, ids, existants });
    if (ligne === null) return { ok: true, dejaFait: true, id: '' };
    d.ajouterSignalements(lignesProtegees([ligne]));
    return { ok: true, dejaFait: false, id: ligne[0] };
  });
}

if (typeof module !== 'undefined') {
  module.exports = { TYPE_SUGGESTION, construireSuggestion, traiterSuggestion };
}
