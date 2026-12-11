// Test 1 du lot 215 : règles pures de la vibration.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLE_DE_LA_VIBRATION, ORDRE_DE_LA_LIGNE, TEXTES_DE_LA_VIBRATION, VIBRATION_PAR_DEFAUT, doitVibrer, ligneDePreference, ligneDeProfil, lireActive, vibrationDisponible,
} from '../../../client/vibration/regles.js';
import { lire } from '../design/aides-css.js';

test('1. règles : détection, lecture, décision, ligne, textes', () => {
  assert.equal(vibrationDisponible({ vibrate() {} }), true);
  for (const v of [{}, { vibrate: true }, null, undefined]) assert.equal(vibrationDisponible(v), false);
  assert.equal(lireActive({ active: false }), false);
  assert.equal(lireActive({ active: true }), true);
  for (const v of [undefined, {}, { active: 'non' }]) assert.equal(lireActive(v), true);
  const base = { disponible: true, active: true, detail: { juste: false } };
  assert.equal(doitVibrer(base), true);
  assert.equal(doitVibrer({ ...base, detail: { juste: false, modeTest: true } }), true);
  assert.equal(doitVibrer({ ...base, detail: { juste: true } }), false);
  assert.equal(doitVibrer({ ...base, detail: {} }), false);
  assert.equal(doitVibrer({ ...base, active: false }), false);
  assert.equal(doitVibrer({ ...base, disponible: false }), false);
  assert.equal(ligneDeProfil({ disponible: false, active: true }), null);
  assert.deepEqual(ligneDeProfil({ disponible: true, active: true }), { icone: 'vibration', texte: TEXTES_DE_LA_VIBRATION.ligneActivee });
  assert.deepEqual(ligneDeProfil({ disponible: true, active: false }), { icone: 'vibration', texte: TEXTES_DE_LA_VIBRATION.ligneDesactivee });
  assert.deepEqual(ligneDePreference(false, '2026-12-11T10:00:00.000Z'), { cle: 'vibration', active: false, modifieeLe: '2026-12-11T10:00:00.000Z' });
  assert.equal(CLE_DE_LA_VIBRATION, 'vibration');
  assert.equal(ORDRE_DE_LA_LIGNE, 40);
  assert.equal(VIBRATION_PAR_DEFAUT, true);
  assert.ok(Object.isFrozen(TEXTES_DE_LA_VIBRATION));
  const spec = lire('docs/specs/lot-215.md');
  assert.ok(spec.includes(`| \`ligneActivee\` | \`${TEXTES_DE_LA_VIBRATION.ligneActivee}\``));
  assert.ok(spec.includes(`| \`ligneDesactivee\` | \`${TEXTES_DE_LA_VIBRATION.ligneDesactivee}\``));
});
