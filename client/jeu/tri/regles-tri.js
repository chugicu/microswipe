// Règles pures du Tri (lot-206.md § 6.2 et § 6.3) : clé `tri` des Réglages, cases déduites des données, étiquettes, vérification, saisie et libellé de correction.
// Aucun accès à la page ; le hasard arrive par `aleatoire`. Aucune fonction ne modifie un objet reçu.

import { REPONSES_PROPOSEES_MIN } from '../moteur/constantes.js';
import { lireListe, lireReglagesDuNiveau, texte } from '../moteur/lecture.js';
import { formater } from '../ecran/regles-ecran.js';

export const ASPECTS_DU_TRI = Object.freeze(['lames', 'petri', 'tubes']);
export const CASES_TRI_MIN = REPONSES_PROPOSEES_MIN;
export const CASES_TRI_MAX = 6;
export const ETIQUETTES_TRI_MIN = 2;
export const ETIQUETTES_TRI_MAX = 8;
export const MOTIFS_DU_TRI = Object.freeze([
  'reglages_du_tri_illisibles',
  'etiquettes_insuffisantes',
  'trop_d_etiquettes',
  'etiquette_illisible',
  'etiquettes_en_double',
  'cases_insuffisantes',
  'trop_de_cases',
  'reponse_hors_cases',
]);

export const TEXTES_DU_TRI = Object.freeze({
  groupeEtiquettes: 'Étiquettes à ranger',
  groupeCases: 'Cases',
  valider: 'Valider',
  partiel: '{n} sur {t} bien placées',
  partielUn: '{n} sur {t} bien placée',
  bonneCase: '→ {case}',
  bonneCaseLue: 'bonne case : {case}',
  etiquetteDans: '{etiquette}, dans {case}',
  etiquetteAPlacer: '{etiquette}, à ranger',
});

const ILLISIBLE = Object.freeze({ lisible: false });
const estObjetSimple = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);

// `Onglet:Colonne` (un seul « : », deux côtés non vides) ; null sinon.
function lireEntree(brut) {
  if (typeof brut !== 'string') return null;
  const morceaux = texte(brut).split(':');
  if (morceaux.length !== 2) return null;
  const [onglet, colonne] = morceaux.map(texte);
  return onglet === '' || colonne === '' ? null : Object.freeze({ onglet, colonne });
}

export function lireReglagesDuTri(texteReglages) {
  const brut = texte(texteReglages);
  if (brut === '') return ILLISIBLE;
  let valeur;
  try {
    valeur = JSON.parse(brut);
  } catch {
    return ILLISIBLE;
  }
  if (!estObjetSimple(valeur) || valeur.v !== 1 || !estObjetSimple(valeur.tri)) return ILLISIBLE;
  const { etiquette: brutEtiquette, aspect: brutAspect } = valeur.tri;
  if (!Array.isArray(brutEtiquette) || brutEtiquette.length === 0) return ILLISIBLE;
  const etiquette = [];
  for (const entree of brutEtiquette) {
    const lue = lireEntree(entree);
    if (lue === null || etiquette.some((e) => e.onglet === lue.onglet)) return ILLISIBLE;
    etiquette.push(lue);
  }
  let aspect = ASPECTS_DU_TRI[0];
  if (brutAspect !== undefined) {
    if (typeof brutAspect !== 'string' || !ASPECTS_DU_TRI.includes(texte(brutAspect))) return ILLISIBLE;
    aspect = texte(brutAspect);
  }
  return Object.freeze({ lisible: true, etiquette: Object.freeze(etiquette), aspect });
}

const comparer = (a, b) => a.localeCompare(b, 'fr', { numeric: true, sensitivity: 'base' });

function sansDoublon(liste) {
  const vus = new Set();
  const resultat = [];
  for (const t of liste) {
    if (t === '' || vus.has(t)) continue;
    vus.add(t);
    resultat.push(t);
  }
  return resultat;
}

