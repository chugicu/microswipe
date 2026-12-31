// ELO officiel en fonctions pures : conversions entre les onglets et le moteur, calcul d'un paquet, traitement dérivé `elo` (lot-402.md § 6.2 à § 6.6).
// Aucune formule ici : tout vient de `appliquerReponseElo` (logique/elo.js), comme pour le recalcul du lot 403. EN_TETE_SCORES est dans logique/progression-officielle.js.

const EN_TETE_ETALONNAGE = ['Question', 'ELO', 'Réponses comptées', 'Taux de réussite', 'Calculé le'];
const COLONNES_ELO_DE_SCORES = ['ELO', 'Provisoire', 'Réponses comptées', 'Calculé le'];
const CLE_VUES_DU_SUIVI = 'vues';
const MODELE_ID_QUESTION = /^Q-([0-9]{6})$/;
const CHIFFRES_DE_L_ID_QUESTION = 6;
// `restauration` : posée par la restauration du lot 317 (accord de l'auteur, 31 décembre 2026).
const RAISONS_DE_RECALCUL_ELO = [
  'premier_calcul', 'reglages_invalides', 'reglages_modifies', 'etat_illisible', 'ecriture_interrompue', 'restauration',
];
const CODES_D_ETAT_ILLISIBLE_ELO = ['vues_illisibles', 'scores_illisible', 'etalonnage_illisible'];
const DESCRIPTIONS_DES_REGLAGES_ELO = [
  { cle: 'elo.interne.depart', description: 'ELO de départ d\'un interne (nombre)' },
  { cle: 'elo.interne.k', description: 'K de l\'interne, par tranches de réponses comptées (0:K;N:K)' },
  { cle: 'elo.interne.provisoire', description: 'Nombre de réponses comptées avant la fin de la période provisoire' },
  { cle: 'elo.question.k', description: 'K d\'une question, par tranches de réponses qui l\'ont étalonnée (0:K;N:K)' },
  { cle: 'elo.question.poids_entrainement', description: 'Poids d\'une réponse d\'entraînement dans l\'étalonnage (0 à 1)' },
  { cle: 'elo.paliers', description: 'ELO de départ d\'une question, par palier (nom:valeur;nom:valeur)' },
  { cle: 'elo.planchers', description: 'Plancher d\'une question, par nom (nom:valeur;nom:valeur)' },
];

// ---- Conversions ----

// Une clé présente sur deux lignes vaut null : le moteur la dira illisible, plutôt que d'en choisir une.
function reglagesDepuisLignes(lignes) {
  const reglages = {};
  lignes.forEach(({ valeurs }) => {
    const cle = texteDeCellule(valeurs['Clé']);
    if (cle === '') return;
    reglages[cle] = Object.prototype.hasOwnProperty.call(reglages, cle) ? null : texteDeCellule(valeurs['Valeur']);
  });
  return reglages;
}

function numeroDeQuestion(id) {
  const lu = MODELE_ID_QUESTION.exec(id);
  return lu === null ? null : Number(lu[1]);
}

function idDeQuestion(numero) {
  return 'Q-' + String(numero).padStart(CHIFFRES_DE_L_ID_QUESTION, '0');
}

const estCompteElo = (valeur) => Number.isInteger(valeur) && valeur >= 0;

function lireVuesDuSuivi(etatSuivi) {
  if (!Object.prototype.hasOwnProperty.call(etatSuivi, CLE_VUES_DU_SUIVI)) return [];
  const vues = etatSuivi[CLE_VUES_DU_SUIVI];
  if (!Array.isArray(vues) || !vues.every(estCompteElo)) throw creerErreur('vues_illisibles');
  return vues;
}

function trierLesVues(numeros) {
  return Array.from(new Set(numeros)).sort((a, b) => a - b);
}

function ecrireVuesDansLeSuivi(etatSuivi, numeros) {
  return Object.assign({}, etatSuivi, { [CLE_VUES_DU_SUIVI]: trierLesVues(numeros) });
}

// Une cellule vide n'est pas un nombre : Number('') vaudrait 0.
function nombreDeCelluleElo(cellule, code) {
  const texte = texteDeCellule(cellule);
  if (texte === '' || !Number.isFinite(Number(texte))) throw creerErreur(code);
  return Number(texte);
}

function compteDeCelluleElo(cellule, code) {
  const nombre = nombreDeCelluleElo(cellule, code);
  if (!estCompteElo(nombre)) throw creerErreur(code);
  return nombre;
}

