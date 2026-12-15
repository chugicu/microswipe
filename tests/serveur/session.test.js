// Tests de verifierSessionAvec et du routeur avec la session (lot-302.md § 8, tests 7 à 18), sur des doublures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const { verifierSessionAvec, traiterRequete, creerErreur, DUREE_CACHE_SESSION_S } = chargerServeur();

const JETON = 'jeton-fictif-A'.padEnd(45, '0');
const EMPREINTE = 'empreinte-de-' + JETON;
const MAINTENANT = '2026-12-01T00:00:00.000Z';

function monter(surcharge = {}) {
  const appels = [];
  const cache = {};
  const ecritsEnCache = [];
  const note = (nom, rendu) => (...args) => { appels.push(nom); return typeof rendu === 'function' ? rendu(...args) : rendu; };
  const utilisateurs = [{ numero: 2, valeurs: { id: 'compte-A', del: '0', actif: '1', anon: '0' } }];
  const deps = {
    empreinteDuJeton: note('empreinteDuJeton', (j) => 'empreinte-de-' + j),
    memoire: {},
    lireCache: note('lireCache', (cle) => (cle in cache ? cache[cle] : null)),
    ecrireCache: note('ecrireCache', (cle, valeur, duree) => { cache[cle] = valeur; ecritsEnCache.push({ cle, valeur, duree }); }),
    lirePropriete: note('lirePropriete', 'carnet-fictif'),
    ongletExiste: note('ongletExiste', true),
    trouverLigne: note('trouverLigne', (id, onglet) => (onglet === 'Sessions'
      ? { numero: 2, valeurs: { uid: 'compte-A', 'dernière activité': String(Date.parse(MAINTENANT)) } }
      : null)),
    lireColonnes: note('lireColonnes', utilisateurs),
    maintenant: () => MAINTENANT,
    journaliserErreur: note('journaliserErreur', null),
    ...surcharge,
  };
  return { deps, appels, cache, ecritsEnCache, utilisateurs };
}
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const lectures = (appels) => appels.filter((a) => ['ongletExiste', 'trouverLigne', 'lireColonnes'].includes(a));

test('7. session valide : rendue, en cache 300 s, sans le jeton', () => {
  // Empreinte indépendante du jeton, pour pouvoir vérifier que le jeton n'est écrit nulle part.
  const { deps, ecritsEnCache } = monter({ empreinteDuJeton: () => 'empreinte-A' });
  assert.equal(verifierSessionAvec(JETON, deps), 'compte-A');
  assert.deepEqual(ecritsEnCache, [{ cle: 'session:empreinte-A', valeur: 'compte-A', duree: 300 }]);
  assert.equal(DUREE_CACHE_SESSION_S, 300);
  for (const { cle, valeur } of ecritsEnCache) {
    assert.equal(cle.includes(JETON), false);
    assert.equal(valeur.includes(JETON), false);
  }
});

test('8. second appel dans la même exécution : aucune lecture, aucun cache', () => {
  const { deps, appels } = monter();
  verifierSessionAvec(JETON, deps);
  appels.length = 0;
  assert.equal(verifierSessionAvec(JETON, deps), 'compte-A');
  assert.deepEqual(appels.filter((a) => a !== 'empreinteDuJeton'), []);
});

test('9. nouvelle exécution avec cache rempli : aucune lecture du fichier de comptes', () => {
  const { deps, appels, cache } = monter();
  cache['session:' + EMPREINTE] = 'compte-A';
  assert.equal(verifierSessionAvec(JETON, deps), 'compte-A');
  assert.deepEqual(lectures(appels), []);
});

test('10. jeton mal formé : aucune dépendance appelée', () => {
  const { deps, appels } = monter();
  for (const jeton of [null, 'court', 'a'.repeat(201), 12]) {
    assert.equal(code(() => verifierSessionAvec(jeton, deps)), 'session_invalide');
  }
  assert.deepEqual(appels, []);
});

test('11. empreinte absente : session_invalide, rien d\'autre lu, rien en cache', () => {
  const { deps, appels, ecritsEnCache } = monter({ trouverLigne: () => null });
  assert.equal(code(() => verifierSessionAvec(JETON, deps)), 'session_invalide');
  assert.equal(appels.includes('lireColonnes'), false);
  assert.deepEqual(ecritsEnCache, []);
});

test('12. onglet Sessions absent : session_invalide', () => {
  const { deps } = monter({ ongletExiste: () => false });
  assert.equal(code(() => verifierSessionAvec(JETON, deps)), 'session_invalide');
});

test('13. colonne_introuvable → comptes_indisponibles, journalisée une fois, rien en cache', () => {
  const { deps, appels, ecritsEnCache } = monter({ lireColonnes: () => { throw creerErreur('colonne_introuvable'); } });
  assert.equal(code(() => verifierSessionAvec(JETON, deps)), 'comptes_indisponibles');
  assert.equal(appels.filter((a) => a === 'journaliserErreur').length, 1);
  assert.deepEqual(ecritsEnCache, []);
});

test('14. erreur sans code → comptes_indisponibles', () => {
  const { deps } = monter({ trouverLigne: () => { throw new Error('panne'); } });
  assert.equal(code(() => verifierSessionAvec(JETON, deps)), 'comptes_indisponibles');
});

test('15. ID_CARNET_REA absente → configuration_invalide', () => {
  const { deps } = monter({ lirePropriete: () => null });
  assert.equal(code(() => verifierSessionAvec(JETON, deps)), 'configuration_invalide');
});

test('16. cache en panne : la vérification continue, et l\'ID compte est rendu', () => {
  const lecturePanne = monter({ lireCache: () => { throw new Error('cache'); } });
  assert.equal(verifierSessionAvec(JETON, lecturePanne.deps), 'compte-A');
  assert.ok(lectures(lecturePanne.appels).length > 0);
  const ecriturePanne = monter({ ecrireCache: () => { throw new Error('cache'); } });
  assert.equal(verifierSessionAvec(JETON, ecriturePanne.deps), 'compte-A');
});

test('17. compte inactif : session_invalide, rien en cache', () => {
  const m = monter();
  m.utilisateurs[0].valeurs.actif = '0';
  assert.equal(code(() => verifierSessionAvec(JETON, m.deps)), 'session_invalide');
  assert.deepEqual(m.ecritsEnCache, []);
});

test('18. avec le routeur du lot 301', () => {
  const executees = [];
  const construire = (surcharge) => {
    const { deps } = monter(surcharge);
    return {
      lireConfiguration: () => ({ ENVIRONNEMENT: 'test', ID_DOSSIER_DONNEES: 'd', ID_CONTENU: 'c', ID_JOUEURS: 'j' }),
      actions: { privee: { executer: (m, c) => { executees.push(c.idCompte); return { ok: true }; } } },
      verifierSession: (jeton) => verifierSessionAvec(jeton, deps),
      journaliserErreur: () => {},
    };
  };
  const message = JSON.stringify({ action: 'privee', session: JETON });
  assert.deepEqual(traiterRequete(message, construire({})), { ok: true });
  assert.deepEqual(executees, ['compte-A']);
  executees.length = 0;
  assert.deepEqual(traiterRequete(message, construire({ trouverLigne: () => null })), { ok: false, erreur: 'session_invalide' });
  assert.deepEqual(traiterRequete(message, construire({ lireColonnes: () => { throw new Error('x'); } })), { ok: false, erreur: 'comptes_indisponibles' });
  assert.deepEqual(executees, []);
});
