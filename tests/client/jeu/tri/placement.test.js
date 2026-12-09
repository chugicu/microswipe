// Test 9 du lot 206 : placement pur et recherche de la case sous un point.
import test from 'node:test';
import assert from 'node:assert/strict';
import { caseSousLePoint, creerPlacement, etiquettesDeLaCase, placer, toutEstPlace } from '../../../../client/jeu/tri/placement.js';

test('9. creerPlacement, placer, toutEstPlace', () => {
  const p0 = creerPlacement(3, 2);
  assert.deepEqual([...p0.cases], [null, null, null]);
  assert.ok(Object.isFrozen(p0));
  const p1 = placer(p0, 0, 1);
  assert.notEqual(p1, p0);
  assert.deepEqual([...p0.cases], [null, null, null]);
  assert.deepEqual([...p1.cases], [1, null, null]);
  const p2 = placer(placer(p1, 1, 0), 2, 0);
  assert.equal(toutEstPlace(p2), true);
  assert.equal(toutEstPlace(p1), false);
  const p3 = placer(p2, 0, 0); // d'une case à l'autre
  assert.deepEqual([...p3.cases], [0, 0, 0]);
  assert.deepEqual([...placer(p3, 0, null).cases], [null, 0, 0]); // retour au plateau
});

test('9. etiquettesDeLaCase : ordre de pose', () => {
  let p = creerPlacement(3, 2);
  p = placer(p, 2, 0); p = placer(p, 0, 0); p = placer(p, 1, 1);
  assert.deepEqual(etiquettesDeLaCase(p, 0), [2, 0]);
  assert.deepEqual(etiquettesDeLaCase(p, 1), [1]);
  p = placer(p, 2, null); p = placer(p, 2, 0);
  assert.deepEqual(etiquettesDeLaCase(p, 0), [0, 2]);
});

test('9. rangs hors bornes : placement_invalide', () => {
  const p = creerPlacement(2, 2);
  for (const [e, c] of [[2, 0], [-1, 0], [0, 2], [0, -1], [0.5, 0]]) {
    assert.throws(() => placer(p, e, c), (erreur) => erreur.message === 'placement_invalide' || erreur.code === 'placement_invalide');
  }
});

test('9. caseSousLePoint', () => {
  const rects = [{ gauche: 0, haut: 0, largeur: 10, hauteur: 10 }, { gauche: 20, haut: 0, largeur: 10, hauteur: 10 }];
  assert.equal(caseSousLePoint(rects, 5, 5), 0);
  assert.equal(caseSousLePoint(rects, 25, 5), 1);
  assert.equal(caseSousLePoint(rects, 10, 10), 0, 'bord compris');
  assert.equal(caseSousLePoint(rects, 15, 5), null);
  assert.equal(caseSousLePoint([], 1, 1), null);
});
