// Partie de la campagne : création, saisie, correction, score, étoiles, re-test et événements (lot-201.md § 6.6 et § 6.7).
// L'état est un objet JSON simple, pour que la reprise (lot 209) le sauvegarde tel quel ; le hasard arrive par un paramètre.

import {
  ALPHABET_ID_PARTIE,
  MODE_CAMPAGNE,
  POURCENT,
  QUESTIONS_MAX_PAR_PARTIE,
  REPONSES_PROPOSEES_MAX,
  REPONSES_PROPOSEES_MIN,
  TOLERANCE_SCORE,
} from './constantes.js';
import { creerErreurDeJeu, lireSeuilsEtoiles } from './lecture.js';
import { corriger } from './reponses.js';

const MODELE_ID_PARTIE = /^p[a-z0-9]{9}$/;
const LONGUEUR_ID_PARTIE = 9;

const copier = (valeur) => JSON.parse(JSON.stringify(valeur));

const estObjetSimple = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);

const estPourcentage = (n) => Number.isInteger(n) && n >= 1 && n <= POURCENT;

export function genererIdPartie(octets) {
  let id = 'p';
  for (let i = 0; i < LONGUEUR_ID_PARTIE; i += 1) {
    id += ALPHABET_ID_PARTIE[octets[i] % ALPHABET_ID_PARTIE.length];
  }
  return id;
}

