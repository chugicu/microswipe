// Tests 9 à 17 du lot 201 : réponse attendue et correction (données fictives).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexerPaquet, lireReglagesDuNiveau } from '../../../../client/jeu/moteur/lecture.js';
import { corriger, preparerQuestion } from '../../../../client/jeu/moteur/reponses.js';
import { ATTENDU_DES_QUESTIONS, REGLAGES_A, avecCode, paquetDeTest } from './paquet-de-test.js';

const index = indexerPaquet(paquetDeTest());
const reglagesA = lireReglagesDuNiveau(REGLAGES_A);
const preparer = (id) => preparerQuestion(index.questionsParId.get(id), reglagesA, index);
const preparee = (id) => preparer(id).question;

test('9. preparerQuestion sur chaque question du paquet de test', () => {
  for (const [id, attendu] of Object.entries(ATTENDU_DES_QUESTIONS)) {
    const resultat = preparer(id);
    if (typeof attendu === 'string') {
      assert.deepEqual(resultat, { jouable: false, motif: attendu }, id);
    } else {
      assert.equal(resultat.jouable, true, id);
      assert.deepEqual(resultat.question.attendu, attendu, id);
      assert.equal(resultat.question.id, id);
    }
  }
  assert.deepEqual(preparer('Q-000001').question, {
    id: 'Q-000001',
    mecanique: 'swipe',
    forme: 'unique',
    faits: [{ onglet: 'Faits_fictifs', identifiant: 'FF-01', champ: 'Colonne A' }],
    attendu: ['Réponse 1'],
    leurres: [],
  });
  assert.deepEqual(preparee('Q-000006').leurres, ['Leurre 1', 'Leurre 2', 'Leurre 3']);
  assert.equal(preparee('Q-000007').forme, 'multiple');
  assert.deepEqual(preparee('Q-000008').faits.map((f) => f.champ), ['Colonne A', 'Colonne B']);
  // Ni énoncé, ni libellé, ni indication de simplification.
  assert.deepEqual(Object.keys(preparee('Q-000005')).sort(), ['attendu', 'faits', 'forme', 'id', 'leurres', 'mecanique']);

  // Fait présent deux fois → fait_en_double.
  const double = paquetDeTest();
  double.faits.Faits_fictifs.push({ ID: 'FF-01', 'Colonne A': 'Valeur A1' });
  const indexDouble = indexerPaquet(double);
  assert.deepEqual(preparerQuestion(indexDouble.questionsParId.get('Q-000001'), reglagesA, indexDouble), { jouable: false, motif: 'fait_en_double' });
});

test('10. le premier contrôle qui échoue donne le motif', () => {
  const question = { ...index.questionsParId.get('Q-000010'), 'Mécanique': 'inconnue' };
  assert.deepEqual(preparerQuestion(question, reglagesA, index), { jouable: false, motif: 'mecanique_inconnue' });
});

test('11. réponse propre « unique » contenant un point-virgule : prise en entier', () => {
  const question = { ...index.questionsParId.get('Q-000001'), 'Réponse propre': 'Réponse 1 ; Réponse 2' };
  assert.deepEqual(preparerQuestion(question, reglagesA, index).question.attendu, ['Réponse 1 ; Réponse 2']);
});

test('12. corriger, forme unique', () => {
  const q = preparee('Q-000001');
  assert.deepEqual(corriger(q, 'Réponse 1'), { resultat: 1, reponseDonnee: 'Réponse 1', detail: [true] });
  assert.deepEqual(corriger(q, 'Réponse 2'), { resultat: 0, reponseDonnee: 'Réponse 2', detail: [false] });
  assert.equal(corriger(q, '  Réponse 1 ').resultat, 1);
  assert.equal(corriger(q, 'réponse 1').resultat, 0);
});

test('13. corriger, forme multiple', () => {
  const q = preparee('Q-000007');
  assert.equal(corriger(q, ['Réponse 1', 'Réponse 1', 'Réponse 2']).resultat, 1);
  const deuxBons = corriger(q, ['Réponse 1', 'Réponse 2', 'Réponse 2']);
  assert.equal(deuxBons.resultat, 2 / 3);
  assert.deepEqual(deuxBons.detail, [true, false, true]);
  const unVide = corriger(q, ['Réponse 1', '', 'Réponse 2']);
  assert.equal(unVide.resultat, 2 / 3);
  assert.equal(unVide.reponseDonnee, JSON.stringify(['Réponse 1', '', 'Réponse 2']));
  assert.equal(corriger(q, [' Réponse 1 ', 'Réponse 1', 'Réponse 2']).reponseDonnee, JSON.stringify(['Réponse 1', 'Réponse 1', 'Réponse 2']));
});

test('14. corriger : 7 faits sur 8 bien placés → 0,875', () => {
  const q = {
    id: 'Q-999999',
    mecanique: 'tri',
    forme: 'multiple',
    faits: Array.from({ length: 8 }, (_, i) => ({ onglet: 'Faits_fictifs', identifiant: `FF-${i}`, champ: 'Colonne A' })),
    attendu: Array.from({ length: 8 }, (_, i) => `Réponse ${i}`),
    leurres: [],
  };
  const reponse = [...q.attendu];
  reponse[3] = 'Réponse 9';
  assert.equal(corriger(q, reponse).resultat, 0.875);
});

test('15. corriger : réponse mal formée', () => {
  assert.throws(() => corriger(preparee('Q-000001'), 3), avecCode('reponse_mal_formee'));
  assert.throws(() => corriger(preparee('Q-000001'), ['Réponse 1']), avecCode('reponse_mal_formee'));
  assert.throws(() => corriger(preparee('Q-000007'), ['Réponse 1', 'Réponse 1']), avecCode('reponse_mal_formee'));
  assert.throws(() => corriger(preparee('Q-000007'), ['Réponse 1', 2, 'Réponse 2']), avecCode('reponse_mal_formee'));
  assert.throws(() => corriger(preparee('Q-000007'), 'Réponse 1'), avecCode('reponse_mal_formee'));
});

test('16. reponseDonnee coupée à 2000 caractères', () => {
  assert.equal(corriger(preparee('Q-000001'), 'x'.repeat(2500)).reponseDonnee.length, 2000);
  assert.equal(corriger(preparee('Q-000007'), ['x'.repeat(2500), '', '']).reponseDonnee.length, 2000);
});

test('17. aucune fonction ne modifie la question ni l’index reçus', () => {
  const avant = structuredClone(index);
  const reglagesAvant = structuredClone(reglagesA);
  const questions = [...index.questionsParId.values()].map((q) => structuredClone(q));
  for (const id of Object.keys(ATTENDU_DES_QUESTIONS)) preparer(id);
  assert.deepEqual(index, avant);
  assert.deepEqual(reglagesA, reglagesAvant);
  assert.deepEqual([...index.questionsParId.values()], questions);
  const q = preparee('Q-000007');
  const qAvant = structuredClone(q);
  const reponse = ['Réponse 1', ' Réponse 1 ', 'Réponse 2'];
  corriger(q, reponse);
  assert.deepEqual(q, qAvant);
  assert.deepEqual(reponse, ['Réponse 1', ' Réponse 1 ', 'Réponse 2']);
});
