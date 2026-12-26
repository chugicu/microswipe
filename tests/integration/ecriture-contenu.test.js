// Test 30 du lot 315 : des outils du téléphone au paquet des internes, avec une réponse perdue. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { attendre, indexDe, monde, Q, QCU } from '../client/mode-test/outils/aide.js';

test('30. leurre corrigé, réponse perdue puis renvoyée : une seule trace, l’interne ne reçoit plus la question', async () => {
  let appels = 0;
  const m = await monde({
    repondre: (action, corps, executer) => {
      appels += 1;
      const reponse = executer(action, corps);
      if (appels === 1) throw Object.assign(new Error('delai'), { code: 'delai' });
      return reponse;
    },
  });
  m.outils.noterQuestion(Q);
  m.outils.ouvrir();
  m.choisir('corriger');
  const saisie = { 'Énoncé': QCU['Énoncé'], Leurres: 'Leurre 1\nLeurre 3' };
  for (let essai = 0; essai < 2; essai += 1) {
    m.t.ecran.surEnregistrer(saisie);
    m.t.dialogues[essai].action.surAppui();
    await attendre();
  }
  assert.equal(m.serveur.historique().length, 2);
  assert.equal(m.serveur.version(), 2);
  assert.ok(!m.serveur.paquet('internes').questions.some((q) => q.ID === Q));
  const attendu = indexDe(m.serveur.paquet('admin'));
  assert.deepEqual(m.modeTest.indexAdmin().questionsParId.get(Q), { ...attendu.questionsParId.get(Q) });
  assert.deepEqual(m.modeTest.indexAdmin().etatDesQuestions, JSON.parse(JSON.stringify(attendu.etatDesQuestions)));
});
