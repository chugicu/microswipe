// Tests 11 et 12 du lot 203 : trajet de la continuité et registre des gestes mimés.
import test from 'node:test';
import assert from 'node:assert/strict';
import { continuitePossible, trajetDeContinuite } from '../../../client/design/regles-continuite.js';
import { definirGesteMime, gesteMimeDe, imagesClesDuSwipe, PARTS_DU_SWIPE } from '../../../client/fiche/gestes-mimes.js';

test('11. continuité : trajet et possibilité', () => {
  const t = trajetDeContinuite({ x: 10, y: 20, largeur: 30, hauteur: 30 }, { x: 100, y: 200, largeur: 54, hauteur: 54 });
  assert.equal(t.dx, 102);
  assert.equal(t.dy, 192);
  assert.equal(t.echelle, 1.8);
  assert.throws(() => trajetDeContinuite({ x: 0, y: 0, largeur: 0, hauteur: 0 }, { x: 1, y: 1, largeur: 1, hauteur: 1 }), { code: 'trajet_impossible' });
  const fenetre = { largeur: 390, hauteur: 844 };
  assert.equal(continuitePossible({ x: 100, y: 100, largeur: 30, hauteur: 30 }, fenetre), true);
  assert.equal(continuitePossible({ x: -15, y: 100, largeur: 30, hauteur: 30 }, fenetre), true); // à moitié dehors
  assert.equal(continuitePossible({ x: 380, y: 830, largeur: 30, hauteur: 30 }, fenetre), true);
  assert.equal(continuitePossible({ x: 500, y: 100, largeur: 30, hauteur: 30 }, fenetre), false);
  assert.equal(continuitePossible({ x: 100, y: -100, largeur: 30, hauteur: 30 }, fenetre), false);
  assert.equal(continuitePossible({ x: 100, y: 100, largeur: 0, hauteur: 30 }, fenetre), false);
  assert.equal(continuitePossible({ x: 100, y: 100, largeur: 30, hauteur: 0 }, fenetre), false);
  assert.equal(continuitePossible(null, fenetre), false);
});

test('12. geste mimé : registre et images clés du Swipe', () => {
  assert.equal(typeof gesteMimeDe('swipe'), 'function');
  assert.equal(gesteMimeDe('qcu'), null);
  assert.equal(gesteMimeDe('inconnue'), null);
  const fabrique = () => ({ element: null, lancer: () => ({ arreter() {} }) });
  definirGesteMime('essai-203', fabrique);
  assert.equal(gesteMimeDe('essai-203'), fabrique);
  const autre = () => ({ element: null, lancer: () => ({ arreter() {} }) });
  definirGesteMime('essai-203', autre);
  assert.equal(gesteMimeDe('essai-203'), autre);

  const images = imagesClesDuSwipe({ deplacement: 58, rotation: 10, courbe: 'courbe' });
  for (const suite of Object.values(images)) {
    for (const image of suite) {
      for (const cle of Object.keys(image)) assert.ok(['transform', 'opacity', 'offset', 'easing'].includes(cle), cle);
    }
  }
  assert.deepEqual(images.carte.map((i) => i.offset), [0, 0.3, 0.4, 0.5, 0.8, 0.9, 1]);
  assert.deepEqual(images.carte.map((i) => i.opacity), [1, 0, 0, 1, 0, 0, 1]);
  assert.equal(images.carte[1].transform, 'translateX(58px) rotate(10deg)');
  assert.equal(images.carte[4].transform, 'translateX(-58px) rotate(-10deg)');
  assert.equal(images.carte[0].transform, 'translateX(0px) rotate(0deg)');
  assert.deepEqual(images.oui.map((i) => i.opacity), [0, 1, 0, 0, 0, 0, 0]);
  assert.deepEqual(images.non.map((i) => i.opacity), [0, 0, 0, 0, 1, 0, 0]);
  assert.equal(PARTS_DU_SWIPE.length, 7);
});
