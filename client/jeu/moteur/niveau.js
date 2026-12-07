// Préparation d'un niveau de la campagne à partir de l'index du paquet (lot-201.md § 6.5).
// Un niveau partiellement validé se joue avec ses questions jouables ; seul un niveau sans aucune question jouable est fermé.

import { OUI, TYPES_JOUABLES } from './constantes.js';
import { creerErreurDeJeu, lireEntier, lireReglagesDuNiveau, texte } from './lecture.js';
import { preparerQuestion } from './reponses.js';

export function estSimplifiee(question) {
  return texte(question['Simplifiée']) === OUI;
}

// Classement par Ordre croissant ; un Ordre illisible passe après les autres ; Array.prototype.sort est stable (ordre du paquet à égalité).
function trierParOrdre(lignes) {
  return lignes
    .map((ligne) => ({ ligne, ordre: lireEntier(ligne.Ordre) }))
    .sort((a, b) => {
      if (a.ordre === null && b.ordre === null) return 0;
      if (a.ordre === null) return 1;
      if (b.ordre === null) return -1;
      return a.ordre - b.ordre;
    })
    .map(({ ligne }) => ligne);
}

export function preparerNiveau(index, idNiveau) {
  const niveau = index.niveauxParId.get(texte(idNiveau));
  if (!niveau) throw creerErreurDeJeu('niveau_inconnu');
  const id = texte(niveau.ID);
  const type = texte(niveau.Type);
  const niveauSimplifie = texte(niveau['Simplifié']) === OUI;

  if (!TYPES_JOUABLES.includes(type)) {
    return { niveau: id, type, jouable: false, questions: [], ecartees: [], prevues: 0, incomplet: false, simplifie: niveauSimplifie };
  }

  const reglages = lireReglagesDuNiveau(niveau['Réglages']);
  const lignes = index.compositionParNiveau.get(id) ?? [];
  const questions = [];
  const ecartees = [];
  const rencontrees = new Set();
  let questionSimplifiee = false;

  for (const ligne of trierParOrdre(lignes)) {
    const idQuestion = texte(ligne.Question);
    const question = index.questionsParId.get(idQuestion);
    if (!question) {
      ecartees.push({ question: idQuestion, motif: 'question_absente' });
      continue;
    }
    if (rencontrees.has(idQuestion)) {
      ecartees.push({ question: idQuestion, motif: 'question_en_double' });
      continue;
    }
    rencontrees.add(idQuestion);
    const preparee = preparerQuestion(question, reglages, index);
    if (preparee.jouable) {
      questions.push(preparee.question);
      if (estSimplifiee(question)) questionSimplifiee = true;
    } else {
      ecartees.push({ question: idQuestion, motif: preparee.motif });
    }
  }

  const prevue = Object.prototype.hasOwnProperty.call(index.compositionPrevue, id) ? index.compositionPrevue[id] : undefined;
  const prevues = Number.isInteger(prevue) && prevue >= 0 ? prevue : lignes.length;

  return {
    niveau: id,
    type,
    jouable: questions.length >= 1,
    questions,
    ecartees,
    prevues,
    incomplet: questions.length < prevues,
    simplifie: niveauSimplifie || questionSimplifiee,
  };
}
