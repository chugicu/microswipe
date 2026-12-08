// Test 10 du lot 205 : geste mimé du QCM. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gesteMimeDe } from '../../../../client/fiche/gestes-mimes.js';
import { IMAGES_DU_GESTE_QCM, imagesClesDuGesteQcm } from '../../../../client/jeu/qcm/geste-qcm.js';
import '../../../../client/jeu/qcm/qcm.js';
import { lire, retirerCommentairesJs } from '../../design/aides-css.js';

test('10. IMAGES_DU_GESTE_QCM vaut le tableau du § 6.7', () => {
  assert.deepEqual(IMAGES_DU_GESTE_QCM.map((i) => [...i]), [
    [0, 0.8, 0.95, 0, 1, 0],
    [0.3, 0.62, 0.5, 1, 1, 0],
    [0.4, 0.62, 0.5, 1, 0.85, 1],
    [0.5, 0.62, 0.5, 1, 1, 1],
    [0.75, 0.8, 0.95, 0, 1, 1],
    [0.9, 0.8, 0.95, 0, 1, 0],
    [1, 0.8, 0.95, 0, 1, 0],
  ]);
  assert.ok(Object.isFrozen(IMAGES_DU_GESTE_QCM));
});

test('10. images clés : seulement transform, opacity, offset et easing ; geste enregistré', () => {
  const { doigt, allumee } = imagesClesDuGesteQcm({ largeur: 200, hauteur: 100, taille: 20, opaciteMax: 0.35, courbe: 'linear' });
  for (const image of [...doigt, ...allumee]) for (const cle of Object.keys(image)) assert.ok(['offset', 'transform', 'opacity', 'easing'].includes(cle), cle);
  assert.equal(doigt[1].opacity, 0.35);
  assert.equal(doigt[0].opacity, 0);
  assert.match(doigt[1].transform, /translate\(114px, 40px\) scale\(1\)/);
  assert.notEqual(gesteMimeDe('qcm'), null);
});

test('10. geste-qcm.js : aucune couleur, ni --juste ni --faux', () => {
  const source = retirerCommentairesJs(lire('client/jeu/qcm/geste-qcm.js'));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(source));
  assert.ok(!/--juste|--faux/.test(source));
});
