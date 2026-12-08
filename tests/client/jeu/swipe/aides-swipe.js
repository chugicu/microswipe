// Aides des tests du lot 204 : seuils du § 6.1, réglages de swipe fictifs, paquet de test du lot 201 complété. Aucun contenu médical.
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { paquetDeTest } from '../moteur/paquet-de-test.js';

// Les seuils du § 6.1 (jetons), tels que la vue les lit.
export const SEUILS = Object.freeze({
  horizontal: 0.3, vertical: 0.25, vitesse: 0.6, allumageDebut: 0.4, allumageOpacite: 0.6, allumageEchelle: 1.06,
});

export const direction = (sens, reponse, libelle = reponse) => ({ sens, reponse, libelle });

// Un texte de Réglages avec un bloc `swipe` (et les correspondances de REGLAGES_A du paquet de test).
export function reglagesSwipe(swipe, correspondances = {
  'Faits_fictifs:Colonne A': { 'Valeur A1': 'Réponse 1', 'Valeur A2': 'Réponse 1', 'Valeur A3': 'Réponse 2' },
  'Faits_fictifs:Colonne B': { 'Valeur B1': 'oui', 'Valeur B2': 'non' },
}) {
  return JSON.stringify({ v: 1, correspondances, swipe });
}

export const SWIPE_12 = { directions: [direction('gauche', 'Réponse 1'), direction('droite', 'Réponse 2')] };

// Paquet de test du lot 201, avec des réglages de swipe sur certains niveaux et un second onglet de faits.
export function paquetDuSwipe(reglagesParNiveau = {}) {
  const paquet = paquetDeTest();
  for (const niveau of paquet.niveaux) {
    if (Object.prototype.hasOwnProperty.call(reglagesParNiveau, niveau.ID)) niveau['Réglages'] = reglagesParNiveau[niveau.ID];
  }
  paquet.faits.Autres_faits_fictifs = [{ ID: 'AF-01', 'Colonne C': 'Valeur C1', 'Colonne D': '' }];
  return paquet;
}

export const indexDe = (paquet) => indexerPaquet(paquet);
