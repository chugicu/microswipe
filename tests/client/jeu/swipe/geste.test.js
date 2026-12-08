// Tests 7, 8 et 9 du lot 204 : direction d'un geste, allumage, rotation, nombre de réponses proposées. Zone de 400 × 600, seuils du § 6.1.
import test from 'node:test';
import assert from 'node:assert/strict';
import { controlerSaisie } from '../../../../client/jeu/moteur/partie.js';
import {
  allumageDuGeste, directionDuGeste, ECART_ANGULAIRE_MAX, emplacementsDesCinqDirections, sensVisesDesCinqDirections, rotationDuGeste, saisieDuSwipe,
} from '../../../../client/jeu/swipe/regles-swipe.js';
import { direction, SEUILS } from './aides-swipe.js';

const ZONE = { largeur: 400, hauteur: 600, seuils: SEUILS };
const DEUX = [direction('gauche', 'A'), direction('droite', 'B')];
const QUATRE = [direction('gauche', 'A'), direction('droite', 'B'), direction('haut', 'C'), direction('bas', 'D')];
const CINQ = [...QUATRE, direction('bas-droite', 'E')];

const geste = (directions, dx, dy, vx = 0, vy = 0) => directionDuGeste({ dx, dy, vx, vy, directions, ...ZONE });
const polaire = (r, degres) => [r * Math.cos((degres * Math.PI) / 180), r * Math.sin((degres * Math.PI) / 180)];

test('7. directionDuGeste : seuils de distance', () => {
  assert.equal(ECART_ANGULAIRE_MAX, 67.5);
  assert.equal(geste(DEUX, 119, 0), null);
  assert.equal(geste(DEUX, 120, 0), 'droite');
  assert.equal(geste(DEUX, -119, 0), null);
  assert.equal(geste(DEUX, -120, 0), 'gauche');
  assert.equal(geste(QUATRE, 0, -149), null);
  assert.equal(geste(QUATRE, 0, -150), 'haut');
  assert.equal(geste(QUATRE, 0, 150), 'bas');
  assert.equal(geste(CINQ, 110, 110), 'bas-droite', 'projection de 155,6 px');
  assert.equal(geste(CINQ, 100, 100), null, 'projection de 141,4 px');
});

test('7. directionDuGeste : directions affichées seulement, secteurs angulaires', () => {
  assert.equal(geste(DEUX, 0, -400), null, 'deux directions, geste vers le haut');
  assert.equal(geste(DEUX, ...polaire(200, 40)), 'droite', 'geste à 40°');
  assert.equal(geste(DEUX, ...polaire(400, 67.5)), null, '67,5° exact');
  assert.equal(geste(DEUX, ...polaire(400, 67)), 'droite', '67°');
  assert.equal(geste(QUATRE, 200, 200), 'droite', 'égalité à 45° : la première de la liste');
  assert.equal(geste([direction('bas', 'D'), direction('droite', 'B')], 200, 200), 'bas', 'égalité : l’ordre de la liste décide');
});

test('7. directionDuGeste : vitesse', () => {
  assert.equal(geste(DEUX, 10, 0, 0.6, 0), 'droite');
  assert.equal(geste(DEUX, 10, 0, 0.59, 0), null);
  assert.equal(geste(DEUX, 0, 0, -1, 0), 'gauche');
  assert.equal(geste(DEUX, 0, -10, 0, -1.5), null, 'vitesse vers une direction non affichée');
  assert.equal(geste(DEUX, 0, 0, 0, 0), null);
  assert.equal(geste(DEUX, -30, 0, 0.8, 0), 'droite', 'la vitesse décide quand la distance ne suffit pas');
});

const allumage = (dx, dy = 0, directions = DEUX) => allumageDuGeste({ dx, dy, directions, ...ZONE });
const proche = (a, b, nom) => assert.ok(Math.abs(a - b) < 1e-9, `${nom} : ${a} au lieu de ${b}`);

test('8. allumageDuGeste', () => {
  assert.equal(allumage(0.39 * 120), null);
  let a = allumage(0.4 * 120);
  assert.equal(a.sens, 'droite');
  proche(a.opacite, 0.6, 'opacité à 40 %');
  proche(a.echelle, 1, 'échelle à 40 %');
  a = allumage(0.7 * 120);
  proche(a.opacite, 0.8, 'opacité à 70 %');
  proche(a.echelle, 1.03, 'échelle à 70 %');
  for (const dx of [120, 300]) {
    a = allumage(dx);
    proche(a.opacite, 1, `opacité à ${dx}`);
    proche(a.echelle, 1.06, `échelle à ${dx}`);
  }
  assert.equal(allumage(0, -300), null, 'direction non affichée');
  assert.equal(allumage(-0.7 * 120).sens, 'gauche');
});

test('8. rotationDuGeste', () => {
  assert.equal(rotationDuGeste(400, 400, 12), 12);
  assert.equal(rotationDuGeste(800, 400, 12), 12);
  assert.equal(rotationDuGeste(-200, 400, 12), -6);
  assert.equal(rotationDuGeste(-800, 400, 12), -12);
  assert.equal(rotationDuGeste(50, 0, 12), 0);
});

test('9. nombre de réponses proposées = nombre de directions affichées', () => {
  const toutes = ['gauche', 'droite', 'haut', 'bas', 'bas-droite'].map((s, i) => direction(s, `Réponse ${i + 1}`, `Libellé ${i + 1}`));
  for (const n of [2, 3, 4, 5]) {
    const directions = toutes.slice(0, n);
    const saisie = saisieDuSwipe({ direction: directions[1], directions, temps: 850 });
    assert.deepEqual(saisie, { reponse: 'Réponse 2', temps: 850, reponsesProposees: n });
    assert.doesNotThrow(() => controlerSaisie(saisie));
  }
});

test('9. emplacementsDesCinqDirections : un bouton flottant à droite, deux au-dessus, deux en dessous', () => {
  assert.deepEqual({ ...emplacementsDesCinqDirections(CINQ) }, {
    droite: 'flottante', gauche: 'haut-gauche', haut: 'haut-droite', bas: 'bas-gauche', 'bas-droite': 'bas-droite',
  });
  for (const n of [2, 3, 4]) assert.equal(emplacementsDesCinqDirections(CINQ.slice(0, n)), null, `${n} directions`);
  assert.equal(emplacementsDesCinqDirections(null), null);
  const emplacements = Object.values(emplacementsDesCinqDirections(CINQ)).sort();
  assert.deepEqual(emplacements, ['bas-droite', 'bas-gauche', 'flottante', 'haut-droite', 'haut-gauche']);
});

test('9. sensVisesDesCinqDirections : le geste vise la place du bouton', () => {
  assert.deepEqual({ ...sensVisesDesCinqDirections(CINQ) }, {
    droite: 'droite', gauche: 'haut-gauche', haut: 'haut-droite', bas: 'bas-gauche', 'bas-droite': 'bas-droite',
  });
  assert.equal(sensVisesDesCinqDirections(QUATRE), null);
  // le coin haut gauche (225°) atteint le bouton « gauche », placé en haut à gauche
  const visees = CINQ.map((d) => ({ ...d, sens: sensVisesDesCinqDirections(CINQ)[d.sens] }));
  assert.equal(geste(visees, ...polaire(400, 225)), 'haut-gauche');
});
