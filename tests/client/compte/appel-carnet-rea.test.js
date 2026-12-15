// Tests 6 à 8 du lot 303 : module d'appel de Carnet Réa, avec un faux fetch et une fausse minuterie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerAppelCarnetRea } from '../../../client/reseau/appel-carnet-rea.js';

function monter({ adresse = 'https://carnet.exemple/exec', reponse = { ok: true }, fetchPerso } = {}) {
  const etat = { requetes: [], minuteries: [], arretees: [] };
  const fetch = fetchPerso
    ? (url, init) => { etat.requetes.push({ url, init }); return fetchPerso(url, init, etat); }
    : async (url, init) => { etat.requetes.push({ url, init }); return { text: async () => (typeof reponse === 'string' ? reponse : JSON.stringify(reponse)) }; };
  const appeler = creerAppelCarnetRea({
    adresse, fetch,
    demarrerMinuterie: (fn, ms) => { etat.minuteries.push({ fn, ms }); return etat.minuteries.length; },
    arreterMinuterie: (j) => etat.arretees.push(j),
  });
  return { appeler, etat };
}

const rejet = async (p) => { try { await p; } catch (e) { return e; } return null; };

test('6. requête : adresse, méthode, en-tête, redirect, corps égal à la requête, aucune session ajoutée', async () => {
  const { appeler, etat } = monter();
  const requete = { a: 'sync', token: 'jeton-fictif-A', since: 1 };
  await appeler(requete);
  const { url, init } = etat.requetes[0];
  assert.equal(url, 'https://carnet.exemple/exec');
  assert.equal(init.method, 'POST');
  assert.equal(init.headers['Content-Type'], 'text/plain;charset=utf-8');
  assert.equal(init.redirect, 'follow');
  assert.deepEqual(JSON.parse(init.body), requete);
  assert.ok(!('session' in JSON.parse(init.body)));
  assert.equal(etat.minuteries[0].ms, 30000);
  await appeler(requete, { delaiMaxMs: 15000 });
  assert.equal(etat.minuteries[1].ms, 15000);
});

test('7. rejets adresse_absente, reseau, delai, reponse_illisible ; réponses ok vrai et faux résolues', async () => {
  const sans = monter({ adresse: '' });
  assert.equal((await rejet(sans.appeler({ a: 'x' }))).code, 'adresse_absente');
  assert.equal(sans.etat.requetes.length, 0);
  const coupe = monter({ fetchPerso: async () => { throw new Error('hors ligne'); } });
  assert.equal((await rejet(coupe.appeler({ a: 'x' }))).code, 'reseau');
  const lent = monter({ fetchPerso: (url, init, etat) => new Promise((_, rejeter) => { init.signal.addEventListener('abort', () => rejeter(new Error('abandon'))); setImmediate(() => etat.minuteries[0].fn()); }) });
  assert.equal((await rejet(lent.appeler({ a: 'x' }))).code, 'delai');
  for (const mauvaise of ['pas du json', '[]', 'null', '{"ok":"oui"}', '{}']) {
    assert.equal((await rejet(monter({ reponse: mauvaise }).appeler({ a: 'x' }))).code, 'reponse_illisible', mauvaise);
  }
  assert.deepEqual(await monter({ reponse: { ok: true, v: 1 } }).appeler({ a: 'x' }), { ok: true, v: 1 });
  assert.deepEqual(await monter({ reponse: { ok: false, err: 'auth' } }).appeler({ a: 'x' }), { ok: false, err: 'auth' });
  assert.equal(coupe.etat.arretees.length, 1);
});

test('8. rien dans la console ni dans un stockage, même en cas d\'erreur', async () => {
  const interdit = () => { throw new Error('appel interdit'); };
  const sauve = { log: console.log, error: console.error, warn: console.warn, info: console.info, ls: globalThis.localStorage, ss: globalThis.sessionStorage };
  console.log = console.error = console.warn = console.info = interdit;
  const stockage = { getItem: interdit, setItem: interdit, removeItem: interdit };
  Object.defineProperty(globalThis, 'localStorage', { value: stockage, configurable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: stockage, configurable: true });
  try {
    for (const m of [monter({ reponse: { ok: true } }), monter({ reponse: 'illisible' }), monter({ fetchPerso: async () => { throw new Error('x'); } })]) {
      await rejet(m.appeler({ a: 'login', username: 'prenom.a', password: 'mot-de-passe-fictif' }));
    }
  } finally {
    Object.assign(console, { log: sauve.log, error: sauve.error, warn: sauve.warn, info: sauve.info });
    for (const [nom, v] of [['localStorage', sauve.ls], ['sessionStorage', sauve.ss]]) {
      if (v === undefined) delete globalThis[nom]; else Object.defineProperty(globalThis, nom, { value: v, configurable: true });
    }
  }
});
