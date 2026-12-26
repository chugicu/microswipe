// Règles pures de l'écran de jeu (lot-204.md § 6.5 et § 6.6) : textes, préparation du niveau pour le jeu, sortie, enchaînement, progression et déroulé d'une partie.
// Aucun accès à la page ; le moteur (lot 201) n'est pas modifié.

import { emetteurDuJeu } from '../moteur/evenements.js';
import { texte } from '../moteur/lecture.js';
import { preparerNiveau } from '../moteur/niveau.js';
import { estTerminee, questionCourante } from '../moteur/partie.js';
import { verifierSansErreur } from './mecaniques.js';

export const TEXTES_DU_JEU = Object.freeze({
  libelleEcran: 'Partie : {titre}',
  libelleEcranSansTitre: 'Partie en cours',
  quitter: 'Quitter la partie',
  progression: '{r} / {t}',
  progressionLibelle: 'Question {r} sur {t}',
  juste: 'Juste',
  faux: 'Faux',
  bonneReponse: 'La bonne réponse : {libelle}',
  bonneReponseMarque: 'bonne réponse',
  taReponseMarque: 'ta réponse',
  dialogueTitre: 'Quitter la partie ?',
  dialogueTexte: 'Cette partie ne sera pas comptée.',
  dialogueQuitter: 'Quitter',
  dialogueRester: 'Continuer à jouer',
  niveauPasPret: "Ce niveau n'est pas encore prêt.",
  finProvisoire: 'Niveau terminé · {p} %',
});

export function formater(modele, valeurs = {}) {
  return modele.replace(/\{(\w+)\}/g, (tout, nom) => (Object.prototype.hasOwnProperty.call(valeurs, nom) ? String(valeurs[nom]) : tout));
}

export function libelleDeLEcran(titre) {
  const t = texte(titre);
  return t === '' ? TEXTES_DU_JEU.libelleEcranSansTitre : formater(TEXTES_DU_JEU.libelleEcran, { titre: t });
}

// Ce qui se joue vraiment d'un niveau : le moteur prépare, puis chaque mécanique écarte ce qu'elle ne sait pas poser.
export function preparerNiveauPourLeJeu(index, idNiveau, registre) {
  const np = preparerNiveau(index, idNiveau);
  const niveau = index.niveauxParId.get(texte(idNiveau));
  const mecaniquesSansEcran = [];
  const ecarteesParLeJeu = [];
  const questions = [];
  let gardees = 0;
  for (const question of np.questions) {
    if (!registre.has(question.mecanique)) {
      if (!mecaniquesSansEcran.includes(question.mecanique)) mecaniquesSansEcran.push(question.mecanique);
      questions.push(question);
      continue;
    }
    const ligne = index.questionsParId.get(question.id);
    const motif = verifierSansErreur(registre.get(question.mecanique), { question, ligne, niveau, index });
    if (motif !== null) {
      ecarteesParLeJeu.push({ question: question.id, motif });
      continue;
    }
    questions.push(question);
    gardees += 1;
  }
  return {
    niveauPrepare: { ...np, questions, jouable: np.jouable === true && gardees > 0 },
    ecarteesParLeJeu,
    mecaniquesSansEcran,
  };
}

// rang : de 1 à total ; la barre montre la part des questions déjà répondues.
export function progressionDeLaPartie({ rang, total }) {
  const valeurs = { r: rang, t: total };
  return {
    texte: formater(TEXTES_DU_JEU.progression, valeurs),
    libelle: formater(TEXTES_DU_JEU.progressionLibelle, valeurs),
    part: total > 0 ? (rang - 1) / total : 0,
  };
}

// Avant la première réponse, on quitte tout de suite ; ensuite, on confirme (décision 4).
export function doitConfirmerLaSortie(etat) {
  return etat.reponses.length >= 1 && !estTerminee(etat);
}

export function suiteApresCorrection({ juste, derniere }) {
  if (derniere) return juste ? 'finir' : 'attendre';
  return 'enchainer';
}

// Enchaînement entre deux questions (lot-205.md § 6.6) : « pile » seulement entre deux mécaniques à pile ; sinon « fondu ». Sans question suivante, celui de l'actuelle.
export const ENCHAINEMENTS = Object.freeze(['pile', 'fondu']);

export function transitionEntre(actuel, suivant) {
  if (suivant === null || suivant === undefined) return actuel;
  return actuel === 'pile' && suivant === 'pile' ? 'pile' : 'fondu';
}

// Le fondu laisse le temps de lire la correction sur les choix avant la suite.
export function attendLaLecture(enchainement) {
  return enchainement === 'fondu';
}

// Options de correction de l'écran : immédiate, ou aucune pour le pré-test et le post-test (lot 313). Le lot 404 ajoute « a-la-fin ».
export const CORRECTIONS = Object.freeze(['immediate', 'aucune']);

// Ce que l'écran fait avancer, sans savoir s'il joue une partie ou un re-test (lot 207).
export function creerDerouleDeLaPartie(etat, appliquer, emetteur = emetteurDuJeu) {
  let courant = etat;
  const total = () => courant.questions.length;
  return {
    questionCourante: () => questionCourante(courant),
    // Lot 207 : la question qui suit la courante, sans la jouer (l'écran la lit ici, pour jouer aussi bien une partie qu'un re-test).
    questionApres: () => courant.questions[courant.reponses.length + 1] ?? null,
    rang: () => Math.min(courant.reponses.length + 1, total()),
    total,
    appliquer(saisie) {
      const resultat = appliquer(courant, saisie, emetteur);
      courant = resultat.etat;
      return { correction: resultat.correction, fin: resultat.fin ?? null, etat: courant };
    },
    etat: () => courant,
    aRepondu: () => doitConfirmerLaSortie(courant),
  };
}
