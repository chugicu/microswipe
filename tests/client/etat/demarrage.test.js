// Tests 31 à 35 du lot 310 : l'état du serveur appliqué à la vraie progression et au vrai bestiaire. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { especesDeLaQuestion } from '../../../client/bestiaire/regles.js';
import { configDe } from '../bestiaire/aide.js';
import { demarrerEtatDeLInterne, INDEX, laisserFaire, ligneDuServeur, telephone } from './aide.js';

const TROIS = ['NIV-0001', 'NIV-0002', 'NIV-0003'].map((n) => ligneDuServeur(n));
const noeud = (t, id) => t.progression.etatDeLaCarte().mondes.flatMap((m) => m.niveaux).find((n) => n.niveau === id);
const local = (niveau, surcharge) => ({ compte: 'compte-A', ...ligneDuServeur(niveau, surcharge) });

test('31. nouveau téléphone : lignes en mémoire et dans la base, un seul signal, aucune invitation', async () => {
  const t = await telephone();
  await t.recevoir({ progression: TROIS });
  assert.deepEqual(await t.lignes(), TROIS.map((l) => ({ compte: 'compte-A', ...l })));
  assert.equal(t.changements.progression, 1);
  for (const { niveau } of TROIS) assert.deepEqual([noeud(t, niveau).etat, noeud(t, niveau).etoiles], ['reussi', 2]);
  assert.equal(t.invitations, 0);
});

test('32. meilleur des deux', async () => {
  const t = await telephone();
  await t.base.ecrire('progression', local('NIV-0001', { etoiles: 3, meilleurScore: 1, tentatives: 1 }));
  await t.base.ecrire('progression', local('NIV-0002', { etoiles: 1 }));
  const u = await telephone({ base: t.base });
  await u.recevoir({ progression: [ligneDuServeur('NIV-0001', { tentatives: 9 })] });
  assert.deepEqual(await u.lignes(), [local('NIV-0001', { etoiles: 3, meilleurScore: 1, tentatives: 9 }), local('NIV-0002', { etoiles: 1 })]);
  assert.equal(u.changements.progression, 1);
  await u.recevoir({ progression: [ligneDuServeur('NIV-0001', { tentatives: 9 })] });
  assert.equal(u.changements.progression, 1);
});

test('33. pendant une partie : tout attend la libération', async () => {
  const t = await telephone();
  t.libre = false;
  await t.recevoir({ progression: [ligneDuServeur('NIV-0001')], rencontres: ['20:3'] });
  await t.recevoir({ progression: [ligneDuServeur('NIV-0002')], rencontres: ['1:1', '20:3'] });
  assert.deepEqual([t.changements, await t.lignes()], [{ progression: 0, bestiaire: 0 }, []]);
  await t.liberer();
  assert.deepEqual((await t.lignes()).map((l) => l.niveau), ['NIV-0002']);
  assert.deepEqual(await t.niveauxJoues(), ['NIV-0001', 'NIV-0003']);
  assert.deepEqual(t.changements, { progression: 1, bestiaire: 1 });
  await t.liberer();
  assert.deepEqual(t.changements, { progression: 1, bestiaire: 1 });
});

test('34. jeu fictif, autre compte, progression nulle, compte changé pendant l’attente : rien', async () => {
  const t = await telephone();
  t.origine = 'fictif';
  await t.recevoir({ progression: TROIS, rencontres: ['1:1'] });
  t.origine = 'serveur';
  await t.recevoir({ compte: 'compte-B', progression: TROIS, rencontres: ['1:1'] });
  await t.recevoir({ progression: null });
  t.libre = false;
  await t.recevoir({ progression: TROIS, rencontres: ['1:1'] });
  t.compte = 'compte-B';
  await t.liberer();
  assert.deepEqual([t.changements, await t.lignes()], [{ progression: 0, bestiaire: 0 }, []]);
});

test('34 bis. sans synchroniseur (jeu fictif) : rien n’est branché, sans erreur', () => {
  const interdit = () => { throw new Error('ne doit pas être branché'); };
  const etat = demarrerEtatDeLInterne({ synchroniseur: null, surLiberation: interdit, surCarteAuRepos: interdit, ecouterIndex: interdit });
  assert.doesNotThrow(() => etat.arreter());
});

test('34 ter. lignes et rencontres mal formées : ignorées, comptées une fois', async (c) => {
  const avertis = c.mock.method(console, 'warn', () => {});
  const t = await telephone();
  await t.recevoir({ progression: [ligneDuServeur('NIV-0001'), { niveau: 'x' }], rencontres: ['1:1', 'abc'] });
  await t.changerDIndex(INDEX);
  assert.deepEqual(avertis.mock.calls.map((a) => a.arguments.at(-1)), [1, 1]);
  assert.equal((await t.lignes()).length, 1);
});

test('35. bestiaire : rencontres gardées jusqu’à l’index, niveaux joués compris, un seul signal', async () => {
  const t = await telephone({ index: null });
  // Q-000010 ne donne aucune espèce : son niveau compte quand même.
  const sansEspece = 'Q-000010';
  assert.deepEqual(especesDeLaQuestion({ idQuestion: sansEspece, index: INDEX, config: configDe(INDEX) }), []);
  await t.recevoir({ rencontres: ['20:3', '1:1', '10:3', '13:6', '999:2'] });
  assert.deepEqual([t.changements.bestiaire, await t.especes(), await t.niveauxJoues()], [0, [], null]);
  await t.changerDIndex(INDEX);
  assert.equal(t.changements.bestiaire, 1);
  const especes = await t.especes();
  const attendues = new Map();
  for (const [question, niveau] of [['Q-000020', 'NIV-0003'], ['Q-000001', 'NIV-0001'], ['Q-000013', 'NIV-0006']]) {
    for (const { espece, rang } of especesDeLaQuestion({ idQuestion: question, index: INDEX, config: configDe(INDEX) })) attendues.set(espece, [...(attendues.get(espece) ?? []), { question, niveau, rang }]);
  }
  assert.ok(attendues.size > 0);
  assert.deepEqual(new Map(especes.map((l) => [l.espece, l.rencontres])), new Map([...attendues].sort()));
  assert.ok(especes.every((l) => l.rencontreeLe === '2027-01-12T14:00:00.000Z' && l.compte === 'compte-A'));
  assert.deepEqual(await t.niveauxJoues(), ['NIV-0001', 'NIV-0002', 'NIV-0003', 'NIV-0006']);

  await t.recevoir({ rencontres: ['20:3', '1:1'] });
  assert.equal(t.changements.bestiaire, 1);
  assert.deepEqual(await t.especes(), especes);
  // Une rencontre sans espèce suffit à garder le niveau, et à signaler.
  const u = await telephone();
  await u.recevoir({ rencontres: ['10:3'] });
  assert.deepEqual([u.changements.bestiaire, await u.especes(), await u.niveauxJoues()], [1, [], ['NIV-0003']]);
  await laisserFaire();
});
