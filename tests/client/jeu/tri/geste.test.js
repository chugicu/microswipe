// Tests 10 et 11 du lot 206 : images du geste mimé, registre. Le geste est importé par tri.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { imagesClesDuGesteTri, IMAGES_DU_GESTE_TRI } from '../../../../client/jeu/tri/geste-tri.js';
import { lire, retirerCommentairesJs } from '../../design/aides-css.js';

test('10. IMAGES_DU_GESTE_TRI vaut le tableau du § 6.8', () => {
  assert.deepEqual(IMAGES_DU_GESTE_TRI.map((i) => [...i]), [
    [0, 0.3, 0.28, 0, 1, 0], [0.15, 0.3, 0.28, 1, 1.04, 0], [0.55, 0.7, 0.74, 1, 1.04, 1], [0.65, 0.7, 0.74, 0, 1, 1], [0.9, 0.7, 0.74, 0, 1, 0], [1, 0.3, 0.28, 0, 1, 0],
  ]);
  assert.ok(Object.isFrozen(IMAGES_DU_GESTE_TRI));
});

test('10. les images clés n’animent que transform et opacity', () => {
  const images = imagesClesDuGesteTri({ largeur: 100, hauteur: 80, taille: 20, etiquetteLargeur: 56, etiquetteHauteur: 16, opaciteMax: 0.35, courbe: 'linear' });
  for (const liste of Object.values(images)) {
    for (const image of liste) assert.ok(Object.keys(image).every((k) => ['offset', 'transform', 'opacity', 'easing'].includes(k)));
  }
  assert.equal(images.doigt[1].opacity, 0.35);
});

test('10. geste-tri.js : aucune couleur, ni --juste ni --faux', () => {
  const s = retirerCommentairesJs(lire('client/jeu/tri/geste-tri.js'));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(s));
  assert.ok(!/--juste|--faux/.test(s));
});