function etatInterneDepuisScores(ligne) {
  if (ligne === null || texteDeCellule(ligne.valeurs['ELO']) === '') return null;
  return {
    elo: nombreDeCelluleElo(ligne.valeurs['ELO'], 'scores_illisible'),
    reponsesComptees: compteDeCelluleElo(ligne.valeurs['Réponses comptées'], 'scores_illisible'),
  };
}

// ELO vide : ligne vidée par le recalcul du lot 403, la question s'étalonne de nouveau dessus.
function etatQuestionDepuisEtalonnage(ligne) {
  if (texteDeCellule(ligne.valeurs['ELO']) === '') return null;
  return {
    elo: nombreDeCelluleElo(ligne.valeurs['ELO'], 'etalonnage_illisible'),
    reponsesComptees: compteDeCelluleElo(ligne.valeurs['Réponses comptées'], 'etalonnage_illisible'),
    tauxDeReussite: nombreDeCelluleElo(ligne.valeurs['Taux de réussite'], 'etalonnage_illisible'),
  };
}

function cellulesDeScores(etatInterne, provisoire, recuLe) {
  return {
    'ELO': String(etatInterne.elo),
    'Provisoire': provisoire ? 'oui' : 'non',
    'Réponses comptées': String(etatInterne.reponsesComptees),
    'Calculé le': recuLe,
  };
}

function ligneDEtalonnage(idQuestion, etatQuestion, recuLe) {
  return {
    'Question': idQuestion,
    'ELO': String(etatQuestion.elo),
    'Réponses comptées': String(etatQuestion.reponsesComptees),
    'Taux de réussite': String(etatQuestion.tauxDeReussite),
    'Calculé le': recuLe,
  };
}

function ligneSelonEnTete(enTete, valeurs) {
  return enTete.map((nom) => (valeurs[nom] === undefined ? '' : valeurs[nom]));
}

function versReponseElo(element, idCompte) {
  const { question, mode, reTest, resultat, reponsesProposees } = element;
  return { idCompte, question, mode, reTest, resultat, reponsesProposees };
}

function lotDemandeLesQuestions(reponses) {
  return reponses.some(({ reTest, mode }) => {
    if (reTest === true || !Object.prototype.hasOwnProperty.call(EFFETS_ELO_PAR_MODE, mode)) return false;
    const effets = EFFETS_ELO_PAR_MODE[mode];
    return effets.interne || effets.question !== 'aucun';
  });
}

// ---- Calcul d'un paquet ----

function calculerLotElo({ idCompte, reponses, reglagesLus, questions, interne, etatsDesQuestions, vues }) {
  const etat = creerEtatElo();
  if (interne !== null) etat.internes[idCompte] = Object.assign({}, interne);
  Object.keys(etatsDesQuestions).forEach((id) => { etat.questions[id] = Object.assign({}, etatsDesQuestions[id]); });
  etat.vues[idCompte] = {};
  vues.forEach((numero) => { etat.vues[idCompte][idDeQuestion(numero)] = true; });

  const etalonnees = {};
  reponses.forEach((reponse) => {
    const effet = appliquerReponseElo(etat, versReponseElo(reponse, idCompte), questions, reglagesLus);
    if (effet.questionEtalonnee) etalonnees[reponse.question] = effet.question;
  });
  if (!Object.prototype.hasOwnProperty.call(etat.internes, idCompte)) etat.internes[idCompte] = creerEtatInterneElo(reglagesLus);

  const apres = etat.internes[idCompte];
  const vuesApres = trierLesVues(Object.keys(etat.vues[idCompte]).map(numeroDeQuestion).filter((numero) => numero !== null));
  return {
    interne: apres,
    provisoire: estProvisoire(apres, reglagesLus),
    interneAEcrire: interne === null || interne.elo !== apres.elo || interne.reponsesComptees !== apres.reponsesComptees,
    questions: etalonnees,
    vues: vuesApres,
    vuesChangees: JSON.stringify(vuesApres) !== JSON.stringify(vues),
    sansEffet: etat.sansEffet,
  };
}

// ---- Traitement dérivé ----

// Première ligne de chaque question du paquet.
function lignesDEtalonnageDuPaquet(etalonnage, reponses) {
  const voulues = new Set(reponses.map((r) => r.question));
  const parQuestion = new Map();
  etalonnage.forEach((ligne) => {
    const id = texteDeCellule(ligne.valeurs['Question']);
    if (voulues.has(id) && !parQuestion.has(id)) parQuestion.set(id, ligne);
  });
  return parQuestion;
}

