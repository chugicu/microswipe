// Règles pures du QCM, à une ou plusieurs bonnes réponses (extension du lot 205) : lecture de la clé `qcm` des Réglages, vérification, tirage, saisie et états de correction.
// Les bonnes réponses sont la liste `;` de `Réponse propre` ; notation tout ou rien. Aucun accès à la page ; le hasard arrive par `aleatoire`.

import { creerErreurDeJeu, lireEntier, texte } from '../moteur/lecture.js';
import { ASPECTS_DU_QCU, CHOIX_QCU_MAX, CHOIX_QCU_MIN, leurresDistincts, melanger } from '../qcu/regles-qcu.js';

export const CHOIX_QCM_MIN = CHOIX_QCU_MIN;
export const CHOIX_QCM_MAX = CHOIX_QCU_MAX;
export const ASPECTS_DU_QCM = ASPECTS_DU_QCU;

// Colonnes qu'une question QCM montre (lot 316 : à inscrire dans `Champs validés`).
export const COLONNES_MONTREES_DU_QCM = Object.freeze(['Questions:Énoncé', 'Questions:Réponse propre', 'Questions:Leurres']);

// Le nombre de bonnes réponses n'est jamais montré : seulement cette phrase.
export const TEXTES_DU_QCM = Object.freeze({
  groupeChoix: 'Réponses proposées',
  consigne: 'Plusieurs réponses possibles',
  valider: 'Valider',
});

const ILLISIBLE = Object.freeze({ lisible: false });
const estObjetSimple = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);

export function lireReglagesDuQcm(texteReglages) {
  const brut = texte(texteReglages);
  if (brut === '') return ILLISIBLE;
  let valeur;
  try {
    valeur = JSON.parse(brut);
  } catch {
    return ILLISIBLE;
  }
  if (!estObjetSimple(valeur) || valeur.v !== 1 || !estObjetSimple(valeur.qcm)) return ILLISIBLE;
  const { choix: brutChoix, aspect: brutAspect } = valeur.qcm;
  let aspect = 'ardoises';
  if (brutAspect !== undefined) {
    if (typeof brutAspect !== 'string' || !ASPECTS_DU_QCM.includes(texte(brutAspect))) return ILLISIBLE;
    aspect = texte(brutAspect);
  }
  if (typeof brutChoix !== 'number' && typeof brutChoix !== 'string') return ILLISIBLE;
  const choix = lireEntier(texte(brutChoix));
  if (choix === null || choix < CHOIX_QCM_MIN || choix > CHOIX_QCM_MAX) return ILLISIBLE;
  return Object.freeze({ lisible: true, choix, aspect });
}

// Motif d'écart, ou null si la question est jouable : il faut au moins un leurre à côté des bonnes réponses.
export function verifierQuestionDuQcm({ question, ligne, niveau }) {
  const reglages = lireReglagesDuQcm(niveau?.['Réglages']);
  if (!reglages.lisible) return 'reglages_du_qcm_illisibles';
  if (texte(ligne?.['Énoncé']) === '') return 'enonce_vide';
  const bonnes = question.attendu?.length ?? 0;
  if (bonnes < 1 || bonnes >= reglages.choix) return 'bonnes_reponses_incompatibles';
  if (leurresDistincts(question).length < reglages.choix - bonnes) return 'leurres_insuffisants';
  return null;
}

// Toutes les bonnes réponses, plus assez de leurres pour faire `choix` choix, dans un ordre mélangé.
export function tirerLesChoix({ question, choix, aleatoire }) {
  const bonnes = question.attendu.length;
  const leurres = leurresDistincts(question);
  if (bonnes < 1 || bonnes >= choix || leurres.length < choix - bonnes) throw creerErreurDeJeu('leurres_insuffisants');
  const retenus = melanger(leurres, aleatoire).slice(0, choix - bonnes).map((t) => Object.freeze({ texte: t, juste: false }));
  const justes = question.attendu.map((t) => Object.freeze({ texte: t, juste: true }));
  return Object.freeze(melanger([...retenus, ...justes], aleatoire));
}

// La réponse est la liste des textes cochés, dans l'ordre affiché ; le nombre de réponses proposées est celui des choix affichés.
export function saisieDuQcm({ coches, nombreDeChoix, temps }) {
  return { reponse: coches.map((c) => c.texte), temps, reponsesProposees: nombreDeChoix };
}

// Une bonne réponse reste « juste » cochée ou non ; un choix coché à tort est « faux » ; les autres sont écartés.
export function etatsApresCorrection({ choix, rangsCoches }) {
  return choix.map((c, rang) => {
    if (c.juste) return 'juste';
    return rangsCoches.includes(rang) ? 'faux' : 'ecarte';
  });
}
