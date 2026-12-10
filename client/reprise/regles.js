// Règles pures de la reprise exacte (lot 209 § 6.1 à § 6.3) : textes, enregistrement, sort de chaque événement, décision à la réouverture.
import { estTerminee } from '../jeu/moteur/partie.js';
import { texte } from '../jeu/moteur/lecture.js';
import { formater } from '../jeu/ecran/regles-ecran.js';

export const TEXTES_DE_LA_REPRISE = Object.freeze({
  intercalaireTitre: 'Ta partie reprend',
  intercalaireTexte: '{titre} · question {r} sur {t}',
  intercalaireTexteSansTitre: 'Question {r} sur {t}',
  intercalaireBouton: 'Continuer',
});

// Valeurs de `etat.v` que ce code sait rouvrir : un lot qui change la forme de l'état les met à jour ici.
export const VERSIONS_D_ETAT_REPRENABLES = Object.freeze([1]);
// Le sprint n'y entrera jamais (décision 16).
export const MODES_REPRENABLES = Object.freeze(['campagne']);

// `enregistreLe` ne sert qu'à la lecture par l'auteur : aucune règle ne le lit.
export function creerEnregistrement({ compte, etat, versionContenu, enregistreLe }) {
  return { compte, partie: etat.partie, niveau: etat.niveau, versionContenu, enregistreLe, etat: JSON.parse(JSON.stringify(etat)) };
}

export function sortDeLEvenement({ nom, detail, partieGardee }) {
  if (!detail || detail.modeTest === true) return 'ignorer';
  if (nom === 'reponse-appliquee') {
    const etat = detail.etat;
    if (!etat) return 'ignorer';
    if (!estTerminee(etat)) return MODES_REPRENABLES.includes(etat.mode) ? 'garder' : 'ignorer';
    return partieGardee !== null && etat.partie === partieGardee ? 'effacer' : 'ignorer';
  }
  if (nom === 'partie-fermee') return partieGardee !== null && detail.partie === partieGardee ? 'effacer' : 'ignorer';
  if (nom === 'partie-ouverte') return partieGardee !== null && detail.partie !== partieGardee ? 'effacer' : 'ignorer';
  return 'ignorer';
}

const estTableau = Array.isArray;

function effacer(motif) {
  return { action: 'effacer', motif };
}

export function decisionALOuverture({ enregistrement, compte, index, registre }) {
  if (!enregistrement) return { action: 'rien' };
  if (enregistrement.compte !== compte) return { action: 'rien' };
  const etat = enregistrement.etat;
  if (
    etat === null || typeof etat !== 'object' || estTableau(etat)
    || !VERSIONS_D_ETAT_REPRENABLES.includes(etat.v)
    || !estTableau(etat.questions) || !estTableau(etat.reponses)
    || etat.reponses.length >= etat.questions.length + 1
  ) return effacer('etat_illisible');
  if (etat.modeTest === true) return effacer('mode_test');
  if (!MODES_REPRENABLES.includes(etat.mode)) return effacer('mode_non_repris');
  if (estTerminee(etat)) return effacer('partie_terminee');
  if (enregistrement.versionContenu !== index.versionContenu) return effacer('contenu_change');
  const ligne = index.niveauxParId.get(etat.niveau);
  if (!ligne) return effacer('niveau_absent');
  for (const question of etat.questions.slice(etat.reponses.length)) {
    if (!question || !registre.has(question.mecanique)) return effacer('mecanique_sans_ecran');
  }
  const titre = texte(ligne.Titre);
  const valeurs = { titre, r: etat.reponses.length + 1, t: etat.questions.length };
  return {
    action: 'reprendre',
    etat: JSON.parse(JSON.stringify(etat)),
    contexte: { niveau: etat.niveau, monde: texte(ligne.Monde), type: etat.type, titre },
    intercalaire: {
      titre: TEXTES_DE_LA_REPRISE.intercalaireTitre,
      texte: formater(titre === '' ? TEXTES_DE_LA_REPRISE.intercalaireTexteSansTitre : TEXTES_DE_LA_REPRISE.intercalaireTexte, valeurs),
      bouton: TEXTES_DE_LA_REPRISE.intercalaireBouton,
    },
  };
}