function executerTraitementElo({ idCompte, recuLe, reponses, etatSuivi }, dependances) {
  const d = dependances;
  if (reponses.length === 0) return undefined;
  const bruts = d.lireReglagesBruts();
  const lus = lireReglagesElo(bruts);
  if (!lus.valide) {
    d.noterRecalcul('reglages_invalides', recuLe);
    return undefined;
  }
  const empreinte = empreinteDesReglagesElo(bruts);
  const ancienne = d.lireEmpreinte();
  if (ancienne !== empreinte) {
    d.ecrireEmpreinte(empreinte);
    d.noterRecalcul(ancienne === null || ancienne === '' ? 'premier_calcul' : 'reglages_modifies', recuLe);
  }

  let resultat;
  try {
    const vues = lireVuesDuSuivi(etatSuivi);
    const ligneScores = d.lireLigneScores(idCompte);
    const interne = etatInterneDepuisScores(ligneScores);
    const avecQuestions = lotDemandeLesQuestions(reponses);
    const questions = avecQuestions ? indexerQuestionsElo(d.lireQuestions()) : {};
    const parQuestion = avecQuestions ? lignesDEtalonnageDuPaquet(d.lireEtalonnage(), reponses) : new Map();
    const etatsDesQuestions = {};
    parQuestion.forEach((ligne, id) => {
      const etatQuestion = etatQuestionDepuisEtalonnage(ligne);
      if (etatQuestion !== null) etatsDesQuestions[id] = etatQuestion;
    });

    resultat = calculerLotElo({ idCompte, reponses, reglagesLus: lus.reglages, questions, interne, etatsDesQuestions, vues });

    // Étalonnage, puis Scores, puis Suivi (écrit par la synchronisation) : ordre voulu (§ 6.6).
    const etalonnees = Object.keys(resultat.questions);
    if (etalonnees.length > 0) {
      const modifiees = [];
      const nouvelles = [];
      etalonnees.forEach((id) => {
        const valeurs = ligneDEtalonnage(id, resultat.questions[id], recuLe);
        if (parQuestion.has(id)) modifiees.push({ numero: parQuestion.get(id).numero, valeurs });
        else nouvelles.push(valeurs);
      });
      d.ecrireEtalonnage(modifiees, nouvelles);
    }
    if (resultat.interneAEcrire) d.ecrireScores(idCompte, ligneScores, cellulesDeScores(resultat.interne, resultat.provisoire, recuLe));
  } catch (erreur) {
    d.noterRecalcul(CODES_D_ETAT_ILLISIBLE_ELO.includes(codeDeLErreur(erreur)) ? 'etat_illisible' : 'ecriture_interrompue', recuLe);
    throw erreur;
  }
  return resultat.vuesChangees ? ecrireVuesDansLeSuivi(etatSuivi, resultat.vues) : undefined;
}

// ---- Données de l'essai ----

// Fictives, égales à celles des tests du lot 401 (un test compare) ; elles ne vont que dans le classeur fictif.
function donneesDEssaiElo() {
  const question = (numero, palier, plancher, simplifiee) => ({
    'ID': idDeQuestion(numero), 'Palier': palier, 'Plancher': plancher || '', 'Simplifiée': simplifiee || 'non',
  });
  return {
    reglages: {
      'elo.interne.depart': '1000',
      'elo.interne.k': '0:40;5:20;10:10',
      'elo.interne.provisoire': '5',
      'elo.question.k': '0:8;3:4',
      'elo.question.poids_entrainement': '0.5',
      'elo.paliers': 'facile:800;moyen:1000;difficile:1200;avancé:1400',
      'elo.planchers': 'difficile:1100;avancé:1300',
    },
    questions: [1, 2, 3, 4, 5, 6].map((numero) => question(numero, 'moyen')).concat([
      question(7, 'difficile', 'difficile'),
      question(8, 'facile', 'avancé'),
      question(9, 'moyen', '', 'oui'),
      question(10, ''),
      question(11, 'inconnu'),
      question(12, 'moyen', 'inconnu'),
    ]),
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    EN_TETE_ETALONNAGE,
    COLONNES_ELO_DE_SCORES,
    CLE_VUES_DU_SUIVI,
    MODELE_ID_QUESTION,
    RAISONS_DE_RECALCUL_ELO,
    DESCRIPTIONS_DES_REGLAGES_ELO,
    reglagesDepuisLignes,
    numeroDeQuestion,
    idDeQuestion,
    lireVuesDuSuivi,
    ecrireVuesDansLeSuivi,
    etatInterneDepuisScores,
    etatQuestionDepuisEtalonnage,
    cellulesDeScores,
    ligneDEtalonnage,
    ligneSelonEnTete,
    versReponseElo,
    lotDemandeLesQuestions,
    calculerLotElo,
    executerTraitementElo,
    donneesDEssaiElo,
  };
}
