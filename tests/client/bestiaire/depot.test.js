// Tests 18 et 19 du lot 210 : migration 5 et dépôt du bestiaire, sur la base en mémoire avec les vraies migrations. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MIGRATIONS } from '../../../client/stockage/migrations.js';
import { simulerSchema, validerMigrations } from '../../../client/stockage/regles.js';
import { creerDepotDuBestiaire } from '../../../client/bestiaire/depot-indexeddb.js';
import { creerBaseEnMemoire } from '../stockage/base-memoire.js';
import { ligneBestiaire } from './aide.js';

test('18. migration 5 : dernière, magasins bestiaire et bestiaire-niveaux ; migrations 1 à 4 inchangées', () => {
  assert.deepEqual(validerMigrations(MIGRATIONS), []);
  assert.equal(MIGRATIONS.length, 7); // lot 309 : migration 7 ; lot 215 : migration 6
  assert.deepEqual(MIGRATIONS[4], { version: 5, lot: '210', description: 'Bestiaire', etapes: [
    { etape: 'creerMagasin', magasin: 'bestiaire', cle: ['compte', 'espece'] },
    { etape: 'creerMagasin', magasin: 'bestiaire-niveaux', cle: 'compte' },
  ] });
  assert.deepEqual(MIGRATIONS.slice(0, 4), [
    { version: 1, lot: '104', description: 'Création de la base', etapes: [] },
    { version: 2, lot: '107', description: 'Paquets de contenu', etapes: [{ etape: 'creerMagasin', magasin: 'contenu', cle: 'type' }] },
    { version: 3, lot: '208', description: 'Progression', etapes: [{ etape: 'creerMagasin', magasin: 'progression', cle: ['compte', 'niveau'] }] },
    { version: 4, lot: '209', description: 'Reprise', etapes: [{ etape: 'creerMagasin', magasin: 'reprise', cle: 'compte' }] },
  ]);
  const schema = simulerSchema(MIGRATIONS);
  assert.deepEqual(schema.magasins.bestiaire.cle, ['compte', 'espece']);
  assert.equal(schema.magasins['bestiaire-niveaux'].cle, 'compte');
});

test('19. dépôt : lire, écrire, remplacer ; autre compte intact', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const depot = creerDepotDuBestiaire({ obtenirBase: async () => base });
  assert.deepEqual(await depot.lireDuCompte('local'), []);
  assert.equal(await depot.lireNiveaux('local'), null);
  const autre = { ...ligneBestiaire('EF-01', ['Q-000001', 'NIV-0001']), compte: 'autre' };
  await depot.ecrire(autre);
  await depot.ecrireNiveaux({ compte: 'autre', niveaux: ['NIV-0002'] });
  const un = ligneBestiaire('EF-01', ['Q-000001', 'NIV-0001']);
  await depot.ecrire(un);
  assert.deepEqual(await depot.lireDuCompte('local'), [un]);
  const deux = ligneBestiaire('EF-01', ['Q-000001', 'NIV-0001'], ['Q-000020', 'NIV-0003']);
  await depot.ecrire(deux);
  await depot.ecrire(ligneBestiaire('EF-02', ['Q-000002', 'NIV-0001']));
  const lues = await depot.lireDuCompte('local');
  assert.equal(lues.length, 2);
  assert.deepEqual(lues.find((l) => l.espece === 'EF-01'), deux);
  const niveaux = { compte: 'local', niveaux: ['NIV-0001', 'NIV-0003'] };
  await depot.ecrireNiveaux(niveaux);
  assert.deepEqual(await depot.lireNiveaux('local'), niveaux);
  await depot.ecrireNiveaux({ compte: 'local', niveaux: ['NIV-0001'] });
  assert.deepEqual(await depot.lireNiveaux('local'), { compte: 'local', niveaux: ['NIV-0001'] });
  // L'autre compte n'est ni lu ni touché.
  assert.deepEqual(await depot.lireDuCompte('autre'), [autre]);
  assert.deepEqual(await depot.lireNiveaux('autre'), { compte: 'autre', niveaux: ['NIV-0002'] });
  assert.equal((await base.lireTout('bestiaire')).length, 3);
});
