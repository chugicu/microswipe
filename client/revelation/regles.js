// Règles pures des niveaux « révélation » (lot-211.md § 6.2 à § 6.4) : textes, clé `revelation` des Réglages, nuances d'un niveau et disponibilité du bouton et du lien.
// Aucun nom d'onglet ni de colonne de faits ici : ils viennent des Réglages du niveau. Seul le paquet en cours sert, donc une colonne non validée n'est jamais montrée.

import { gelerEnProfondeur } from '../contenu/regles.js';
import { texte } from '../jeu/moteur/lecture.js';
import { sourcesDe } from '../jeu/fin/regles-fin.js';

export const TEXTES_DE_LA_REVELATION = Object.freeze({
  boutonFin: 'Nouvelle nuance',
  titreFeuille: 'Nouvelle nuance',
  lienFiche: 'Revoir la nuance',
});

// Valeur de la colonne `Type` (schéma § 3.2).
export const TYPE_REVELATION = 'révélation';

export const REFERENCES_MAX = 5;

// Onglets de structure (lot-306.md § 6.2) : une nuance ne peut pas pointer vers eux.
const ONGLETS_DE_STRUCTURE = Object.freeze(['Mondes', 'Niveaux', 'Composition', 'Questions', 'Signalements', 'Historique', 'Reglages']);

const estObjetSimple = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const ILLISIBLE = Object.freeze({ motif: 'revelation_illisible' });
const ABSENTE = Object.freeze({ motif: 'revelation_absente' });

// Même forme que lireReferences (lot 201) pour une seule partie : un seul « : », deux côtés non vides, onglet hors structure.
function lireUneReference(brut) {
  if (typeof brut !== 'string') return null;
  const cotes = brut.split(':');
  if (cotes.length !== 2) return null;
  const onglet = cotes[0].trim();
  const identifiant = cotes[1].trim();
  if (onglet === '' || identifiant === '' || ONGLETS_DE_STRUCTURE.includes(onglet)) return null;
  return { onglet, identifiant };
}

// → { faits: [{ onglet, identifiant }], colonne } ou { motif }.
export function lireReglagesDeRevelation(texteReglages) {
  const brut = texte(texteReglages);
  if (brut === '') return ABSENTE;
  let bloc;
  try {
    bloc = JSON.parse(brut);
  } catch {
    return ABSENTE;
  }
  if (!estObjetSimple(bloc) || !Object.prototype.hasOwnProperty.call(bloc, 'revelation')) return ABSENTE;
  const revelation = bloc.revelation;
  if (!estObjetSimple(revelation)) return ILLISIBLE;
  const { faits } = revelation;
  if (!Array.isArray(faits) || faits.length < 1 || faits.length > REFERENCES_MAX) return ILLISIBLE;
  const lues = [];
  const vues = new Set();
  for (const brutDeFait of faits) {
    const reference = lireUneReference(brutDeFait);
    if (reference === null) return ILLISIBLE;
    const cle = `${reference.onglet}:${reference.identifiant}`;
    if (vues.has(cle)) continue;
    vues.add(cle);
    lues.push(reference);
  }
  if (typeof revelation.colonne !== 'string') return ILLISIBLE;
  const colonne = texte(revelation.colonne);
  if (colonne === '') return ILLISIBLE;
  return { faits: lues, colonne };
}

// → objet gelé { nuances: [{ texte, sources }], motif } ; motif nul dès qu'une nuance est servie.
export function nuancesDuNiveau({ index, idNiveau }) {
  const niveau = index?.niveauxParId?.get(texte(idNiveau));
  if (!niveau || texte(niveau.Type) !== TYPE_REVELATION) return gelerEnProfondeur({ nuances: [], motif: 'pas_une_revelation' });
  const reglages = lireReglagesDeRevelation(niveau['Réglages']);
  if (reglages.motif) return gelerEnProfondeur({ nuances: [], motif: reglages.motif });
  const nuances = [];
  for (const { onglet, identifiant } of reglages.faits) {
    const lignes = index.faitsParCle?.get(`${onglet}:${identifiant}`);
    const ligne = lignes ? lignes[0] : undefined;
    if (!ligne || !Object.prototype.hasOwnProperty.call(ligne, reglages.colonne)) continue;
    const t = texte(ligne[reglages.colonne]);
    if (t === '') continue;
    nuances.push({ texte: t, sources: sourcesDe({ question: { faits: [{ onglet, identifiant }] }, index }) });
  }
  return gelerEnProfondeur({ nuances, motif: nuances.length === 0 ? 'nuance_non_servie' : null });
}

function niveauDansLEtat(etat, idNiveau) {
  for (const monde of etat?.mondes ?? []) {
    const n = (monde.niveaux ?? []).find((x) => x.niveau === idNiveau);
    if (n) return n;
  }
  return null;
}

// Le lien de la fiche : une nuance servie, et une partie déjà terminée (ou l'apparence test : l'admin relit sans jouer).
export function lienNuanceDisponible({ source, idNiveau }) {
  if (!source) return false;
  const dansLEtat = niveauDansLEtat(source.etat, idNiveau);
  if (!dansLEtat) return false;
  if (nuancesDuNiveau({ index: source.index, idNiveau }).nuances.length === 0) return false;
  if (source.apparence === 'test') return true;
  return dansLEtat.meilleurScore !== null && dansLEtat.meilleurScore !== undefined;
}

// Le bouton de l'écran de fin : présent à chaque partie terminée d'une révélation qui a une nuance servie.
export function actionDeFin({ etat, contexte, index }) {
  void etat;
  if (nuancesDuNiveau({ index, idNiveau: contexte?.niveau }).nuances.length === 0) return null;
  return { texte: TEXTES_DE_LA_REVELATION.boutonFin, icone: 'loupe' };
}
