// Tests 10 à 14 du lot 303 : session, connexion, déconnexion, perte, session partagée. Doublures partout : aucun réseau, aucun stockage réel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerSession } from '../../../client/compte/session.js';
import { ecouterLaSessionPartagee } from '../../../client/compte/session-partagee.js';
import { disableUnlock, touchUnlock } from '../../../client/compte/unlock.js';
import { lireSessionPartagee } from '../../../client/compte/regles.js';
import { JETON_A, MOT_DE_PASSE, UTILISATEUR_A, carnetReaFictif, pageFictive, rejetReseau, reponseDeConnexion, stockageEnMemoire } from './aide.js';

// Monte une session sur un stockage en mémoire ; unlock.js lit le même stockage (global).
function monter({ reponses = () => reponseDeConnexion(), valeurs = {} } = {}) {
  const stockage = stockageEnMemoire(valeurs);
  globalThis.localStorage = stockage;
  const page = pageFictive();
  const carnet = carnetReaFictif(reponses);
  const lire = () => lireSessionPartagee(stockage.getItem('cr:session'));
  const ecrire = (jeton, utilisateur) => stockage.setItem('cr:session', JSON.stringify({ token: jeton, user: utilisateur }));
  const effacer = () => { stockage.removeItem('cr:session'); stockage.removeItem('cr:unlockAsked'); };
  const session = creerSession({
    appelerCarnetRea: carnet.appeler, lire, ecrire, effacer, ecouter: (fn) => ecouterLaSessionPartagee(fn, page), touchUnlock, disableUnlock,
  });
  return { session, stockage, page, carnet };
}

const SESSION_TEXTE = JSON.stringify({ token: JETON_A, user: UTILISATEUR_A });

test('10. restaurer : le compte courant est celui de la session partagée, sessionPrete résolue, aucun appel réseau', async () => {
  const { session, carnet } = monter({ valeurs: { 'cr:session': SESSION_TEXTE } });
  assert.equal(session.compteCourant(), null);
  session.restaurer();
  assert.equal(session.compteCourant(), 'compte-A');
  assert.equal(session.sessionCourante().jeton, JETON_A);
  await session.sessionPrete();
  assert.equal(carnet.requetes.length, 0);
  const { session: vide } = monter();
  assert.equal(vide.restaurer(), null);
  assert.equal(vide.compteCourant(), null);
});

test('11. connecter : requête login, session écrite à la forme exacte, cr:unlockAt, événement, jamais le mot de passe en stockage ; échecs', async () => {
  const { session, stockage, carnet } = monter();
  const vus = [];
  session.evenements.addEventListener('connexion', () => vus.push('connexion'));
  await session.connecter('  Prenom.A ', MOT_DE_PASSE);
  assert.deepEqual(carnet.requetes[0].requete, { a: 'login', username: 'prenom.a', password: MOT_DE_PASSE });
  assert.equal(stockage.getItem('cr:session'), `{"token":"${JETON_A}","user":${JSON.stringify(UTILISATEUR_A)}}`);
  assert.ok(Math.abs(Number(stockage.getItem('cr:unlockAt')) - Date.now()) < 5000);
  assert.deepEqual(vus, ['connexion']);
  assert.equal(session.compteCourant(), 'compte-A');
  await session.sessionPrete();
  assert.ok(!stockage.valeurs().some((v) => v.includes(MOT_DE_PASSE)));

  const rejet = async (p) => { try { await p; } catch (e) { return e.message; } return null; };
  assert.equal(await rejet(monter({ reponses: () => ({ ok: false, err: 'Identifiant ou mot de passe incorrect.' }) }).session.connecter('a', 'b')), 'Identifiant ou mot de passe incorrect.');
  assert.equal(await rejet(monter({ reponses: () => ({ ok: false }) }).session.connecter('a', 'b')), 'Connexion impossible.');
  assert.equal(await rejet(monter({ reponses: () => rejetReseau('reseau') }).session.connecter('a', 'b')), 'Pas de connexion au serveur. Vérifie ton réseau puis réessaie.');
  assert.equal(await rejet(monter({ reponses: () => rejetReseau('delai') }).session.connecter('a', 'b')), 'Pas de connexion au serveur. Vérifie ton réseau puis réessaie.');
  const echec = monter({ reponses: () => ({ ok: false, err: 'x' }) });
  await rejet(echec.session.connecter('a', 'b'));
  assert.equal(echec.stockage.getItem('cr:session'), null);
  assert.equal(echec.session.compteCourant(), null);
});

