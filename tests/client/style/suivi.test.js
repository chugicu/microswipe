// Tests 3 à 7 du lot 216 : suivi de la préférence, sur la base en mémoire avec les vraies migrations et le vrai dépôt.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { definirStyleDesDessins, styleDesDessins } from '../../../client/design/style-des-dessins.js';
import { MIGRATIONS } from '../../../client/stockage/migrations.js';
import { creerSuiviDuStyle } from '../../../client/style/suivi.js';
import { creerDepotDesPreferences } from '../../../client/vibration/depot-indexeddb.js';
import { creerBaseEnMemoire } from '../stockage/base-memoire.js';

const MAINTENANT = () => '2026-12-22T10:00:00.000Z';
const CLE = 'style-des-dessins';
const ligne = (style) => ({ cle: CLE, style, modifieeLe: MAINTENANT() });

beforeEach(() => definirStyleDesDessins('cartoon'));

// Le vrai dépôt, dont on compte les écritures et dont on peut faire échouer les premières.
async function creerDepot({ echecs = 0 } = {}) {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const vrai = creerDepotDesPreferences({ obtenirBase: async () => base });
  const depot = {
    essais: 0,
    lire: (cle) => vrai.lire(cle),
    async ecrire(l) {
      depot.essais += 1;
      if (depot.essais <= echecs) throw new Error('ecriture');
      await vrai.ecrire(l);
    },
  };
  return { depot, vrai };
}
const suivre = (depot) => creerSuiviDuStyle({ depot, maintenant: MAINTENANT });

function espionnerLesErreurs(t) {
  const espion = t.mock.method(console, 'error', () => {});
  return () => espion.mock.callCount();
}

test('3. dépôt vide → cartoon, rien d’écrit ; ligne « serieux » → sérieux', async () => {
  const { depot, vrai } = await creerDepot();
  await suivre(depot).pret;
  assert.equal(styleDesDessins(), 'cartoon');
  assert.equal(depot.essais, 0);
  await vrai.ecrire(ligne('serieux'));
  await suivre(depot).pret;
  assert.equal(styleDesDessins(), 'serieux');
});

test('4. choisir : tout de suite en mémoire, puis dans le dépôt ; le style en cours ne s’écrit pas', async () => {
  const { depot, vrai } = await creerDepot();
  const suivi = suivre(depot);
  await suivi.pret;
  suivi.choisir('cartoon');
  await suivi.termine();
  assert.equal(depot.essais, 0);
  suivi.choisir('serieux');
  assert.equal(styleDesDessins(), 'serieux');
  await suivi.termine();
  assert.deepEqual(await vrai.lire(CLE), ligne('serieux'));
  definirStyleDesDessins('cartoon');
  await suivre(depot).pret;
  assert.equal(styleDesDessins(), 'serieux');
  // Deux choix rapides : le dernier reste dans le dépôt.
  suivi.choisir('cartoon');
  suivi.choisir('serieux');
  suivi.choisir('cartoon');
  await suivi.termine();
  assert.deepEqual(await vrai.lire(CLE), ligne('cartoon'));
});

test('5. un choix fait avant la fin de la lecture le garde', async () => {
  const { depot, vrai } = await creerDepot();
  let rendre;
  const lente = { ...depot, ecrire: depot.ecrire, lire: () => new Promise((r) => { rendre = r; }) };
  const suivi = suivre(lente);
  suivi.choisir('serieux');
  rendre(ligne('cartoon'));
  await suivi.termine();
  assert.equal(styleDesDessins(), 'serieux');
  assert.deepEqual(await vrai.lire(CLE), ligne('serieux'));
});

test('6. lecture ou écriture en échec', async (t) => {
  const erreurs = espionnerLesErreurs(t);
  await suivre({ lire: async () => { throw new Error('lecture'); }, ecrire: async () => {} }).pret;
  assert.equal(styleDesDessins(), 'cartoon');
  assert.equal(erreurs(), 1);

  const une = await creerDepot({ echecs: 1 });
  const suivi = suivre(une.depot);
  suivi.choisir('serieux');
  await suivi.termine();
  assert.equal(une.depot.essais, 2);
  assert.deepEqual(await une.vrai.lire(CLE), ligne('serieux'));
  assert.equal(erreurs(), 1);

  definirStyleDesDessins('cartoon');
  const deux = await creerDepot({ echecs: 2 });
  const autre = suivre(deux.depot);
  autre.choisir('serieux');
  await autre.termine();
  assert.equal(deux.depot.essais, 2);
  assert.equal(await deux.vrai.lire(CLE), undefined);
  assert.equal(styleDesDessins(), 'serieux');
  assert.equal(erreurs(), 2);
});

test('7. les autres lignes de `preferences` restent intactes', async () => {
  const { depot, vrai } = await creerDepot();
  const autres = [{ cle: 'vibration', active: false, modifieeLe: MAINTENANT() }, { cle: 'session-expiree', actif: true }];
  for (const l of autres) await vrai.ecrire(l);
  const suivi = suivre(depot);
  suivi.choisir('serieux');
  await suivi.termine();
  for (const l of autres) assert.deepEqual(await vrai.lire(l.cle), l);
});
