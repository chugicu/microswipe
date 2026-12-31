// Réglages, questions et générateur de réponses fictifs des tests ELO (lot-401.md § 8.1). Ces valeurs n'existent que dans les tests.
import { createRequire } from 'node:module';

// Le moteur se charge seul, sans aucun autre fichier du serveur.
export const E = createRequire(import.meta.url)('../../serveur/logique/elo.js');

export const REGLAGES_ELO_DE_TEST = {
  'elo.interne.depart': '1000',
  'elo.interne.k': '0:40;5:20;10:10',
  'elo.interne.provisoire': '5',
  'elo.question.k': '0:8;3:4',
  'elo.question.poids_entrainement': '0.5',
  'elo.paliers': 'facile:800;moyen:1000;difficile:1200;avancé:1400',
  'elo.planchers': 'difficile:1100;avancé:1300',
};

const ligne = (numero, palier, plancher = '', simplifiee = 'non') => ({
  ID: `Q-${String(numero).padStart(6, '0')}`, Palier: palier, Plancher: plancher, 'Simplifiée': simplifiee,
});

export const QUESTIONS_ELO_DE_TEST = [
  ...[1, 2, 3, 4, 5, 6].map((n) => ligne(n, 'moyen')),
  ligne(7, 'difficile', 'difficile'),
  ligne(8, 'facile', 'avancé'),
  ligne(9, 'moyen', '', 'oui'),
  ligne(10, ''),
  ligne(11, 'inconnu'),
  ligne(12, 'moyen', 'inconnu'),
];

export const reponse = (champs = {}) => ({
  idCompte: 'compte-A', question: 'Q-000001', mode: 'classé', reTest: false, resultat: 1, reponsesProposees: 2, ...champs,
});

// La suite S : compte-A, en classé, Q-000001 à Q-000006.
export const SUITE_S = [1, 1, 0, 1, 1, 1].map((resultat, i) => reponse({ question: `Q-00000${i + 1}`, resultat }));

// Nombres entiers « au hasard », toujours les mêmes pour une même graine.
export function generateur(graine = 1) {
  let x = graine;
  return (max) => {
    x = (x * 48271) % 2147483647;
    return x % max;
  };
}

export function reponsesFictives(nombre, { comptes, questions, graine = 7 }) {
  const tirer = generateur(graine);
  const modes = Object.keys(E.EFFETS_ELO_PAR_MODE);
  return Array.from({ length: nombre }, () => reponse({
    idCompte: comptes[tirer(comptes.length)],
    question: questions[tirer(questions.length)],
    mode: modes[tirer(modes.length)],
    reTest: tirer(8) === 0,
    resultat: [0, 1, 1, 0.5, 0.875][tirer(5)],
    reponsesProposees: 2 + tirer(4),
  }));
}
