// Fonctions pures des signalements d'erreur des internes : validation, doublons de contenu, lignes de l'onglet Signalements (lot-311.md § 6.3 et § 6.4).

const EN_TETE_SIGNALEMENTS = [
  'ID', 'Date', 'Auteur', 'Type', 'Question', 'Fait', 'Champ', 'Message', 'Réponse proposée',
  'État', 'Traité par', 'Traité le', 'Décision',
];
const PREFIXE_SIGNALEMENT = 'SIG-';
const CHIFFRES_SIGNALEMENT = 4;
const TYPE_SIGNALEMENT_INTERNE = 'signalement';
const ETAT_SIGNALEMENT_OUVERT = 'ouvert';
// Mêmes valeurs que MESSAGE_SIGNALEMENT_MAX et REPONSE_PROPOSEE_MAX du téléphone (client/signalement/regles.js) : si l'une change, l'autre suit.
const LONGUEUR_MAX_MESSAGE = 1000;
const LONGUEUR_MAX_REPONSE_PROPOSEE = 300;
const COLONNES_DE_SAISIE = ['Message', 'Réponse proposée'];
// Ne peut pas figurer dans une cellule : deux contenus différents ne donnent jamais la même clé.
const SEPARATEUR_DE_CLE = '\u0000';

function nettoyerTexteSignale(texte) {
  return texte.replace(/\r\n?/g, '\n').trim();
}

function validerSignalement(element, questionsConnues) {
  const { question, message, reponseProposee } = element;
  if (typeof question !== 'string' || !MOTIF_QUESTION.test(question) || !questionsConnues.has(question)) {
    return { motif: 'question_inconnue' };
  }
  const longueur = (texte) => nettoyerTexteSignale(texte).length;
  if (typeof message !== 'string' || longueur(message) === 0 || longueur(message) > LONGUEUR_MAX_MESSAGE) {
    return { motif: 'champ_invalide', champ: 'message' };
  }
  if (typeof reponseProposee !== 'string' || longueur(reponseProposee) > LONGUEUR_MAX_REPONSE_PROPOSEE) {
    return { motif: 'champ_invalide', champ: 'reponseProposee' };
  }
  return null;
}

function cleDuSignalement({ auteur, question, message, reponseProposee }) {
  return [auteur, question, message, reponseProposee].map(nettoyerTexteSignale).join(SEPARATEUR_DE_CLE);
}

// Un signalement au contenu déjà présent n'est pas réécrit : un renvoi après une écriture interrompue ne fait pas de doublon.
function construireSignalements({ elements, resultats, idCompte, recuLe, references, idsExistants, existants }) {
  const vues = new Set(existants.map(cleDuSignalement));
  const lignes = [];
  let ignores = 0;
  let numero = prochainNumero(idsExistants, PREFIXE_SIGNALEMENT);
  elements.forEach((element, rang) => {
    if (element.type !== TYPE_SIGNALEMENT_INTERNE || resultats[rang].statut !== 'accepte') return;
    const { question } = element;
    const message = nettoyerTexteSignale(element.message);
    const reponseProposee = nettoyerTexteSignale(element.reponseProposee);
    const cle = cleDuSignalement({ auteur: idCompte, question, message, reponseProposee });
    if (vues.has(cle)) {
      ignores += 1;
      return;
    }
    vues.add(cle);
    const { fait, champ } = references.get(question) || { fait: '', champ: '' };
    lignes.push([
      formaterIdentifiant(PREFIXE_SIGNALEMENT, CHIFFRES_SIGNALEMENT, numero), recuLe, idCompte, TYPE_SIGNALEMENT_INTERNE,
      question, fait, champ, message, reponseProposee, ETAT_SIGNALEMENT_OUVERT, '', '', '',
    ]);
    numero += 1;
  });
  return { lignes, ignores };
}

// Ce que l'interne a écrit reste du texte, jamais une formule.
function lignesProtegees(lignes) {
  const positions = COLONNES_DE_SAISIE.map((nom) => EN_TETE_SIGNALEMENTS.indexOf(nom));
  return lignes.map((ligne) => ligne.map((valeur, i) => (positions.includes(i) ? protegerTexteDuJournal(valeur) : valeur)));
}

if (typeof module !== 'undefined') {
  module.exports = {
    EN_TETE_SIGNALEMENTS,
    PREFIXE_SIGNALEMENT,
    CHIFFRES_SIGNALEMENT,
    TYPE_SIGNALEMENT_INTERNE,
    ETAT_SIGNALEMENT_OUVERT,
    LONGUEUR_MAX_MESSAGE,
    LONGUEUR_MAX_REPONSE_PROPOSEE,
    nettoyerTexteSignale,
    validerSignalement,
    cleDuSignalement,
    construireSignalements,
    lignesProtegees,
  };
}