export function tirerSansRemise(elements, nombre, aleatoire) {
  const copie = [...elements];
  const longueur = copie.length;
  if (!Number.isInteger(nombre) || nombre < 1 || nombre > longueur) throw creerErreurDeJeu('tirage_impossible');
  for (let i = 0; i < nombre; i += 1) {
    const tire = aleatoire();
    // Un tirage hors de [0, 1) donnerait une position hors du tableau.
    if (!(typeof tire === 'number' && tire >= 0 && tire < 1)) throw creerErreurDeJeu('tirage_impossible');
    const j = i + Math.floor(tire * (longueur - i));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie.slice(0, nombre);
}

export function optionsDuNiveau(index, idPartie) {
  const seuilsEtoiles = lireSeuilsEtoiles(index.reglages);
  if (seuilsEtoiles === null) throw creerErreurDeJeu('reglage_invalide');
  return { idPartie, seuilsEtoiles, seuilDeReussite: seuilsEtoiles[0], tirage: null, reTestAutorise: true, modeTest: false };
}

function optionsValides(options) {
  if (!estObjetSimple(options)) return false;
  const { idPartie, seuilsEtoiles, seuilDeReussite, tirage, reTestAutorise, modeTest } = options;
  if (typeof idPartie !== 'string' || !MODELE_ID_PARTIE.test(idPartie)) return false;
  if (seuilsEtoiles !== null) {
    if (!Array.isArray(seuilsEtoiles) || seuilsEtoiles.length !== 3 || !seuilsEtoiles.every(estPourcentage)) return false;
    if (seuilsEtoiles[0] > seuilsEtoiles[1] || seuilsEtoiles[1] > seuilsEtoiles[2]) return false;
  }
  if (!estPourcentage(seuilDeReussite)) return false;
  if (tirage !== null) {
    if (!estObjetSimple(tirage) || !Number.isInteger(tirage.nombre) || typeof tirage.aleatoire !== 'function') return false;
  }
  return typeof reTestAutorise === 'boolean' && typeof modeTest === 'boolean';
}

export function creerPartie(niveauPrepare, options) {
  if (!niveauPrepare || niveauPrepare.jouable !== true) throw creerErreurDeJeu('niveau_non_jouable');
  if (!optionsValides(options)) throw creerErreurDeJeu('option_invalide');
  const questions = options.tirage === null
    ? niveauPrepare.questions
    : tirerSansRemise(niveauPrepare.questions, options.tirage.nombre, options.tirage.aleatoire);
  if (questions.length > QUESTIONS_MAX_PAR_PARTIE) throw creerErreurDeJeu('niveau_trop_long');
  return {
    v: 1,
    partie: options.idPartie,
    mode: MODE_CAMPAGNE,
    niveau: niveauPrepare.niveau,
    type: niveauPrepare.type,
    modeTest: options.modeTest,
    simplifie: niveauPrepare.simplifie,
    seuilsEtoiles: options.seuilsEtoiles === null ? null : [...options.seuilsEtoiles],
    seuilDeReussite: options.seuilDeReussite,
    reTestAutorise: options.reTestAutorise,
    questions: copier(questions),
    reponses: [],
    reTests: [],
  };
}

export function estTerminee(etat) {
  return etat.reponses.length === etat.questions.length;
}

export function questionCourante(etat) {
  return estTerminee(etat) ? null : etat.questions[etat.reponses.length];
}

export function estNombreDeReponsesProposees(n) {
  return Number.isInteger(n) && n >= REPONSES_PROPOSEES_MIN && n <= REPONSES_PROPOSEES_MAX;
}

// La mécanique donne le nombre de réponses montrées ; le moteur ne le calcule pas et ne lui donne aucune valeur par défaut.
export function controlerSaisie(saisie) {
  if (!estObjetSimple(saisie)) throw creerErreurDeJeu('saisie_mal_formee');
  if (!Number.isInteger(saisie.temps) || saisie.temps < 0) throw creerErreurDeJeu('temps_invalide');
  if (!estNombreDeReponsesProposees(saisie.reponsesProposees)) throw creerErreurDeJeu('reponses_proposees_invalides');
}

// Les 12 champs du contrat avec la file de synchronisation (lot-309.md § 4) : la forme ne change jamais avec la saisie.
function evenementDeReponse(etat, idQuestion, correction, saisie, reTest) {
  return {
    question: idQuestion,
    mode: etat.mode,
    niveau: etat.niveau,
    partie: etat.partie,
    questionsDeLaPartie: etat.questions.length,
    resultat: correction.resultat,
    reponseDonnee: correction.reponseDonnee,
    temps: saisie.temps,
    reponsesProposees: saisie.reponsesProposees,
    certitude: '',
    reTest,
    modeTest: etat.modeTest,
  };
}

export function calculerScore(etat) {
  const somme = etat.reponses.reduce((total, reponse) => total + reponse.resultat, 0);
  return somme / etat.questions.length;
}

export function calculerEtoiles(score, seuils) {
  if (seuils === null) return 0;
  return seuils.filter((seuil) => score * POURCENT >= seuil - TOLERANCE_SCORE).length;
}

export function estReussie(score, seuilDeReussite) {
  return score * POURCENT >= seuilDeReussite - TOLERANCE_SCORE;
}

export function resumerPartie(etat) {
  if (!estTerminee(etat)) throw creerErreurDeJeu('partie_en_cours');
  const score = calculerScore(etat);
  return {
    partie: etat.partie,
    mode: etat.mode,
    niveau: etat.niveau,
    type: etat.type,
    questionsDeLaPartie: etat.questions.length,
    score,
    etoiles: calculerEtoiles(score, etat.seuilsEtoiles),
    reussi: estReussie(score, etat.seuilDeReussite),
    modeTest: etat.modeTest,
    resultats: etat.questions.map((question, i) => ({ question: question.id, resultat: etat.reponses[i].resultat })),
  };
}

function corrigerAvecAttendu(question, reponse) {
  return { ...corriger(question, reponse), attendu: [...question.attendu] };
}

export function repondre(etat, saisie) {
  if (estTerminee(etat)) throw creerErreurDeJeu('partie_terminee');
  controlerSaisie(saisie);
  const question = questionCourante(etat);
  const correction = corrigerAvecAttendu(question, saisie.reponse);
  const nouvelEtat = {
    ...etat,
    reponses: [...etat.reponses, { resultat: correction.resultat, reponseDonnee: correction.reponseDonnee, temps: saisie.temps }],
  };
  return {
    etat: nouvelEtat,
    correction,
    evenementReponse: evenementDeReponse(nouvelEtat, question.id, correction, saisie, false),
    evenementFin: estTerminee(nouvelEtat) ? resumerPartie(nouvelEtat) : null,
  };
}

export function questionsARetester(etat) {
  if (!estTerminee(etat) || !etat.reTestAutorise) return [];
  return etat.questions
    .filter((question, i) => etat.reponses[i].resultat < 1)
    .map((question) => question.id)
    .filter((id) => !etat.reTests.includes(id));
}

// Le re-test est hors score : ni `reponses`, ni le score, ni les étoiles ne changent.
export function repondreReTest(etat, idQuestion, saisie) {
  if (!questionsARetester(etat).includes(idQuestion)) throw creerErreurDeJeu('re_test_refuse');
  controlerSaisie(saisie);
  const question = etat.questions.find((q) => q.id === idQuestion);
  const correction = corrigerAvecAttendu(question, saisie.reponse);
  const nouvelEtat = { ...etat, reTests: [...etat.reTests, idQuestion] };
  return {
    etat: nouvelEtat,
    correction,
    evenementReponse: evenementDeReponse(nouvelEtat, idQuestion, correction, saisie, true),
  };
}
