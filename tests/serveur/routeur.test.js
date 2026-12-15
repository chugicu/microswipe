// Tests du routeur du serveur (lot-301.md § 8, tests 4 à 13), sur des doublures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const { decoderMessage, verifierConfiguration, traiterRequete, NOMS_DE_PROPRIETES_REQUISES } = chargerServeur();

const CONFIGURATION = { ENVIRONNEMENT: 'test', ID_DOSSIER_DONNEES: 'd', ID_CONTENU: 'c', ID_JOUEURS: 'j' };

function dependances(surcharge = {}) {
  const appels = { executer: [], session: [], journal: [] };
  const base = {
    lireConfiguration: () => ({ ...CONFIGURATION }),
    actions: {
      publique: { publique: true, executer: (m, c) => { appels.executer.push({ m, c }); return { ok: true, valeur: 1 }; } },
      privee: { executer: (m, c) => { appels.executer.push({ m, c }); return { ok: true }; } },
    },
    verifierSession: (jeton) => { appels.session.push(jeton); return 'compte-A'; },
    journaliserErreur: (contexte, erreur) => appels.journal.push({ contexte, erreur }),
  };
  return { appels, deps: { ...base, ...surcharge } };
}

function enveloppe(action, plus = {}) {
  return JSON.stringify({ action, session: null, ...plus });
}

test('4. decoderMessage : cas invalides → null, message valide décodé', () => {
  for (const mauvais of [undefined, null, '', 'bonjour', '[]', 'null', '12', '{}', '{"action":3}', '{"action":""}', 42]) {
    assert.equal(decoderMessage(mauvais), null, String(mauvais));
  }
  assert.deepEqual(decoderMessage('{"action":"ping","x":1}'), { action: 'ping', x: 1 });
});

test('5. verifierConfiguration : complète, propriété manquante, environnement inconnu', () => {
  assert.equal(verifierConfiguration({ ...CONFIGURATION }), true);
  assert.equal(verifierConfiguration({ ...CONFIGURATION, ENVIRONNEMENT: 'production' }), true);
  for (const nom of ['ENVIRONNEMENT', ...NOMS_DE_PROPRIETES_REQUISES]) {
    const p = { ...CONFIGURATION };
    delete p[nom];
    assert.equal(verifierConfiguration(p), false, nom);
  }
  assert.equal(verifierConfiguration({ ...CONFIGURATION, ENVIRONNEMENT: 'essai' }), false);
  assert.equal(verifierConfiguration({ ...CONFIGURATION, ID_CONTENU: '' }), false);
});

test('6. configuration invalide → configuration_invalide, aucune action exécutée', () => {
  const { appels, deps } = dependances({ lireConfiguration: () => ({}) });
  assert.deepEqual(traiterRequete(enveloppe('publique'), deps), { ok: false, erreur: 'configuration_invalide' });
  assert.equal(appels.executer.length, 0);
});

test('7. action inconnue et noms hérités → action_inconnue', () => {
  const { deps } = dependances();
  for (const nom of ['absente', 'constructor', 'toString', '__proto__']) {
    assert.deepEqual(traiterRequete(enveloppe(nom), deps), { ok: false, erreur: 'action_inconnue' }, nom);
  }
  assert.deepEqual(traiterRequete('bonjour', deps), { ok: false, erreur: 'message_invalide' });
});

test('8. action publique : message décodé, idCompte nul, session jamais vérifiée', () => {
  const { appels, deps } = dependances();
  assert.deepEqual(traiterRequete(enveloppe('publique', { a: 5 }), deps), { ok: true, valeur: 1 });
  assert.equal(appels.executer[0].m.a, 5);
  assert.deepEqual(appels.executer[0].c, { idCompte: null, environnement: 'test' });
  assert.equal(appels.session.length, 0);
});

test('9. action non publique : session vérifiée, idCompte et environnement transmis', () => {
  const { appels, deps } = dependances();
  traiterRequete(enveloppe('privee', { session: 'jeton-fictif-A' }), deps);
  assert.deepEqual(appels.session, ['jeton-fictif-A']);
  assert.deepEqual(appels.executer[0].c, { idCompte: 'compte-A', environnement: 'test' });
});

test('10. verifierSession lève session_invalide → réponse, executer jamais appelée', () => {
  const { appels, deps } = dependances({ verifierSession: () => { throw creerErreur('session_invalide'); } });
  assert.deepEqual(traiterRequete(enveloppe('privee'), deps), { ok: false, erreur: 'session_invalide' });
  assert.equal(appels.executer.length, 0);
});

test('11. executer lève : code conservé, ou erreur_interne sans fuite', () => {
  const { creerErreur: creer } = chargerServeur();
  let { appels, deps } = dependances({ actions: { x: { publique: true, executer: () => { throw creer('occupe'); } } } });
  assert.deepEqual(traiterRequete(enveloppe('x'), deps), { ok: false, erreur: 'occupe' });
  assert.equal(appels.journal.length, 0);
  ({ appels, deps } = dependances({ actions: { x: { publique: true, executer: () => { throw new Error('secret-interne'); } } } }));
  const reponse = traiterRequete(enveloppe('x'), deps);
  assert.deepEqual(reponse, { ok: false, erreur: 'erreur_interne' });
  assert.equal(appels.journal.length, 1);
  assert.ok(!JSON.stringify(reponse).includes('secret-interne'));
});

test('12. executer rend undefined, un texte ou un objet sans ok → erreur_interne', () => {
  for (const rendu of [undefined, 'texte', { valeur: 1 }, { ok: 'oui' }]) {
    const { appels, deps } = dependances({ actions: { x: { publique: true, executer: () => rendu } } });
    assert.deepEqual(traiterRequete(enveloppe('x'), deps), { ok: false, erreur: 'erreur_interne' });
    assert.equal(appels.journal.length, 1);
  }
});

test('13. lireConfiguration lève → erreur_interne, sans exception sortante', () => {
  const { deps } = dependances({ lireConfiguration: () => { throw new Error('panne'); } });
  assert.deepEqual(traiterRequete(enveloppe('publique'), deps), { ok: false, erreur: 'erreur_interne' });
  const { deps: sansJournal } = dependances({ lireConfiguration: () => { throw new Error('panne'); }, journaliserErreur: () => { throw new Error('journal'); } });
  assert.deepEqual(traiterRequete(enveloppe('publique'), sansJournal), { ok: false, erreur: 'erreur_interne' });
});
