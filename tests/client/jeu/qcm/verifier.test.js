// Tests 4 et 5 du lot 205 : leurres distincts et vérification d'une question. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leurresDistincts, verifierQuestionDuQcm } from '../../../../client/jeu/qcm/regles-qcm.js';

const question = (leurres) => ({ id: 'Q-X', attendu: ['Réponse propre A'], leurres });
const niveau = (choix) => ({ 'Réglages': JSON.stringify({ v: 1, qcm: { choix } }) });

test('4. leurresDistincts : doublons une fois, espaces et vides retirés, gelée, entrée intacte', () => {
  const q = question([' Leurre 1 ', 'Leurre 2', 'Leurre 1', '', '  ', 'Leurre 3', 'Leurre 2']);
  const copie = JSON.stringify(q);
  const l = leurresDistincts(q);
  assert.deepEqual([...l], ['Leurre 1', 'Leurre 2', 'Leurre 3']);
  assert.ok(Object.isFrozen(l));
  assert.equal(JSON.stringify(q), copie);
  assert.deepEqual([...leurresDistincts({ attendu: ['x'] })], []);
});

test('5. verifierQuestionDuQcm : motifs dans l’ordre, question jouable', () => {
  const ligne = { 'Énoncé': 'Énoncé fictif 1' };
  const q = question(['Leurre 1', 'Leurre 2', 'Leurre 3']);
  assert.equal(verifierQuestionDuQcm({ question: q, ligne, niveau: niveau(4) }), null);
  // 1. réglages d'abord, même si l'énoncé et les leurres manquent aussi
  assert.equal(verifierQuestionDuQcm({ question: question([]), ligne: {}, niveau: { 'Réglages': '' } }), 'reglages_du_qcm_illisibles');
  // 2. énoncé ensuite
  assert.equal(verifierQuestionDuQcm({ question: question([]), ligne: { 'Énoncé': '   ' }, niveau: niveau(3) }), 'enonce_vide');
  assert.equal(verifierQuestionDuQcm({ question: question([]), ligne: {}, niveau: niveau(3) }), 'enonce_vide');
  // 3. leurres enfin
  assert.equal(verifierQuestionDuQcm({ question: question(['Leurre 1', 'Leurre 1', 'Leurre 2']), ligne, niveau: niveau(4) }), 'leurres_insuffisants');
  assert.equal(verifierQuestionDuQcm({ question: question(['Leurre 1', 'Leurre 1', 'Leurre 2']), ligne, niveau: niveau(3) }), null);
  assert.doesNotThrow(() => verifierQuestionDuQcm({ question: q, ligne, niveau: undefined }));
});
