// Tests 48 à 50 du lot 208 : migration 3 et dépôt de la progression. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MIGRATIONS } from '../../../client/stockage/migrations.js';
import { simulerSchema, validerMigrations } from '../../../client/stockage/regles.js';
import { creerDepotIndexedDB } from '../../../client/progression/depot-indexeddb.js';
import { creerBaseEnMemoire } from '../stockage/base-memoire.js';
import { ligne } from './chemin-fictif.js';
import { creerDepotMemoire } from './depot-memoire.js';

test('48. migration 3 : le magasin progression, les deux premières migrations inchangées', () => {
  assert.doesNotThrow(() => validerMigrations(MIGRATIONS));
  assert.equal(MIGRATIONS.length, 7); // lot 309 : migration 7 ; lot 215 : migration 6 ; lot 209 : migration 4 ; lot 210 : migration 5
  assert.deepEqual(MIGRATIONS[0], { version: 1, lot: '104', description: 'Création de la base', etapes: [] });
  assert.deepEqual(MIGRATIONS[1], { version: 2, lot: '107', description: 'Paquets de contenu', etapes: [{ etape: 'creerMagasin', magasin: 'contenu', cle: 'type' }] });
  assert.deepEqual(MIGRATIONS[2].etapes, [{ etape: 'creerMagasin', magasin: 'progression', cle: ['compte', 'niveau'] }]);
  assert.deepEqual(simulerSchema(MIGRATIONS).magasins.progression.cle, ['compte', 'niveau']);
});

async function controles(depot) {
  await depot.ecrireLigne(ligne('NIV-A1', { etoiles: 1 }));
  await depot.ecrireLigne(ligne('NIV-A2', { etoiles: 2 }));
  await depot.ecrireLigne({ ...ligne('NIV-A1', { etoiles: 3 }), compte: 'autre' });
  assert.deepEqual((await depot.lireLignes('local')).map((l) => l.niveau).sort(), ['NIV-A1', 'NIV-A2']);
  await depot.ecrireLigne(ligne('NIV-A1', { etoiles: 2 }));
  const remplacee = (await depot.lireLignes('local')).find((l) => l.niveau === 'NIV-A1');
  assert.equal(remplacee.etoiles, 2);
  assert.equal((await depot.lireLignes('local')).length, 2);
  assert.equal((await depot.lireLignes('autre')).length, 1);
  await depot.effacerLignes('local');
  assert.equal((await depot.lireLignes('local')).length, 0);
  assert.equal((await depot.lireLignes('autre')).length, 1);
}

test('49. dépôt IndexedDB sur la base en mémoire', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  await controles(creerDepotIndexedDB({ obtenirBase: async () => base }));
});

test('50. le dépôt en mémoire a la même interface', async () => {
  await controles(creerDepotMemoire());
});
