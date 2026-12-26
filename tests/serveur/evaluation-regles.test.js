// Tests des règles de dates et du choix des questions (lot-313.md § 8.1, tests 1 à 7), données fictives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const S = chargerServeur();
const {
  jourEnGuadeloupe, lireReglagesDeLEvaluation, echeancesDuPostTest, postTestDu, lireEvaluationsDuSuivi,
  niveauDuPreTest, idsDuNiveau, trierLesQuestionsDuTest, moyenneDuTest, bilanDuPostTest,
  lireEtatSuivi, ecrireEtatSuivi, codeDeLErreur,
} = S;

const BRUT = {
  'evaluation.post_test.ouvertures': '04-10;10-10',
  'evaluation.post_test.clotures': '04-20;10-20',
  'evaluation.post_test.delai_min_jours': '60',
};
const reglages = lireReglagesDeLEvaluation(BRUT);
const code = (fn) => { try { fn(); } catch (e) { return codeDeLErreur(e); } return null; };
const ligne = (valeurs) => ({ valeurs });

test('1. jourEnGuadeloupe', () => {
  assert.equal(jourEnGuadeloupe('2027-04-10T03:59:59Z'), '2027-04-09');
  assert.equal(jourEnGuadeloupe('2027-04-10T04:00:00Z'), '2027-04-10');
  assert.equal(jourEnGuadeloupe('2027-01-01T03:00:00Z'), '2026-12-31');
});

test('2. lireReglagesDeLEvaluation', () => {
  assert.deepEqual(reglages, {
    fenetres: [{ ouverture: '04-10', cloture: '04-20' }, { ouverture: '10-10', cloture: '10-20' }], delaiMinJours: 60,
  });
  const avec = (cle, valeur) => lireReglagesDeLEvaluation({ ...BRUT, ['evaluation.post_test.' + cle]: valeur });
  assert.equal(avec('ouvertures', '04-10'), null);
  assert.equal(avec('ouvertures', '10-10;04-10'), null);
  assert.equal(avec('clotures', '04-09;10-20'), null);
  assert.equal(avec('clotures', '02-30;10-20'), null);
  assert.equal(avec('clotures', '10-15;10-20'), null);
  assert.equal(avec('delai_min_jours', 'abc'), null);
  assert.equal(avec('delai_min_jours', '367'), null);
  assert.equal(lireReglagesDeLEvaluation({ ...BRUT, 'evaluation.post_test.clotures': undefined }), null);
  assert.equal(lireReglagesDeLEvaluation({}), null);
  assert.equal(avec('delai_min_jours', '0').delaiMinJours, 0);
});

const TABLEAU = [
  ['2026-11-03', ['2027-04-10']],
  ['2027-02-09', ['2027-04-10']],
  ['2027-02-10', ['2027-04-10', '2027-10-10']],
  ['2027-04-05', ['2027-04-10', '2027-10-10']],
  ['2027-04-10', ['2027-10-10']],
  ['2027-04-15', ['2027-10-10']],
  ['2027-08-12', ['2027-10-10', '2028-04-10']],
];

test('3. echeancesDuPostTest', () => {
  for (const [jour, attendu] of TABLEAU) {
    assert.deepEqual(echeancesDuPostTest(jour, reglages).map((e) => e.ouverture), attendu, jour);
    assert.equal(echeancesDuPostTest(jour, { ...reglages, delaiMinJours: 0 }).length, 1, jour);
  }
});

test('4. postTestDu', () => {
  const du = (aujourdhui, dernier = null, pre = '2026-11-03') => postTestDu({
    jourDuPreTest: pre, jourDuDernierPostTest: dernier, aujourdhui, reglages,
  });
  assert.equal(du('2027-04-09'), null);
  assert.deepEqual(du('2027-04-10'), { ouverture: '2027-04-10', cloture: '2027-04-20', bloquant: false });
  assert.equal(du('2027-04-20').bloquant, false);
  assert.equal(du('2027-04-21').bloquant, true);
  assert.equal(du('2027-04-22', '2027-04-12'), null);
  assert.equal(du('2027-10-09', '2027-04-12', '2027-04-05'), null);
  assert.equal(du('2027-10-10', '2027-04-12', '2027-04-05').ouverture, '2027-10-10');
  assert.equal(du('2027-10-12', null, '2027-04-05').bloquant, true);
  assert.equal(du('2027-10-13', '2027-10-12', '2027-04-05'), null);
});

