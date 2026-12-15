// Test 17 du lot 307 : déclencheurs de la demande du paquet « internes ».
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerDeclencheurs } from '../../../client/contenu/declencheurs.js';

function monter() {
  const horloge = { ms: 1_000_000 };
  const appels = [];
  const etat = { dernierResultat: null };
  const chargeur = {
    etat: () => ({ dernierResultat: etat.dernierResultat }),
    charger: (type) => {
      appels.push(type);
      return Promise.resolve({ resultat: 'a_jour' });
    },
  };
  const ecoutes = {};
  const declencheurs = creerDeclencheurs({
    chargeur,
    maintenant: () => horloge.ms,
    ecouterPremierPlan: (fn) => { ecoutes.premierPlan = fn; return () => { ecoutes.premierPlan = null; }; },
    ecouterEnLigne: (fn) => { ecoutes.enLigne = fn; return () => { ecoutes.enLigne = null; }; },
  });
  return { horloge, appels, etat, ecoutes, declencheurs };
}

test('17. déclencheurs', async () => {
  const m = monter();
  assert.ok(m.declencheurs.demander('demarrage') instanceof Promise);
  assert.deepEqual(m.appels, ['internes']);
  m.horloge.ms += 10 * 60000;
  assert.equal(m.declencheurs.demander('premier-plan'), null, 'à 10 min : rien');
  m.horloge.ms += 6 * 60000;
  assert.ok(m.declencheurs.demander('premier-plan'), 'à 16 min : un');
  assert.equal(m.appels.length, 2);
  // en ligne : seulement après un échec réseau
  m.etat.dernierResultat = { resultat: 'garde', motif: 'a_jour' };
  assert.equal(m.declencheurs.demander('en-ligne'), null);
  m.etat.dernierResultat = { resultat: 'garde', motif: 'source_indisponible' };
  assert.ok(m.declencheurs.demander('en-ligne'));
  assert.equal(m.appels.length, 3);
  // la synchronisation demande tout de suite
  assert.ok(m.declencheurs.demander('demande'));
  assert.equal(m.appels.length, 4);
  // branchements
  m.ecoutes.premierPlan();
  assert.equal(m.appels.length, 4, 'juste après un essai : rien');
  m.etat.dernierResultat = { motif: 'source_indisponible' };
  m.ecoutes.enLigne();
  assert.equal(m.appels.length, 5);
  assert.equal(m.appels.every((type) => type === 'internes'), true);
  m.declencheurs.arreter();
  assert.equal(m.ecoutes.premierPlan, null);
  assert.equal(m.ecoutes.enLigne, null);
});

test('17 bis. deux demandes simultanées : un seul appel à la source', async () => {
  const { creerChargeurDeContenu } = await import('../../../client/contenu/chargeur.js');
  const { paquetInternesFictif } = await import('../../../client/donnees-fictives/paquets-fictifs.js');
  const { creerBaseEnMemoire } = await import('../stockage/base-memoire.js');
  const { MIGRATIONS } = await import('../../../client/stockage/migrations.js');
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  let appels = 0;
  const chargeur = creerChargeurDeContenu({
    obtenirBase: async () => base,
    source: async () => { appels += 1; const paquet = paquetInternesFictif(); return { ok: true, aJour: false, versionContenu: paquet.versionContenu, paquet }; },
    maintenant: () => 'x',
    origine: 'serveur',
  });
  const d = creerDeclencheurs({ chargeur, maintenant: () => 1, ecouterPremierPlan: () => () => {}, ecouterEnLigne: () => () => {} });
  await Promise.all([d.demander('demarrage'), d.demander('demande')]);
  assert.equal(appels, 1);
});
