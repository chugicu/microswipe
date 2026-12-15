// Tests du module d'appel du serveur (lot-301.md § 8, tests 28 à 36), avec un faux fetch et une fausse minuterie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerAppelServeur, DELAI_MAX_PAR_DEFAUT_MS } from '../../client/reseau/appel-serveur.js';

function monter({ adresse = 'https://serveur.exemple/exec', session = null, reponse = { ok: true }, fetchPerso } = {}) {
  const etat = { requetes: [], minuteries: [], arretees: [] };
  const fetch = fetchPerso
    ? (url, init) => { etat.requetes.push({ url, init }); return fetchPerso(url, init, etat); }
    : async (url, init) => {
      etat.requetes.push({ url, init });
      return { text: async () => (typeof reponse === 'string' ? reponse : JSON.stringify(reponse)) };
    };
  const appeler = creerAppelServeur({
    adresse,
    fetch,
    fournirSession: () => session,
    demarrerMinuterie: (fn, ms) => { etat.minuteries.push({ fn, ms }); return etat.minuteries.length; },
    arreterMinuterie: (jeton) => etat.arretees.push(jeton),
  });
  return { appeler, etat };
}

async function rejet(promesse) {
  try {
    await promesse;
  } catch (erreur) {
    return erreur;
  }
  return null;
}

test('28. requête : méthode, en-tête, redirect, corps', async () => {
  const { appeler, etat } = monter();
  await appeler('ping', { a: 1 });
  const { url, init } = etat.requetes[0];
  assert.equal(url, 'https://serveur.exemple/exec');
  assert.equal(init.method, 'POST');
  assert.equal(init.headers['Content-Type'], 'text/plain;charset=utf-8');
  assert.equal(init.redirect, 'follow');
  assert.deepEqual(JSON.parse(init.body), { a: 1, action: 'ping', session: null });
});

test('29. action et session de l\'enveloppe l\'emportent sur le corps', async () => {
  const { appeler, etat } = monter({ session: 'jeton-fictif-A' });
  await appeler('ping', { action: 'autre', session: 'pirate' });
  assert.deepEqual(JSON.parse(etat.requetes[0].init.body), { action: 'ping', session: 'jeton-fictif-A' });
});

test('30. session nulle ou jeton du fournisseur', async () => {
  let m = monter();
  await m.appeler('ping');
  assert.equal(JSON.parse(m.etat.requetes[0].init.body).session, null);
  m = monter({ session: 'jeton-fictif-A' });
  await m.appeler('ping');
  assert.equal(JSON.parse(m.etat.requetes[0].init.body).session, 'jeton-fictif-A');
});

test('31. ok vrai ou faux : promesse résolue telle quelle', async () => {
  assert.deepEqual(await monter({ reponse: { ok: true, v: 1 } }).appeler('ping'), { ok: true, v: 1 });
  assert.deepEqual(await monter({ reponse: { ok: false, erreur: 'x' } }).appeler('ping'), { ok: false, erreur: 'x' });
});

test('32. fetch rejette → reseau', async () => {
  const { appeler } = monter({ fetchPerso: async () => { throw new TypeError('hors ligne'); } });
  const erreur = await rejet(appeler('ping'));
  assert.equal(erreur.code, 'reseau');
  assert.equal(erreur.message, 'reseau');
});

test('33. délai dépassé → delai, signal d\'abandon déclenché', async () => {
  const { appeler, etat } = monter({
    fetchPerso: (url, init) => new Promise((resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(new DOMException('abandon', 'AbortError')));
    }),
  });
  const promesse = appeler('ping');
  await Promise.resolve();
  etat.minuteries[0].fn();
  const erreur = await rejet(promesse);
  assert.equal(erreur.code, 'delai');
  assert.equal(etat.requetes[0].init.signal.aborted, true);
});

test('34. réponse non JSON ou sans ok booléen → reponse_illisible', async () => {
  for (const reponse of ['<html>', '{"ok":"oui"}', '{"v":1}', '[]', 'null']) {
    const erreur = await rejet(monter({ reponse }).appeler('ping'));
    assert.equal(erreur.code, 'reponse_illisible', reponse);
  }
});

test('35. adresse vide → adresse_absente, fetch jamais appelé', async () => {
  const { appeler, etat } = monter({ adresse: '' });
  const erreur = await rejet(appeler('ping'));
  assert.equal(erreur.code, 'adresse_absente');
  assert.equal(etat.requetes.length, 0);
});

test('36. délai par défaut, délai choisi, minuterie arrêtée', async () => {
  let m = monter();
  await m.appeler('ping');
  assert.equal(DELAI_MAX_PAR_DEFAUT_MS, 30000);
  assert.equal(m.etat.minuteries[0].ms, 30000);
  assert.deepEqual(m.etat.arretees, [1]);
  m = monter();
  await m.appeler('ping', {}, { delaiMaxMs: 45000 });
  assert.equal(m.etat.minuteries[0].ms, 45000);
});

test('9 (lot 303). session_invalide : surSessionInvalide appelée une fois, la promesse est résolue ; autre erreur : non appelée ; fn qui lève : résolue quand même', async () => {
  let appels = 0;
  const monterAvec = (reponse, fn) => creerAppelServeur({
    adresse: 'https://serveur.exemple/exec',
    fetch: async () => ({ text: async () => JSON.stringify(reponse) }),
    fournirSession: () => 'jeton-fictif-A',
    demarrerMinuterie: () => 1,
    arreterMinuterie: () => {},
    surSessionInvalide: fn,
  });
  const invalide = { ok: false, erreur: 'session_invalide' };
  assert.deepEqual(await monterAvec(invalide, () => { appels += 1; })('profil'), invalide);
  assert.equal(appels, 1);
  assert.deepEqual(await monterAvec({ ok: false, erreur: 'occupe' }, () => { appels += 1; })('profil'), { ok: false, erreur: 'occupe' });
  assert.deepEqual(await monterAvec({ ok: true, erreur: 'session_invalide' }, () => { appels += 1; })('profil'), { ok: true, erreur: 'session_invalide' });
  assert.equal(appels, 1);
  const sauve = console.error;
  console.error = () => {};
  try {
    assert.deepEqual(await monterAvec(invalide, () => { throw new Error('boum'); })('profil'), invalide);
  } finally {
    console.error = sauve;
  }
});