export function casesDuTri({ question, ligne, niveau }) {
  const propres = sansDoublon(lireListe(ligne?.['Réponse propre']).map(texte));
  const leurres = sansDoublon((question.leurres ?? []).map(texte));
  if (propres.length > 0) {
    const toutes = sansDoublon([...propres, ...leurres]);
    // Tri stable : à égalité, l'ordre d'arrivée.
    const rangees = toutes.map((t, i) => ({ t, i })).sort((a, b) => comparer(a.t, b.t) || a.i - b.i).map((e) => e.t);
    return Object.freeze(rangees);
  }
  const r = lireReglagesDuNiveau(niveau?.['Réglages']);
  const cases = [];
  for (const fait of question.faits) {
    const table = r.lisible ? r.correspondances[`${fait.onglet}:${fait.champ}`] : undefined;
    if (!estObjetSimple(table)) continue;
    for (const valeur of Object.values(table)) {
      const t = texte(valeur);
      if (t !== '' && !cases.includes(t)) cases.push(t);
    }
  }
  for (const t of leurres) if (!cases.includes(t)) cases.push(t);
  return Object.freeze(cases);
}

export function etiquettesDuTri({ question, reglagesTri, index }) {
  const textes = [];
  for (const fait of question.faits) {
    const entree = reglagesTri.etiquette.find((e) => e.onglet === fait.onglet);
    const ligneDuFait = entree ? index.faitsParCle.get(`${fait.onglet}:${fait.identifiant}`)?.[0] : undefined;
    if (!ligneDuFait || !Object.hasOwn(ligneDuFait, entree.colonne)) return { motif: 'etiquette_illisible' };
    const t = texte(ligneDuFait[entree.colonne]);
    if (t === '') return { motif: 'etiquette_illisible' };
    textes.push(t);
  }
  return { textes: Object.freeze(textes) };
}

export function verifierQuestionDuTri({ question, ligne, niveau, index }) {
  const reglagesTri = lireReglagesDuTri(niveau?.['Réglages']);
  if (!reglagesTri.lisible) return 'reglages_du_tri_illisibles';
  if (question.faits.length < ETIQUETTES_TRI_MIN) return 'etiquettes_insuffisantes';
  if (question.faits.length > ETIQUETTES_TRI_MAX) return 'trop_d_etiquettes';
  const etiquettes = etiquettesDuTri({ question, reglagesTri, index });
  if (etiquettes.motif) return etiquettes.motif;
  if (new Set(etiquettes.textes).size !== etiquettes.textes.length) return 'etiquettes_en_double';
  const cases = casesDuTri({ question, ligne, niveau });
  if (cases.length < CASES_TRI_MIN) return 'cases_insuffisantes';
  if (cases.length > CASES_TRI_MAX) return 'trop_de_cases';
  if (question.attendu.some((a) => !cases.includes(a))) return 'reponse_hors_cases';
  return null;
}

export function colonnesMontreesDuTri({ question, ligne, niveau }) {
  const reglagesTri = lireReglagesDuTri(niveau?.['Réglages']);
  const colonnes = [];
  if (texte(ligne?.['Énoncé']) !== '') colonnes.push('Questions:Énoncé');
  if (reglagesTri.lisible) {
    for (const entree of reglagesTri.etiquette) {
      if (question.faits.some((f) => f.onglet === entree.onglet)) colonnes.push(`${entree.onglet}:${entree.colonne}`);
    }
  }
  if (texte(ligne?.['Réponse propre']) !== '') colonnes.push('Questions:Réponse propre');
  if (texte(ligne?.Leurres) !== '' || (question.leurres ?? []).length > 0) colonnes.push('Questions:Leurres');
  return Object.freeze(colonnes);
}

// Décision 9 : le nombre de réponses proposées est le nombre de cases affichées. `reponse` : le texte de la case de chaque étiquette, dans l'ordre des faits.
export function saisieDuTri({ placement, cases, temps }) {
  return { reponse: placement.cases.map((rang) => cases[rang]), temps, reponsesProposees: cases.length };
}

export function etatsApresCorrection({ correction }) {
  return correction.detail.map((juste) => (juste ? 'juste' : 'faux'));
}

export function libelleDeLaCorrection({ correction }) {
  const t = correction.detail.length;
  const n = correction.detail.filter(Boolean).length;
  if (n === t) return null;
  return formater(n <= 1 ? TEXTES_DU_TRI.partielUn : TEXTES_DU_TRI.partiel, { n, t });
}
