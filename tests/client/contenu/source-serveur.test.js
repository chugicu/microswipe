// Test 7 du lot 307 : la source du serveur appelle l'action « contenu » et rend la réponse telle quelle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerSourceServeur } from '../../../client/contenu/source-serveur.js';

test('7. creerSourceServeur', async () => {
  const appels = [];
  let reponse = { ok: true, aJour: true, versionContenu: 3 };
  const source = creerSourceServeur({ appelerServeur: async (...arguments_) => { appels.push(arguments_); return reponse; } });
  for (const type of ['internes', 'admin']) {
    for (const versionLocale of [null, 5]) {
      assert.equal(await source(type, versionLocale), reponse);
    }
  }
  assert.deepEqual(appels[0], ['contenu', { paquet: 'internes', versionLocale: null }, { delaiMaxMs: 60000 }]);
  assert.deepEqual(appels[3], ['contenu', { paquet: 'admin', versionLocale: 5 }, { delaiMaxMs: 60000 }]);
  reponse = { ok: false, erreur: 'droit_refuse' };
  assert.deepEqual(await source('admin', null), { ok: false, erreur: 'droit_refuse' });
  const rejetee = creerSourceServeur({ appelerServeur: async () => { throw Object.assign(new Error('reseau'), { code: 'reseau' }); } });
  await assert.rejects(rejetee('internes', null), (e) => e.code === 'reseau');
});
