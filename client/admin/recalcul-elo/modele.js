// Textes et règles pures de l'écran « Recalcul de l'ELO » (lot-403.md § 6.9). Textes confirmés par l'auteur les 16 novembre et 31 décembre 2026.
import { TEXTES_DU_MODE_TEST } from '../../mode-test/regles.js';
import { jourEnToutesLettres } from '../../sauvegardes/regles.js';

export const DELAI_DES_ACTIONS_DE_RECALCUL_MS = 330000;
export const RAPPELS_MAX_DU_RECALCUL = 500;

const ESPACE_INSECABLE = '\u00a0';
const DECALAGE_DE_LA_GUADELOUPE_MS = 4 * 3600 * 1000;

export const TEXTES_DU_RECALCUL = Object.freeze({
  titre: 'Recalcul de l\'ELO',
  explication: 'Recalcule l\'ELO de tous les internes et de toutes les questions depuis le journal, avec les réglages actuels.',
  boutonLancer: 'Lancer le recalcul',
  confirmation: 'L\'ELO de tous les internes peut changer. Lancer le recalcul ?',
  confirmer: 'Lancer',
  enCours: 'Un recalcul est en cours.',
  boutonReprendre: 'Reprendre',
  occupe: 'Un autre recalcul est déjà en cours.',
  journal: 'Un fichier du journal est introuvable ou incomplet. Le recalcul est arrêté.',
  suivi: 'Une donnée des internes est illisible. Rien n\'a été modifié.',
  interrompu: 'Le recalcul s\'est interrompu. Tu peux le reprendre.',
  jamais: 'Aucun recalcul n\'a encore été fait.',
  ouverture: 'Lecture de l\'état du recalcul…',
  ouvertureEnEchec: 'L\'état du recalcul n\'a pas pu être lu.',
  boutonReessayer: 'Réessayer',
  demarrage: 'Recalcul en cours. Garde cet écran ouvert.',
  fermer: TEXTES_DU_MODE_TEST.fermer,
});

const T = TEXTES_DU_RECALCUL;

export const TEXTES_DES_RAISONS = Object.freeze({
  premier_calcul: 'premier calcul',
  reglages_invalides: 'des réponses ont été reçues sans réglages valides',
  reglages_modifies: 'les réglages ont changé',
  etat_illisible: 'une donnée était illisible',
  ecriture_interrompue: 'une écriture a été interrompue',
  restauration: 'un fichier a été restauré',
});

const nombre = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ESPACE_INSECABLE);

export function texteDeLaNote(aRecalculer) {
  if (!aRecalculer) return '';
  const { raison } = aRecalculer;
  return `ELO à recalculer : ${Object.hasOwn(TEXTES_DES_RAISONS, raison) ? TEXTES_DES_RAISONS[raison] : raison}.`;
}

export function texteDesDefauts(reglages) {
  if (reglages.valide) return '';
  return `Réglages ELO incomplets : ${reglages.defauts.map((d) => d.cle).join(', ')}. Le recalcul est impossible.`;
}

export function texteDAvancement({ lignesLues, annee }) {
  return `Recalcul en cours : ${nombre(lignesLues)} réponses lues (année ${annee}). Garde cet écran ouvert.`;
}

export function texteDeFin({ reponses, internes, questions }) {
  return `Recalcul terminé : ${nombre(reponses)} réponses, ${nombre(internes)} internes, ${nombre(questions)} questions étalonnées.`;
}

// Jour de la Guadeloupe (UTC − 4 h toute l'année), sans passer par l'heure du téléphone.
export function texteDuDernierRecalcul(dernier) {
  if (!dernier) return T.jamais;
  const jour = new Date(Date.parse(dernier.termineLe) - DECALAGE_DE_LA_GUADELOUPE_MS).toISOString().slice(0, 10);
  return `Dernier recalcul : ${jourEnToutesLettres(jour)}, ${nombre(dernier.reponses)} réponses, ${nombre(dernier.internes)} internes, ${nombre(dernier.questions)} questions.`;
}

const TEXTES_DES_ERREURS = Object.freeze({
  recalcul_deja_en_cours: T.occupe,
  droit_refuse: TEXTES_DU_MODE_TEST.droitRefuse,
  journal_introuvable: T.journal,
  journal_incomplet: T.journal,
  suivi_illisible: T.suivi,
});

// `defauts` : rendus par le serveur avec `reglages_invalides`.
export function texteDErreurDeRecalcul(code, defauts = []) {
  if (code === 'reglages_invalides') return texteDesDefauts({ valide: false, defauts });
  return Object.hasOwn(TEXTES_DES_ERREURS, code) ? TEXTES_DES_ERREURS[code] : T.interrompu;
}

export function peutLancer({ etat, reglages }) {
  return etat === 'aucun' && reglages.valide === true;
}
