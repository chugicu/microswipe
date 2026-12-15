// Tests 21 et 22 du lot 303 : verrou et proposition, avec une doublure de unlock.js (état dans un stockage en mémoire).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerVerrou } from '../../../client/compte/verrou.js';
import * as unlockReel from '../../../client/compte/unlock.js';
import { GRACE_MS } from '../../../client/compte/unlock.js';
import { stockageEnMemoire } from './aide.js';

// Les vraies fonctions de unlock.js, sur un stockage en mémoire ; seul navigator.credentials est une doublure.
function monter({ valeurs = {}, plateforme = true, verification = true, creation = true } = {}) {
  const stockage = stockageEnMemoire(valeurs);
  globalThis.localStorage = stockage;
  const appels = { verifier: 0, creer: 0, dialogues: [], annonces: [], ecran: [], retire: 0 };
  const unlock = {
    ...unlockReel,
    platformAvailable: async () => plateforme,
    verifyUnlock: async (uid) => { appels.verifier += 1; if (!verification) return false; unlockReel.touchUnlock(); return uid === 'compte-A'; },
    enableUnlock: async (user, nom) => { appels.creer += 1; appels.nom = nom; appels.user = user; if (!creation) throw new Error('Activation annulée.'); stockage.setItem('cr:unlock', JSON.stringify({ uid: user.id, id: 'x' })); return true; },
  };
  const session = {
    compteCourant: () => 'compte-A',
    sessionCourante: () => ({ jeton: 'j', compte: { id: 'compte-A', identifiant: 'prenom.a', prenom: 'Prénom A' } }),
  };
  const verrou = creerVerrou({
    session, unlock,
    ecran: { afficherLeVerrou: () => appels.ecran.push(1), retirerLeVerrou: () => { appels.retire += 1; } },
    ouvrirDialogue: (o) => appels.dialogues.push(o),
    annoncer: (t) => appels.annonces.push(t),
  });
  return { verrou, stockage, appels };
}

const ANCIEN = String(Date.now() - GRACE_MS - 60000);
const ACTIF = { 'cr:unlock': JSON.stringify({ uid: 'compte-A', id: 'x' }) };

test('21. verrou requis : écran de verrou ; verifyUnlock réussi : retiré ; touchUnlock en arrière-plan, pas pendant le verrou', async () => {
  const { verrou, stockage, appels } = monter({ valeurs: { ...ACTIF, 'cr:unlockAt': ANCIEN } });
  assert.equal(verrou.verifier(), true);
  assert.equal(verrou.verrouAffiche(), true);
  assert.equal(appels.ecran.length, 1);
  assert.equal(verrou.verifier(), false); // un seul écran
  verrou.surVisibilite('hidden');
  assert.equal(stockage.getItem('cr:unlockAt'), ANCIEN, 'pas de touchUnlock pendant le verrou');
  assert.equal(await verrou.tenter(), true);
  assert.equal(appels.retire, 1);
  assert.equal(verrou.verrouAffiche(), false);
  verrou.surVisibilite('hidden');
  assert.notEqual(stockage.getItem('cr:unlockAt'), ANCIEN);

  const recent = monter({ valeurs: { ...ACTIF, 'cr:unlockAt': String(Date.now() - 60000) } });
  assert.equal(recent.verrou.verifier(), false);
  const sans = monter({ valeurs: { 'cr:unlockAt': ANCIEN } });
  assert.equal(sans.verrou.verifier(), false);
  const refus = monter({ valeurs: { ...ACTIF, 'cr:unlockAt': ANCIEN }, verification: false });
  refus.verrou.verifier();
  assert.equal(await refus.verrou.tenter(), false);
  assert.equal(refus.verrou.verrouAffiche(), true);
});

test('22. proposition : une fois, cr:unlockAsked écrit ; déjà proposée ou appareil sans authentification : aucun dialogue ; Activer : enableUnlock avec MicroSwipe', async () => {
  const a = monter();
  assert.equal(await a.verrou.proposer(), true);
  assert.equal(a.appels.dialogues.length, 1);
  assert.equal(a.stockage.getItem('cr:unlockAsked'), 'compte-A');
  assert.equal(await a.verrou.proposer(), false);
  assert.equal(a.appels.dialogues.length, 1);
  const dialogue = a.appels.dialogues[0];
  assert.equal(dialogue.titre, 'Protège ton compte');
  assert.equal(dialogue.action.libelle, 'Activer');
  assert.equal(dialogue.secondaire.libelle, 'Plus tard');
  await dialogue.action.surAppui();
  assert.equal(a.appels.nom, 'MicroSwipe');
  assert.deepEqual(a.appels.user, { id: 'compte-A', username: 'prenom.a', prenom: 'Prénom A' });
  assert.deepEqual(a.appels.annonces, ['Déverrouillage activé.']);

  const deja = monter({ valeurs: { 'cr:unlockAsked': 'compte-A' } });
  assert.equal(await deja.verrou.proposer(), false);
  assert.equal(deja.appels.dialogues.length, 0);
  const sans = monter({ plateforme: false });
  assert.equal(await sans.verrou.proposer(), false);
  assert.equal(sans.appels.dialogues.length, 0);
  assert.equal(sans.stockage.getItem('cr:unlockAsked'), null);

  const annule = monter({ creation: false });
  await annule.verrou.proposer();
  await annule.appels.dialogues[0].action.surAppui();
  assert.deepEqual(annule.appels.annonces, ['Activation annulée.']);
  const plusTard = monter();
  await plusTard.verrou.proposer();
  plusTard.appels.dialogues[0].secondaire.surAppui();
  assert.equal(plusTard.appels.creer, 0);
  assert.equal(await plusTard.verrou.proposer(), false, 'plus jamais pour ce compte');
});

test('21 bis. sans session, la mise en arrière-plan ne pose pas cr:unlockAt (déconnexion faite)', () => {
  const { verrou, stockage } = monter({ valeurs: ACTIF });
  verrou.surVisibilite('hidden');
  assert.notEqual(stockage.getItem('cr:unlockAt'), null, 'avec une session : posé');
  const sans = monter({ valeurs: {} });
  const verrouSansSession = creerVerrou({
    session: { compteCourant: () => null, sessionCourante: () => null },
    unlock: unlockReel, ecran: { afficherLeVerrou() {}, retirerLeVerrou() {} }, ouvrirDialogue() {}, annoncer() {},
  });
  verrouSansSession.surVisibilite('hidden');
  assert.equal(sans.stockage.getItem('cr:unlockAt'), null);
});
