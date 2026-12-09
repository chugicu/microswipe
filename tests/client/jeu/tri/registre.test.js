// Tests 10 (registre des gestes) et 11 du lot 206 : enregistrement de la mécanique.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gesteMimeDe } from '../../../../client/fiche/gestes-mimes.js';
import { mecaniqueDe } from '../../../../client/jeu/ecran/mecaniques.js';
import { verifierQuestionDuTri } from '../../../../client/jeu/tri/regles-tri.js';
import { creerVueTri } from '../../../../client/jeu/tri/vue-tri.js';
import '../../../../client/jeu/tri/tri.js';
import '../../../../client/jeu/swipe/swipe.js';

test('10. gesteMimeDe(tri) n’est pas nul', () => {
  assert.equal(typeof gesteMimeDe('tri'), 'function');
});

test('11. registre : verifier, vue, enchaînement en fondu ; le swipe reste en pile', () => {
  const m = mecaniqueDe('tri');
  assert.equal(m.verifier, verifierQuestionDuTri);
  assert.equal(m.creerVue, creerVueTri);
  assert.equal(m.enchainement, 'fondu');
  assert.equal(mecaniqueDe('swipe').enchainement, 'pile');
});
