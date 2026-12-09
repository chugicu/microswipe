// Données d'essai du lot 208 : chemin fictif de référence (spec § 8.1) et aides pour fabriquer des lignes et des index. Aucun contenu médical.
import { construireChemin } from '../../../client/progression/regles.js';

const niveau = (id, monde, ordre, type = 'normal') => ({ ID: id, Monde: monde, Ordre: String(ordre), Type: type });
const monde = (id, ordre, etoiles, seuil, questions) => ({ ID: id, Ordre: String(ordre), 'Étoiles pour le boss': String(etoiles), 'Seuil du boss': String(seuil), 'Questions du boss': String(questions) });

export const INDEX_FICTIF = Object.freeze({
  mondes: [monde('MON-A', 1, 6, 90, 4), monde('MON-B', 2, 3, 90, 4), monde('MON-C', 3, 0, 90, 2)],
  niveaux: [
    niveau('NIV-A1', 'MON-A', 1), niveau('NIV-A2', 'MON-A', 2), niveau('NIV-A3', 'MON-A', 3), niveau('NIV-A4', 'MON-A', 4), niveau('NIV-AB', 'MON-A', 5, 'boss'),
    niveau('NIV-B1', 'MON-B', 1), niveau('NIV-B2', 'MON-B', 2), niveau('NIV-BB', 'MON-B', 3, 'boss'),
    niveau('NIV-C1', 'MON-C', 1), niveau('NIV-CB', 'MON-C', 2, 'boss'),
  ],
});

// Nombre de questions jouables de chaque niveau (0 = non jouable).
export const QUESTIONS_FICTIVES = Object.freeze({ 'NIV-A1': 3, 'NIV-A2': 3, 'NIV-A3': 0, 'NIV-A4': 3, 'NIV-AB': 6, 'NIV-B1': 3, 'NIV-B2': 3, 'NIV-BB': 6, 'NIV-C1': 3, 'NIV-CB': 2 });

export function preparerFictif(questions = QUESTIONS_FICTIVES) {
  return (id) => {
    const n = questions[id] ?? 0;
    return { jouable: n > 0, questions: Array.from({ length: n }, (_, i) => ({ id: `Q-${id}-${i}` })) };
  };
}

export const cheminFictif = (index = INDEX_FICTIF, questions = QUESTIONS_FICTIVES) => construireChemin(index, preparerFictif(questions));

export function ligne(niveauId, { etoiles = 0, score = 0, reussites = 1, tentatives = reussites } = {}) {
  return { compte: 'local', niveau: niveauId, etoiles, meilleurScore: score, tentatives, reussites, derniereReussite: reussites > 0 ? '2026-12-09T12:00:00.000Z' : '' };
}

export const lignes = (...liste) => new Map(liste.map((l) => [l.niveau, l]));

export function fin(niveauId, { partie = 'pabcdefghi', score = 1, etoiles = 1, reussi = true, modeTest = false, mode = 'campagne', type = 'normal' } = {}) {
  return { partie, mode, niveau: niveauId, type, questionsDeLaPartie: 3, score, etoiles, reussi, modeTest, resultats: [] };
}

export const noeud = (etat, id) => [...etat.mondes.flatMap((m) => [...m.niveaux, ...(m.boss ? [m.boss] : [])])].find((n) => n.niveau === id);