test('5. lireEvaluationsDuSuivi', () => {
  assert.deepEqual(lireEvaluationsDuSuivi({ v: 1, installations: {} }), { pre: null, posts: [] });
  for (const forme of [null, 3, [], {}, { pre: null }, { pre: { partie: 'x' }, posts: [] }, { pre: null, posts: [{}] }]) {
    assert.equal(code(() => lireEvaluationsDuSuivi({ evaluations: forme })), 'suivi_illisible', JSON.stringify(forme));
  }
  const etat = { v: 1, installations: { abcdefghij: 4 }, inconnue: [1] };
  const relu = lireEtatSuivi(ecrireEtatSuivi({ ...etat, evaluations: { pre: null, posts: [] } }));
  assert.deepEqual(relu.installations, etat.installations);
  assert.deepEqual(relu.inconnue, [1]);
});

test('6. niveauDuPreTest, idsDuNiveau', () => {
  const niveau = (ID, Type, archive = '') => ligne({ ID, Type, 'Archivé le': archive });
  assert.equal(niveauDuPreTest([niveau('NIV-0001', 'normal')]).motif, 'aucun_test');
  assert.equal(niveauDuPreTest([niveau('NIV-0900', 'test'), niveau('NIV-0901', 'test', '2027-01-01')]).niveau.ID, 'NIV-0900');
  const deux = niveauDuPreTest([niveau('NIV-0900', 'test'), niveau('NIV-0901', 'test')]);
  assert.deepEqual(deux, { niveau: null, motif: 'plusieurs_tests' });

  const c = (Question, Ordre, extra = {}) => ligne({ ID: 'CMP-' + Question + Ordre, Niveau: 'NIV-0900', Question, Ordre, ...extra });
  assert.deepEqual(idsDuNiveau([
    c('Q-000003', 'x'), c('Q-000002', '2'), c('Q-000001', '1'), c('Q-000002', '5'),
    c('Q-000004', '3', { 'Archivé le': '2027-01-01' }), c('Q-000005', '4', { Niveau: 'NIV-0001' }),
  ], 'NIV-0900'), ['Q-000001', 'Q-000002', 'Q-000003']);
});

test('7. trierLesQuestionsDuTest, moyenneDuTest, bilanDuPostTest', () => {
  const q = (ID, extra = {}) => ({ ID, 'Mécanique': 'qcu', Fait: 'F:F-1', Champ: 'C', 'Réponse propre': 'oui', Leurres: 'non', ...extra });
  const paquet = {
    questions: [q('Q-000001'), q('Q-000002', { 'Simplifiée': 'oui' }), q('Q-000003', { 'Réponse propre': '' })],
    faits: { F: [{ ID: 'F-1', C: 'v' }] },
  };
  const tri = trierLesQuestionsDuTest({ ids: ['Q-000001', 'Q-000002', 'Q-000003', 'Q-000004'], paquet, reglages: '' });
  assert.deepEqual(tri.retenues, ['Q-000001']);
  assert.deepEqual(tri.ecartees, [
    { question: 'Q-000002', motif: 'question_simplifiee' },
    { question: 'Q-000003', motif: 'valeur_sans_correspondance' },
    { question: 'Q-000004', motif: 'question_non_servie' },
  ]);
  assert.equal(moyenneDuTest([]), null);
  assert.equal(moyenneDuTest([1, 0]), 0.5);
  const pre = { questions: [1, 2, 3], resultats: [1, 0, 0] };
  assert.deepEqual(bilanDuPostTest(pre, [1, 2], [1, 1]), { avant: 0.5, apres: 1 });
  assert.deepEqual(bilanDuPostTest(null, [1], [1]), { avant: null, apres: 1 });
  assert.equal(bilanDuPostTest(pre, [9], [0]).avant, null);
});
