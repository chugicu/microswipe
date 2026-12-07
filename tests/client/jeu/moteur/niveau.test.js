// Tests 18 à 22 du lot 201 : préparation d'un niveau (données fictives).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { estSimplifiee, preparerNiveau } from '../../../../client/jeu/moteur/niveau.js';
import { avecCode, paquetDeTest } from './paquet-de-test.js';

const index = indexerPaquet(paquetDeTest());

const ATTENDU = {
  'NIV-0001': { type: 'normal', questions: ['Q-000001', 'Q-000002', 'Q-000003'], ecartees: [['Q-000004', 'valeur_sans_correspondance']], prevues: 5, incomplet: true, simplifie: false, jouable: true },
  'NIV-0002': { type: 'normal', questions: ['Q-000018', 'Q-000005'], ecartees: [], prevues: 2, incomplet: false, simplifie: true, jouable: true },
  'NIV-0003': { type: 'normal', questions: ['Q-000006'], ecartees: [['Q-000001', 'reglages_illisibles']], prevues: 2, incomplet: true, simplifie: false, jouable: true },
  'NIV-0004': { type: 'boss', questions: ['Q-000001', 'Q-000002', 'Q-000003', 'Q-000018', 'Q-000006', 'Q-000007'], ecartees: [], prevues: 6, incomplet: false, simplifie: false, jouable: true },
  'NIV-0005': { type: 'normal', questions: [], ecartees: [['Q-000004', 'valeur_sans_correspondance']], prevues: 1, incomplet: true, simplifie: false, jouable: false },
  'NIV-0006': { type: 'révélation', questions: [], ecartees: [], prevues: 0, incomplet: false, simplifie: false, jouable: false },
  'NIV-0007': { type: 'normal', questions: ['Q-000001', 'Q-000003', 'Q-000018', 'Q-000002'], ecartees: [['Q-000001', 'question_en_double']], prevues: 5, incomplet: true, simplifie: false, jouable: true },
  'NIV-0008': { type: 'normal', questions: ['Q-000006'], ecartees: [['Q-000001', 'valeur_sans_correspondance']], prevues: 2, incomplet: true, simplifie: false, jouable: true },
};

test('18. preparerNiveau sur chaque niveau du paquet de test', () => {
  for (const [id, attendu] of Object.entries(ATTENDU)) {
    const niveau = preparerNiveau(index, id);
    assert.deepEqual(
      {
        type: niveau.type,
        questions: niveau.questions.map((q) => q.id),
        ecartees: niveau.ecartees.map((e) => [e.question, e.motif]),
        prevues: niveau.prevues,
        incomplet: niveau.incomplet,
        simplifie: niveau.simplifie,
        jouable: niveau.jouable,
      },
      attendu,
      id,
    );
    assert.equal(niveau.niveau, id);
  }
  // Question absente du paquet (non validée, filtrée par le serveur).
  const paquet = paquetDeTest();
  paquet.questions = paquet.questions.filter((q) => q.ID !== 'Q-000002');
  const sansQ2 = preparerNiveau(indexerPaquet(paquet), 'NIV-0001');
  assert.deepEqual(sansQ2.ecartees, [
    { question: 'Q-000002', motif: 'question_absente' },
    { question: 'Q-000004', motif: 'valeur_sans_correspondance' },
  ]);
  // Niveau annoncé simplifié par sa colonne, même de type non jouable.
  const simplifie = paquetDeTest();
  simplifie.niveaux[5]['Simplifié'] = 'oui';
  assert.equal(preparerNiveau(indexerPaquet(simplifie), 'NIV-0006').simplifie, true);
});

test('18 bis. une question simplifiée mais écartée ne fait pas annoncer le niveau comme simplifié', () => {
  const paquet = paquetDeTest();
  // Q-000004 est écartée dans NIV-0001 (valeur_sans_correspondance) : on la déclare simplifiée.
  paquet.questions.find((q) => q.ID === 'Q-000004')['Simplifiée'] = 'oui';
  const niveau = preparerNiveau(indexerPaquet(paquet), 'NIV-0001');
  assert.deepEqual(niveau.ecartees, [{ question: 'Q-000004', motif: 'valeur_sans_correspondance' }]);
  assert.deepEqual(niveau.questions.map((q) => q.id), ['Q-000001', 'Q-000002', 'Q-000003']);
  assert.equal(niveau.simplifie, false);
  // Contre-épreuve : une question simplifiée et jouable, elle, l'annonce.
  paquet.questions.find((q) => q.ID === 'Q-000003')['Simplifiée'] = 'oui';
  assert.equal(preparerNiveau(indexerPaquet(paquet), 'NIV-0001').simplifie, true);
});

test('19. niveau partiellement validé : NIV-0001 jouable avec 3 questions sur 5 prévues', () => {
  const niveau = preparerNiveau(index, 'NIV-0001');
  assert.equal(niveau.jouable, true);
  assert.equal(niveau.questions.length, 3);
  assert.equal(niveau.prevues, 5);
  assert.equal(niveau.incomplet, true);
});

test('20. compositionPrevue absent → nombre de lignes de composition', () => {
  const paquet = paquetDeTest();
  delete paquet.compositionPrevue;
  const sans = indexerPaquet(paquet);
  assert.equal(preparerNiveau(sans, 'NIV-0001').prevues, 4);
  assert.equal(preparerNiveau(sans, 'NIV-0007').prevues, 5);
  const illisible = paquetDeTest();
  illisible.compositionPrevue['NIV-0001'] = '5';
  assert.equal(preparerNiveau(indexerPaquet(illisible), 'NIV-0001').prevues, 4);
});

test('21. niveau inconnu → niveau_inconnu', () => {
  assert.throws(() => preparerNiveau(index, 'NIV-9999'), avecCode('niveau_inconnu'));
});

test('22. estSimplifiee', () => {
  assert.equal(estSimplifiee({ 'Simplifiée': 'oui' }), true);
  assert.equal(estSimplifiee({ 'Simplifiée': ' oui ' }), true);
  for (const valeur of ['non', '', 'Oui', undefined]) assert.equal(estSimplifiee({ 'Simplifiée': valeur }), false);
});
