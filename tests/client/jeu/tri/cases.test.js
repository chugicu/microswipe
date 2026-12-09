// Tests 4 à 6 du lot 206 : cases déduites des données, étiquettes, vérification d'une question.
import test from 'node:test';
import assert from 'node:assert/strict';
import { casesDuTri, etiquettesDuTri, lireReglagesDuTri, MOTIFS_DU_TRI, verifierQuestionDuTri } from '../../../../client/jeu/tri/regles-tri.js';
import { indexDeTest, indexPourQuestion, niveauDeTest, questionDeTest, reglagesTri } from './aides-tri.js';

const niveauAvec = (correspondances, extra = {}) => ({ Réglages: JSON.stringify({ v: 1, correspondances, tri: { etiquette: ['Onglet X:Libellé'] }, ...extra }) });

test('4. casesDuTri : une table, l’ordre de ses clés, sans doublon', () => {
  const question = questionDeTest();
  const niveau = niveauAvec({ 'Onglet X:Champ': { a: 'Case 1', b: 'Case 2', c: 'Case 1', d: 'Case 3' } });
  assert.deepEqual([...casesDuTri({ question, ligne: {}, niveau })], ['Case 1', 'Case 2', 'Case 3']);
});

test('4. casesDuTri : deux onglets, union dans l’ordre des faits, puis leurres sans doublon', () => {
  const question = { ...questionDeTest(), faits: [{ onglet: 'X', identifiant: '1', champ: 'C' }, { onglet: 'Y', identifiant: '2', champ: 'D' }], leurres: ['Case 2', 'Case 9', 'Case 9', ''] };
  const niveau = niveauAvec({ 'X:C': { a: 'Case 1', b: 'Case 2' }, 'Y:D': { c: 'Case 3' } });
  const cases = casesDuTri({ question, ligne: {}, niveau });
  assert.deepEqual([...cases], ['Case 1', 'Case 2', 'Case 3', 'Case 9']);
  assert.ok(Object.isFrozen(cases));
});

test('4. casesDuTri : réponse propre, ordre alphanumérique, leurres compris ; table absente', () => {
  const question = { ...questionDeTest(), leurres: ['Réponse 3', 'Réponse 10'] };
  const cases = casesDuTri({ question, ligne: { 'Réponse propre': 'Réponse 2;Réponse 1' }, niveau: niveauAvec({}) });
  assert.deepEqual([...cases], ['Réponse 1', 'Réponse 2', 'Réponse 3', 'Réponse 10']);
  assert.deepEqual([...casesDuTri({ question: questionDeTest(), ligne: {}, niveau: niveauAvec({}) })], []);
});

test('4. casesDuTri ne modifie rien', () => {
  const question = Object.freeze({ ...questionDeTest(), leurres: Object.freeze(['Case 9']) });
  const ligne = Object.freeze({ 'Réponse propre': '' });
  const niveau = Object.freeze(niveauAvec({ 'Onglet X:Champ': { a: 'Case 1', b: 'Case 2' } }));
  assert.doesNotThrow(() => casesDuTri({ question, ligne, niveau }));
});

test('5. etiquettesDuTri', () => {
  const question = questionDeTest({ nombre: 2 });
  const reglages = lireReglagesDuTri(reglagesTri());
  assert.deepEqual([...etiquettesDuTri({ question, reglagesTri: reglages, index: indexPourQuestion(question) }).textes], ['Étiquette 1', 'Étiquette 2']);
  assert.equal(etiquettesDuTri({ question, reglagesTri: lireReglagesDuTri(reglagesTri({ etiquette: ['Autre:Libellé'] })), index: indexPourQuestion(question) }).motif, 'etiquette_illisible');
  assert.equal(etiquettesDuTri({ question, reglagesTri: reglages, index: indexPourQuestion(question, 'Autre') }).motif, 'etiquette_illisible');
  const vide = indexDeTest({ 'Onglet X:F1': { Libellé: '   ' }, 'Onglet X:F2': { Libellé: 'B' } });
  assert.equal(etiquettesDuTri({ question, reglagesTri: reglages, index: vide }).motif, 'etiquette_illisible');
});

const verif = (question, niveau = niveauDeTest(), ligne = {}, index = indexPourQuestion(question)) => verifierQuestionDuTri({ question, ligne, niveau, index });

test('6. verifierQuestionDuTri : jouable, bornes, motifs et ordre', () => {
  assert.equal(verif(questionDeTest()), null);
  assert.equal(verif(questionDeTest({ nombre: 2 })), null);
  assert.equal(verif(questionDeTest({ nombre: 8 })), null);
  assert.equal(verif(questionDeTest(), niveauDeTest({ tri: undefined })), 'reglages_du_tri_illisibles');
  assert.equal(verif(questionDeTest({ nombre: 1 })), 'etiquettes_insuffisantes');
  assert.equal(verif(questionDeTest({ nombre: 9 })), 'trop_d_etiquettes');
  assert.equal(verif(questionDeTest(), niveauDeTest(), {}, indexPourQuestion(questionDeTest(), 'Autre')), 'etiquette_illisible');
  const q = questionDeTest();
  const doublon = indexDeTest({ 'Onglet X:F1': { Libellé: 'E' }, 'Onglet X:F2': { Libellé: 'E' }, 'Onglet X:F3': { Libellé: 'F' } });
  assert.equal(verif(q, niveauDeTest(), {}, doublon), 'etiquettes_en_double');
  assert.equal(verif(q, niveauAvec({ 'Onglet X:Champ': { a: 'Case A' } })), 'cases_insuffisantes');
  const sept = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`v${i}`, i === 0 ? 'Case A' : i === 1 ? 'Case B' : `Case ${i}`]));
  assert.equal(verif(q, niveauAvec({ 'Onglet X:Champ': sept })), 'trop_de_cases');
  const six = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`v${i}`, i === 0 ? 'Case A' : i === 1 ? 'Case B' : `Case ${i}`]));
  assert.equal(verif(q, niveauAvec({ 'Onglet X:Champ': six })), null);
  assert.equal(verif({ ...q, attendu: ['Case A', 'Case B', 'Case Z'] }), 'reponse_hors_cases');
  // ordre : un cas qui cumule deux motifs reçoit le premier
  assert.equal(verif(questionDeTest({ nombre: 1 }), niveauDeTest({ tri: undefined })), 'reglages_du_tri_illisibles');
  assert.equal(verif(questionDeTest({ nombre: 1 }), niveauAvec({ 'Onglet X:Champ': { a: 'Case A' } })), 'etiquettes_insuffisantes');
});

test('6. chaque motif est obtenu au moins une fois', () => {
  assert.equal(MOTIFS_DU_TRI.length, 8);
});
