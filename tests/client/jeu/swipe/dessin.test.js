// Test 10 du lot 204 : dessin de bactérie générique (rapport des ovales, couleur au hasard, couleurs permises).
import test from 'node:test';
import assert from 'node:assert/strict';
import { balisageDuDessin, couleurDuDessin, OVALES_DU_DESSIN } from '../../../../client/jeu/swipe/dessin-bacterie.js';
import { avecCode } from '../moteur/paquet-de-test.js';

test('10. ovales de rapport 1,3 à 1,5', () => {
  assert.equal(OVALES_DU_DESSIN.length, 6);
  for (const { rx, ry } of OVALES_DU_DESSIN) {
    const rapport = ry / rx;
    assert.ok(rapport >= 1.3 - 1e-9 && rapport <= 1.5 + 1e-9, `rapport ${rapport}`);
  }
  assert.ok(Object.isFrozen(OVALES_DU_DESSIN) && OVALES_DU_DESSIN.every(Object.isFrozen));
});

test('10. couleurDuDessin : seulement le hasard', () => {
  assert.equal(couleurDuDessin(() => 0), '--bacterie-1');
  assert.equal(couleurDuDessin(() => 0.5), '--bacterie-4');
  assert.equal(couleurDuDessin(() => 0.999), '--bacterie-6');
  assert.equal(couleurDuDessin.length, 1, 'un seul paramètre : aleatoire');
});

test('10. balisageDuDessin : couleurs permises, décoratif', () => {
  for (let n = 1; n <= 6; n += 1) {
    const svg = balisageDuDessin(`--bacterie-${n}`);
    assert.match(svg, /^<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">/);
    const couleurs = new Set([...svg.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((m) => m[1]));
    assert.deepEqual([...couleurs].sort(), [`--bacterie-${n}`, '--dessin-champ-bord', '--dessin-champ-fond', '--objet-reflet-doux'].sort());
    assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(svg), 'aucune couleur en dur');
    assert.equal((svg.match(/<ellipse /g) ?? []).length, 12, 'six ovales et leurs reflets');
  }
  assert.throws(() => balisageDuDessin('--juste'), avecCode('couleur_interdite'));
  assert.throws(() => balisageDuDessin('--bacterie-7'), avecCode('couleur_interdite'));
});
