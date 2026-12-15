// Tests 18 et 19 du lot 307 : le branchement du démarrage (dépendances injectées) et l'effacement des données de jeu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { paquetAdminFictif, paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { MIGRATIONS } from '../../../client/stockage/migrations.js';
import { chargerPaquetAdmin } from '../../../client/mode-test/acces.js';
import { creerBaseEnMemoire } from '../stockage/base-memoire.js';

// Le module d'accueil, importé par le démarrage, cherche la page : un document de pacotille suffit.
globalThis.document = globalThis.document ?? { getElementById: () => null, addEventListener() {}, createElement: () => ({}) };
const demarrage = await import('../../../client/contenu/demarrage.js');

const PAQUET_SERVEUR = (type) => ({ ...(type === 'admin' ? paquetAdminFictif() : paquetInternesFictif()), versionContenu: 77 });

async function lancer(emplacement) {
  demarrage.oublierLeContenuPourLesTests();
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const appels = [];
  const ecoutes = [];
  const dependances = {
    emplacement,
    obtenirBase: async () => base,
    appelerServeur: async (action, corps, options) => {
      appels.push({ action, corps, options });
      if (action === 'contenu') return { ok: true, aJour: false, versionContenu: 77, paquet: PAQUET_SERVEUR(corps.paquet) };
      return { ok: true, droits: { contenu: true }, idCompte: 'compte-A' };
    },
    compteCourant: () => 'compte-A',
    maintenant: () => 1000,
    recharger: () => {},
    ecouterPremierPlan: (fn) => { ecoutes.push(['premier-plan', fn]); return () => {}; },
    ecouterEnLigne: (fn) => { ecoutes.push(['en-ligne', fn]); return () => {}; },
  };
  return { base, appels, ecoutes, dependances };
}

test('18. démarrage : origine, source, exports', async () => {
  assert.equal(demarrage.demanderRechargementDuContenu(), null);
  assert.equal(demarrage.origineDuContenu(), null);

  const fictif = await lancer({ hostname: 'localhost', search: '?contenu=fictif' });
  const chargeurFictif = demarrage.demarrerContenu(fictif.dependances);
  assert.equal(demarrage.origineDuContenu(), 'fictif');
  await chargeurFictif.pret;
  await demarrage.demanderRechargementDuContenu();
  assert.equal(fictif.appels.filter((a) => a.action === 'contenu').length, 0, 'jeu fictif : aucune requête au serveur');
  assert.equal(chargeurFictif.lirePaquet('internes').type, 'internes');
  assert.equal(demarrage.demarrerContenu(fictif.dependances), chargeurFictif, 'un second appel ne crée rien');
  assert.equal(fictif.ecoutes.length, 2);
  assert.equal(fictif.appels.some((a) => a.action === 'profil'), false, 'droit non vérifié en jeu fictif');

  const reel = await lancer({ hostname: 'localhost', search: '' });
  const chargeurReel = demarrage.demarrerContenu(reel.dependances);
  assert.equal(demarrage.origineDuContenu(), 'serveur');
  await chargeurReel.pret;
  await demarrage.demanderRechargementDuContenu();
  const contenu = reel.appels.filter((a) => a.action === 'contenu');
  assert.ok(contenu.length >= 1);
  assert.deepEqual(contenu[0].options, { delaiMaxMs: 60000 });
  assert.equal(chargeurReel.versionContenuLocale('internes'), 77);
  const admin = await chargerPaquetAdmin();
  assert.equal(admin.type, 'admin');
  demarrage.oublierLeContenuPourLesTests();
});

test('19. effacerLesDonneesDeJeu : quatre magasins vidés, preferences et contenu intacts', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  for (const compte of ['compte-A', 'compte-B']) {
    await base.ecrire('progression', { compte, niveau: 'NIV-X' });
    await base.ecrire('reprise', { compte });
    await base.ecrire('bestiaire', { compte, espece: 'ESP-X' });
    await base.ecrire('bestiaire-niveaux', { compte });
  }
  await base.ecrire('preferences', { cle: 'vibration', valeur: true });
  await base.ecrire('contenu', { type: 'internes' });
  await demarrage.effacerLesDonneesDeJeu(async () => base);
  for (const magasin of ['progression', 'reprise', 'bestiaire', 'bestiaire-niveaux']) {
    assert.deepEqual(await base.lireTout(magasin), [], magasin);
  }
  assert.equal((await base.lireTout('preferences')).length, 1);
  assert.equal((await base.lireTout('contenu')).length, 1);
  await demarrage.effacerLesDonneesDeJeu(async () => base); // second passage sans effet
  assert.equal((await base.lireTout('preferences')).length, 1);
});
