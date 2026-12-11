// Test 2 du lot 215 : migration 6 et dépôt des préférences, sur la base en mémoire avec les vraies migrations.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MIGRATIONS } from '../../../client/stockage/migrations.js';
import { simulerSchema, validerMigrations } from '../../../client/stockage/regles.js';
import { creerDepotDesPreferences } from '../../../client/vibration/depot-indexeddb.js';
import { creerBaseEnMemoire } from '../stockage/base-memoire.js';

test('2. migration « préférences » en dernier ; dépôt : lire, écrire, remplacer', async () => {
  assert.deepEqual(validerMigrations(MIGRATIONS), []);
  const derniere = MIGRATIONS[MIGRATIONS.length - 1];
  assert.equal(derniere.lot, '215');
  assert.equal(derniere.version, MIGRATIONS.length);
  assert.deepEqual(derniere.etapes, [{ etape: 'creerMagasin', magasin: 'preferences', cle: 'cle' }]);
  assert.deepEqual(MIGRATIONS.slice(0, 5).map((m) => [m.version, m.lot, m.etapes.map((e) => e.magasin)]), [
    [1, '104', []], [2, '107', ['contenu']], [3, '208', ['progression']], [4, '209', ['reprise']], [5, '210', ['bestiaire', 'bestiaire-niveaux']],
  ]);
  assert.equal(simulerSchema(MIGRATIONS).magasins.preferences.cle, 'cle');
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const depot = creerDepotDesPreferences({ obtenirBase: async () => base });
  assert.equal(await depot.lire('vibration'), undefined);
  const un = { cle: 'vibration', active: false, modifieeLe: '2026-12-11T10:00:00.000Z' };
  await depot.ecrire(un);
  assert.deepEqual(await depot.lire('vibration'), un);
  const deux = { ...un, active: true };
  await depot.ecrire(deux);
  assert.deepEqual(await depot.lire('vibration'), deux);
});
