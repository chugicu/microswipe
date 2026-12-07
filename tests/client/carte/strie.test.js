// Tests 3 à 6 du lot 202 : nombre de passes, gabarits, placement des colonies, écarts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lire } from '../design/aides-css.js';
import { GABARITS, nombreDePasses, placerColonies, tracerLaSpline } from '../../../client/carte/regles-strie.js';

const spec = lire('docs/specs/lot-202.md');
const section = (debut, fin) => spec.slice(spec.indexOf(debut), spec.indexOf(fin));

test('3. nombreDePasses', () => {
  const attendu = { 1: 1, 2: 1, 3: 2, 4: 2, 5: 2, 6: 3, 7: 3, 8: 3, 9: 4, 10: 4, 11: 4, 12: 4 };
  for (const [n, passes] of Object.entries(attendu)) assert.equal(nombreDePasses(Number(n)), passes, n);
  for (const mauvais of [0, 13, -1, 2.5, '3']) assert.throws(() => nombreDePasses(mauvais), { code: 'niveaux_hors_bornes' });
});

test('4. gabarits : les quatre tracés de la spec, et le miroir', () => {
  const lignes = section('| Passes | `d` |', 'placerColonies(nombreDeNiveaux, miroir)').split('\n').filter((l) => /^\| \d \|/.test(l));
  assert.equal(lignes.length, 4);
  const retourner = (d) => { let i = 0; return d.replace(/-?\d+(?:\.\d+)?/g, (m) => (i++ % 2 === 0 ? String(Math.round((310 - Number(m)) * 10) / 10) : m)); };
  const pourPasses = { 1: 1, 2: 3, 3: 6, 4: 9 };
  for (const ligne of lignes) {
    const [, passes, d] = /^\| (\d) \| `([^`]+)` \|$/.exec(ligne);
    assert.equal(placerColonies(pourPasses[passes]).d, d, `passes ${passes}`);
    assert.equal(placerColonies(pourPasses[passes], true).d, retourner(d), `miroir ${passes}`);
    assert.equal(tracerLaSpline(GABARITS[passes].points), d, `spline ${passes}`);
  }
});

test('5. placerColonies : positions de la table, début, fin, miroir, gel', () => {
  const lignes = section('Positions attendues', 'Propriétés vérifiées').split('\n').filter((l) => /^\| \d+ \|/.test(l));
  assert.equal(lignes.length, 12);
  for (const ligne of lignes) {
    const n = Number(/^\| (\d+) \|/.exec(ligne)[1]);
    const attendus = [...ligne.matchAll(/\(([\d.]+), ([\d.]+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    const r = placerColonies(n);
    assert.equal(r.points.length, n + 1);
    attendus.forEach(([x, y], i) => {
      assert.ok(Math.abs(r.points[i].x - x) <= 0.5 && Math.abs(r.points[i].y - y) <= 0.5, `${n} niveaux, point ${i}`);
    });
    const premier = GABARITS[r.passes].points[0];
    const dernier = GABARITS[r.passes].points.at(-1);
    assert.deepEqual([r.points[0].x, r.points[0].y], premier);
    assert.deepEqual([r.points[n].x, r.points[n].y], dernier);
    const m = placerColonies(n, true);
    r.points.forEach((p, i) => {
      assert.equal(m.points[i].y, p.y);
      assert.ok(Math.abs(m.points[i].x - (310 - p.x)) <= 0.1);
    });
    assert.ok(Object.isFrozen(r) && Object.isFrozen(r.points) && Object.isFrozen(r.points[0]));
  }
});

test('6. écarts : 41,5 unités entre deux points, 125 au plus du centre', () => {
  for (let n = 1; n <= 12; n += 1) {
    for (const miroir of [false, true]) {
      const { points } = placerColonies(n, miroir);
      for (let i = 0; i < points.length; i += 1) {
        assert.ok(Math.hypot(points[i].x - 155, points[i].y - 155) <= 125, `${n} niveaux, point ${i} hors de la gélose`);
        for (let j = i + 1; j < points.length; j += 1) {
          assert.ok(Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y) >= 41.5, `${n} niveaux, points ${i} et ${j}`);
        }
      }
    }
  }
});
