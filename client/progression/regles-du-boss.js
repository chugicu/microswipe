// Règles du boss d'un monde, lues dans la ligne de `Mondes` (lot 203 § 6.3, identique au lot 208 § 6.3 : le lot 208 l'importe d'ici).
import { lireEntier } from '../jeu/moteur/lecture.js';

// → { etoilesRequises, seuil, questions }, ou null si une des trois cellules est vide ou hors règle.
export function lireReglesDuBoss(monde) {
  if (monde === null || typeof monde !== 'object') return null;
  const etoilesRequises = lireEntier(monde['Étoiles pour le boss']);
  const seuil = lireEntier(monde['Seuil du boss']);
  const questions = lireEntier(monde['Questions du boss']);
  if (etoilesRequises === null || etoilesRequises < 0) return null;
  if (seuil === null || seuil < 1 || seuil > 100) return null;
  if (questions === null || questions < 1) return null;
  return { etoilesRequises, seuil, questions };
}