test('12. mustChange : mot de passe provisoire, sessionPrete en attente ; chpw puis résolue', async () => {
  const { session, carnet } = monter({ reponses: (r) => (r.a === 'login' ? reponseDeConnexion({ mustChange: true }) : { ok: true }) });
  await session.connecter('prenom.a', MOT_DE_PASSE);
  assert.equal(session.motDePasseProvisoire(), true);
  let prete = false;
  session.sessionPrete().then(() => { prete = true; });
  await new Promise((r) => setImmediate(r));
  assert.equal(prete, false);
  await session.changerMotDePasse('provisoire-fictif', 'nouveau-fictif');
  assert.deepEqual(carnet.requetes[1].requete, { a: 'chpw', token: JETON_A, old: 'provisoire-fictif', password: 'nouveau-fictif' });
  assert.equal(session.motDePasseProvisoire(), false);
  await new Promise((r) => setImmediate(r));
  assert.equal(prete, true);
});

test('13. deconnecter : logout sans attendre, quatre clés effacées, événement ; perdreLaSession : mêmes effacements, aucun logout, message', async () => {
  const toutes = { 'cr:session': SESSION_TEXTE, 'cr:unlock': '{"uid":"compte-A","id":"x"}', 'cr:unlockAt': '1', 'cr:unlockAsked': 'compte-A' };
  const { session, stockage, carnet } = monter({ valeurs: toutes, reponses: () => new Promise(() => {}) }); // le serveur ne répond jamais
  session.restaurer();
  const vus = [];
  session.evenements.addEventListener('deconnexion', () => vus.push('deconnexion'));
  session.deconnecter();
  assert.deepEqual(carnet.requetes[0].requete, { a: 'logout', token: JETON_A });
  assert.equal(carnet.requetes[0].options.delaiMaxMs, 8000);
  for (const cle of Object.keys(toutes)) assert.equal(stockage.getItem(cle), null, cle);
  assert.deepEqual(vus, ['deconnexion']);
  assert.equal(session.sessionCourante(), null);

  const autre = monter({ valeurs: toutes });
  autre.session.restaurer();
  autre.session.perdreLaSession();
  assert.equal(autre.carnet.requetes.length, 0);
  for (const cle of Object.keys(toutes)) assert.equal(autre.stockage.getItem(cle), null, cle);
  assert.equal(autre.session.messageDePerte(), 'Ta session a expiré, reconnecte-toi.');
});

test('14. session-change : autre session émise, même session non émise, autre clé ignorée', () => {
  const { session, page } = monter({ valeurs: { 'cr:session': SESSION_TEXTE } });
  session.restaurer();
  const vus = [];
  session.evenements.addEventListener('session-change', () => vus.push('change'));
  page.declencher({ key: 'cr:session', newValue: SESSION_TEXTE });
  assert.equal(vus.length, 0);
  page.declencher({ key: 'cr:autre', newValue: 'x' });
  assert.equal(vus.length, 0);
  page.declencher({ key: 'cr:session', newValue: JSON.stringify({ token: 'autre-jeton', user: { id: 'compte-B', username: 'prenom.b' } }) });
  assert.deepEqual(vus, ['change']);
  assert.equal(session.compteCourant(), 'compte-B');
  page.declencher({ key: 'cr:session', newValue: null });
  assert.equal(vus.length, 2);
  assert.equal(session.sessionCourante(), null);
});
