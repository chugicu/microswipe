// Test 9 du lot 205 : option `enchainement` du registre et règles pures de l'écran. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { definirMecanique, mecaniqueDe } from '../../../../client/jeu/ecran/mecaniques.js';
import { attendLaLecture, ENCHAINEMENTS, transitionEntre } from '../../../../client/jeu/ecran/regles-ecran.js';
import '../../../../client/jeu/swipe/swipe.js';
import '../../../../client/jeu/qcm/qcm.js';

const base = { verifier: () => null, creerVue: () => ({}) };

test('9. definirMecanique : enchainement absent, fondu, valeur inconnue', () => {
  definirMecanique('essai-a', base);
  assert.equal(mecaniqueDe('essai-a').enchainement, 'pile');
  definirMecanique('essai-b', { ...base, enchainement: 'fondu' });
  assert.equal(mecaniqueDe('essai-b').enchainement, 'fondu');
  assert.throws(() => definirMecanique('essai-c', { ...base, enchainement: 'autre' }), (e) => e.code === 'mecanique_mal_formee');
  assert.equal(mecaniqueDe('essai-c'), null);
});

test('9. qcm est en fondu, swipe en pile', () => {
  assert.equal(mecaniqueDe('qcm').enchainement, 'fondu');
  assert.equal(mecaniqueDe('swipe').enchainement, 'pile');
});

test('9. transitionEntre et attendLaLecture', () => {
  assert.deepEqual([...ENCHAINEMENTS], ['pile', 'fondu']);
  assert.ok(Object.isFrozen(ENCHAINEMENTS));
  assert.equal(transitionEntre('pile', 'pile'), 'pile');
  assert.equal(transitionEntre('pile', 'fondu'), 'fondu');
  assert.equal(transitionEntre('fondu', 'pile'), 'fondu');
  assert.equal(transitionEntre('fondu', 'fondu'), 'fondu');
  assert.equal(transitionEntre('pile', null), 'pile');
  assert.equal(transitionEntre('fondu', null), 'fondu');
  assert.equal(attendLaLecture('fondu'), true);
  assert.equal(attendLaLecture('pile'), false);
});
