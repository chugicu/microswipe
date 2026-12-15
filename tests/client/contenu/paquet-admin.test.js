// Tests 15 et 16 du lot 307 : le chargeur du paquet « admin » et la vérification de son droit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerChargeurDeContenu } from '../../../client/contenu/chargeur.js';
import { creerChargeurDuPaquetAdmin, verifierLeDroitDuPaquetAdmin } from '../../../client/contenu/paquet-admin.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { MIGRATIONS } from '../../../client/stockage/migrations.js';
import { creerBaseEnMemoire } from '../stockage/base-memoire.js';

function creerSource(etat) {
  const appels = [];
  const source = async (type, versionLocale) => {
    appels.push({ type, versionLocale });
    if (etat.reponse) return etat.reponse;
    const paquet = type === 'admin' ? paquetAdminFictif() : paquetInternesFictif();
    if (versionLocale === paquet.versionContenu) return { ok: true, aJour: true, versionContenu: paquet.versionContenu };
    return { ok: true, aJour: false, versionContenu: paquet.versionContenu, paquet };
  };
  return { source, appels };
}

async function monter(etat = {}, compte = 'compte-A') {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const { source, appels } = creerSource(etat);
  const chargeur = creerChargeurDeContenu({ obtenirBase: async () => base, source, maintenant: () => '2026-12-12T08:00:00.000Z', origine: 'serveur', compteCourant: () => compte });
  return { base, chargeur, appels, etat };
}

test('15. creerChargeurDuPaquetAdmin', async () => {
  const { chargeur, appels, etat } = await monter();
  const charger = creerChargeurDuPaquetAdmin({ chargeur });
  assert.deepEqual(await charger(), paquetAdminFictif());
  assert.equal(appels.length, 1);
  assert.deepEqual(await charger(), paquetAdminFictif(), 'à jour : le paquet rangé');
  assert.equal(appels[1].versionLocale, paquetAdminFictif().versionContenu);
  etat.reponse = { ok: false, erreur: 'occupe' };
  assert.deepEqual(await charger(), paquetAdminFictif(), 'refus d\'une autre sorte : le paquet rangé');
  etat.reponse = { ok: false, erreur: 'droit_refuse' };
  await assert.rejects(charger(), (e) => e.code === 'droit_refuse');
  assert.equal(chargeur.lirePaquet('admin'), null, 'effacé par le chargeur');
  etat.reponse = null;
  const sansPaquet = await monter({ reponse: { ok: false, erreur: 'occupe' } });
  await assert.rejects(creerChargeurDuPaquetAdmin({ chargeur: sansPaquet.chargeur })(), (e) => e.code === 'paquet_admin_indisponible');
  const hors = creerChargeurDeContenu({ obtenirBase: async () => (await creerBaseEnMemoire({ migrations: MIGRATIONS })), source: async () => { throw new Error('reseau'); }, maintenant: () => 'x', origine: 'serveur', compteCourant: () => 'compte-A' });
  await assert.rejects(creerChargeurDuPaquetAdmin({ chargeur: hors })(), (e) => e.code === 'paquet_admin_indisponible');
});

test('16. verifierLeDroitDuPaquetAdmin', async () => {
  // aucun paquet « admin » : aucun appel
  const vide = await monter();
  let appels = 0;
  await verifierLeDroitDuPaquetAdmin({ chargeur: vide.chargeur, appelerServeur: async () => { appels += 1; return { ok: true }; }, compteCourant: () => 'compte-A' });
  assert.equal(appels, 0);

  const cas = [
    ['ok sans le droit', async () => ({ ok: true, droits: { contenu: false }, idCompte: 'compte-A' }), true],
    ['ok sans droits', async () => ({ ok: true, idCompte: 'compte-A' }), true],
    ['ok, autre compte', async () => ({ ok: true, droits: { contenu: true }, idCompte: 'compte-B' }), true],
    ['ok avec le droit', async () => ({ ok: true, droits: { contenu: true }, idCompte: 'compte-A' }), false],
    ['ok faux', async () => ({ ok: false, erreur: 'session_invalide' }), false],
    ['rejet', async () => { throw Object.assign(new Error('reseau'), { code: 'reseau' }); }, false],
  ];
  for (const [nom, appelerServeur, efface] of cas) {
    const { chargeur, base } = await monter();
    await chargeur.charger('internes');
    await chargeur.charger('admin');
    await verifierLeDroitDuPaquetAdmin({ chargeur, appelerServeur, compteCourant: () => 'compte-A' });
    assert.equal(chargeur.lirePaquet('admin') === null, efface, nom);
    assert.equal((await base.lire('contenu', 'admin') ?? null) === null, efface, nom);
    assert.ok(chargeur.lirePaquet('internes'), `${nom} : « internes » inchangé`);
  }
});
