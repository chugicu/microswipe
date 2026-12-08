// Règles pures du QCU (lot-205.md § 6.2 et § 6.3) : lecture de la clé `qcu` des Réglages, vérification d'une question, tirage des choix, saisie et états de correction.
// Aucun accès à la page ; le hasard arrive par `aleatoire`.

import { REPONSES_PROPOSEES_MIN } from '../moteur/constantes.js';
import { creerErreurDeJeu, lireEntier, texte } from '../moteur/lecture.js';

export const CHOIX_QCU_MIN = REPONSES_PROPOSEES_MIN;
export const CHOIX_QCU_MAX = 5;

// Aspect des choix (clé `aspect` du bloc `qcu`) : « ardoises » (bande d'encre, défaut), « cartes » (cartes d'encre avec un dessin neutre) ou « petri » (boîtes de Petri).
export const ASPECTS_DU_QCU = Object.freeze(['ardoises', 'cartes', 'petri']);

// Colonnes qu'une question QCU montre (lot 316 : à inscrire dans `Champs validés`).
export const COLONNES_MONTREES_DU_QCU = Object.freeze(['Questions:Énoncé', 'Questions:Réponse propre', 'Questions:Leurres']);

export const TEXTES_DU_QCU = Object.freeze({
  groupeChoix: 'Réponses proposées',
});

const ILLISIBLE = Object.freeze({ lisible: false });
const estObjetSimple = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);

export function lireReglagesDuQcu(texteReglages) {
  const brut = texte(texteReglages);
  if (brut === '') return ILLISIBLE;
  let valeur;
  try {
    valeur = JSON.parse(brut);
  } catch {
    return ILLISIBLE;
  }
  if (!estObjetSimple(valeur) || valeur.v !== 1 || !estObjetSimple(valeur.qcu)) return ILLISIBLE;
  const { choix: brutChoix, aspect: brutAspect } = valeur.qcu;
  let aspect = 'ardoises';
  if (brutAspect !== undefined) {
    if (typeof brutAspect !== 'string' || !ASPECTS_DU_QCU.includes(texte(brutAspect))) return ILLISIBLE;
    aspect = texte(brutAspect);
  }
  if (typeof brutChoix !== 'number' && typeof brutChoix !== 'string') return ILLISIBLE;
  const choix = lireEntier(texte(brutChoix));
  if (choix === null || choix < CHOIX_QCU_MIN || choix > CHOIX_QCU_MAX) return ILLISIBLE;
  return Object.freeze({ lisible: true, choix, aspect });
}

// Les leurres de la question, sans vide ni doublon (le premier est gardé), dans l'ordre.
export function leurresDistincts(question) {
  const vus = new Set();
  const liste = [];
  for (const leurre of question.leurres ?? []) {
    const t = texte(leurre);
    if (t === '' || vus.has(t)) continue;
    vus.add(t);
    liste.push(t);
  }
  return Object.freeze(liste);
}

// Motif d'écart, ou null si la question est jouable.
export function verifierQuestionDuQcu({ question, ligne, niveau }) {
  const reglages = lireReglagesDuQcu(niveau?.['Réglages']);
  if (!reglages.lisible) return 'reglages_du_qcu_illisibles';
  if (texte(ligne?.['Énoncé']) === '') return 'enonce_vide';
  if (leurresDistincts(question).length < reglages.choix - 1) return 'leurres_insuffisants';
  return null;
}

// Fisher-Yates ; `aleatoire` rend un nombre de [0, 1), borné ici à l'indice permis.
export function melanger(liste, aleatoire) {
  const copie = [...liste];
  for (let i = copie.length - 1; i >= 1; i -= 1) {
    const j = Math.min(i, Math.floor(aleatoire() * (i + 1)));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

export function tirerLesChoix({ question, choix, aleatoire }) {
  const leurres = leurresDistincts(question);
  if (leurres.length < choix - 1) {
    throw creerErreurDeJeu('leurres_insuffisants');
  }
  const retenus = melanger(leurres, aleatoire).slice(0, choix - 1).map((t) => Object.freeze({ texte: t, juste: false }));
  const tous = [...retenus, Object.freeze({ texte: question.attendu[0], juste: true })];
  return Object.freeze(melanger(tous, aleatoire));
}

// Le nombre de réponses proposées est celui des choix affichés (décision 8).
export function saisieDuQcu({ choisi, nombreDeChoix, temps }) {
  return { reponse: choisi.texte, temps, reponsesProposees: nombreDeChoix };
}

export function etatsApresCorrection({ choix, rangChoisi }) {
  return choix.map((c, rang) => {
    if (c.juste) return 'juste';
    return rang === rangChoisi ? 'faux' : 'ecarte';
  });
}
