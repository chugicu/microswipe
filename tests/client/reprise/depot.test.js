// Tests 14 et 15 du lot 209 : migration 4 et dépôt de la reprise, sur la base en mémoire avec les vraies migrations. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MIGRATIONS } from '../../../client/stockage/migrations.js';
import { simulerSchema, validerMigrations } from '../../../client/stockage/regles.js';
import { creerDepotDeReprise } from '../../../client/reprise/depot-indexeddb.js';
import { creerBaseEnMemoire } from '../stockage/base-memoire.js';
import { creerEnregistrement } from '../../../client/reprise/regles.js';
import { etatApres } from './aide.js';

test('14. migration 4 : dernière, magasin reprise ; migrations 1 à 3 inchangées', () => {
  assert.deepEqual(validerMigrations(MIGRATIONS), []);
  const derniere = MIGRATIONS[3]; // lot 210 : la migration 5 suit
  assert.deepEqual(derniere, { version: 4, lot: '209', description: 'Reprise', etapes: [{ etape: 'creerMagasin', magasin: 'reprise', cle: 'compte' }] });
  assert.deepEqual(MIGRATIONS.slice(0, 3), [
    { version: 1, lot: '104', description: 'Création de la base', etapes: [] },
    { version: 2, lot: '107', description: 'Paquets de contenu', etapes: [{ etape: 'creerMagasin', magasin: 'contenu', cle: 'type' }] },
    { version: 3, lot: '208', description: 'Progression', etapes: [{ etape: 'creerMagasin', magasin: 'progression', cle: ['compte', 'niveau'] }] },
  ]);
  assert.equal(simulerSchema(MIGRATIONS).magasins.reprise.cle, 'compte');
});

test('15. dépôt : lire, écrire, remplacer, effacer, autre compte intact', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const depot = creerDepotDeReprise({ obtenirBase: async () => base });
  const e = (compte, n) => creerEnregistrement({ compte, etat: etatApres(n), versionContenu: 13, enregistreLe: '2026-12-09T12:00:00.000Z' });
  assert.equal(await depot.lire('local'), null);
  const un = e('local', 1);
  await depot.ecrire(un);
  assert.deepEqual(await depot.lire('local'), un);
  await depot.ecrire(e('autre', 1));
  const deux = e('local', 2);
  await depot.ecrire(deux);
  assert.deepEqual(await depot.lire('local'), deux);
  assert.equal((await base.lireTout('reprise')).length, 2);
  await depot.effacer('local');
  assert.equal(await depot.lire('local'), null);
  await assert.doesNotReject(() => depot.effacer('local'));
  assert.equal((await depot.lire('autre')).compte, 'autre');
});
