// Test 26 du lot 311 : réponses et signalements mêlés, du synchroniseur du téléphone à `traiterSynchronisation`, avec une coupure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evenement, monde } from '../client/sync/aide.js';
import { mondeDesSignalements } from '../serveur/aide-signalements.js';

test('26. 20 réponses, 2 signalements, coupure après l’écriture du premier paquet', async () => {
  const serveur = mondeDesSignalements();
  let appels = 0;
  const m = await monde({
    appelerServeur: async (action, corps) => {
      appels += 1;
      const reponse = serveur.traiter(JSON.parse(JSON.stringify({ ...corps, action, session: 'jeton' })));
      if (appels === 1) throw new Error('reseau');
      return JSON.parse(JSON.stringify(reponse));
    },
  });
  for (let i = 0; i < 20; i += 1) {
    await m.s.mettreEnFile(evenement({ question: `Q-00000${(i % 5) + 1}` }));
    if (i === 6 || i === 13) await m.s.mettreSignalementEnFile({ question: 'Q-000002', message: `Message ${i === 6 ? 'A' : 'B'}`, reponseProposee: 'Réponse A' });
  }
  assert.deepEqual(await m.s.synchroniser(), { etat: 'echec' });
  assert.deepEqual(await m.plans[0].fn(), { etat: 'ok' });
  assert.deepEqual([serveur.etat.journal.length, new Set(serveur.etat.journal.map((l) => l[0])).size], [20, 20]);
  assert.deepEqual(serveur.etat.onglet.lignes.map((l) => [l[0], l[7]]), [['SIG-0001', 'Message A'], ['SIG-0002', 'Message B']]);
  assert.equal((await m.depot.lireFile('compte-A')).length, 0);
});
