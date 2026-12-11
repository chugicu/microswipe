// Tests 8 à 14 du lot 213 : état du mode test (creerModeTest avec des doublures) et fournisseurs remplaçables.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerModeTest } from '../../../client/mode-test/mode-test.js';
import { chargerPaquetAdmin, definirChargeurDuPaquetAdmin, definirFournisseurDeDroits, lireDroits } from '../../../client/mode-test/acces.js';
import { paquetAdminDeTest } from './aide.js';

function doublures({ droits = { contenu: true, resultats: false }, paquet = paquetAdminDeTest(), droitsRejetes = false, chargeurRejete = false } = {}) {
  const appels = { droits: 0, chargeur: 0 };
  return {
    appels,
    lireDroits: async () => { appels.droits += 1; if (droitsRejetes) throw new Error('reseau'); return droits; },
    chargerPaquetAdmin: async () => { appels.chargeur += 1; if (chargeurRejete) throw new Error('reseau'); return paquet; },
  };
}
const compter = (mode) => {
  const c = { n: 0 };
  mode.evenements.addEventListener('mode-test-change', () => { c.n += 1; });
  return c;
};
const code = (attendu) => (e) => e?.code === attendu;

test('8. au départ : inactif, sans index', () => {
  const mode = creerModeTest(doublures());
  assert.equal(mode.estActif(), false);
  assert.equal(mode.indexAdmin(), null);
});

test('9. droit accordé et paquet « admin » : actif, index, un événement', async () => {
  const mode = creerModeTest(doublures());
  const c = compter(mode);
  await mode.entrer();
  assert.equal(mode.estActif(), true);
  assert.notEqual(mode.indexAdmin(), null);
  assert.equal(mode.indexAdmin().type, 'admin');
  assert.equal(c.n, 1);
});

test('10. droit refusé : droit_refuse, chargeur jamais appelé, inactif', async () => {
  const d = doublures({ droits: { contenu: false, resultats: true } });
  const mode = creerModeTest(d);
  const c = compter(mode);
  await assert.rejects(mode.entrer(), code('droit_refuse'));
  assert.equal(d.appels.chargeur, 0);
  assert.equal(mode.estActif(), false);
  assert.equal(c.n, 0);
});

test('11. fournisseur de droits en échec : traité comme un refus', async () => {
  // Par acces.js : un fournisseur qui rejette donne « aucun droit ».
  definirFournisseurDeDroits(() => Promise.reject(new Error('reseau')));
  assert.deepEqual(await lireDroits(), { contenu: false, resultats: false });
  definirFournisseurDeDroits(null);
  assert.deepEqual(await lireDroits(), { contenu: false, resultats: false });
  definirChargeurDuPaquetAdmin(null);
  await assert.rejects(chargerPaquetAdmin(), code('paquet_admin_indisponible'));
  // Et creerModeTest branché sur le vrai lireDroits : refus.
  let charges = 0;
  definirFournisseurDeDroits(() => Promise.reject(new Error('reseau')));
  const mode = creerModeTest({ lireDroits, chargerPaquetAdmin: async () => { charges += 1; return paquetAdminDeTest(); } });
  await assert.rejects(mode.entrer(), code('droit_refuse'));
  assert.equal(charges, 0);
  assert.equal(mode.estActif(), false);
  definirFournisseurDeDroits(null);
});

test('12. chargeur en échec ou paquet « internes » : inactif', async () => {
  const enEchec = creerModeTest(doublures({ chargeurRejete: true }));
  await assert.rejects(enEchec.entrer(), code('paquet_admin_indisponible'));
  assert.equal(enEchec.estActif(), false);
  const internes = creerModeTest(doublures({ paquet: { ...paquetAdminDeTest(), type: 'internes' } }));
  await assert.rejects(internes.entrer(), code('paquet_inattendu'));
  assert.equal(internes.estActif(), false);
  assert.equal(internes.indexAdmin(), null);
});

test('13. entrer deux fois : un seul chargement ; quitter une fois, puis sans effet', async () => {
  const d = doublures();
  const mode = creerModeTest(d);
  const c = compter(mode);
  await Promise.all([mode.entrer(), mode.entrer()]);
  await mode.entrer();
  assert.equal(d.appels.chargeur, 1);
  assert.equal(c.n, 1);
  mode.quitter();
  assert.equal(mode.estActif(), false);
  assert.equal(mode.indexAdmin(), null);
  assert.equal(c.n, 2);
  mode.quitter();
  assert.equal(c.n, 2);
});

test('14. aucun stockage dans mode-test.js', () => {
  const texte = readFileSync(new URL('../../../client/mode-test/mode-test.js', import.meta.url), 'utf8');
  assert.ok(!/indexedDB|localStorage|sessionStorage/.test(texte));
});

test('14 bis. « Admin » est une ligne de Profil, pas une entrée de la navigation du bas (décision de l\'auteur du 11 décembre 2026)', () => {
  const texte = readFileSync(new URL('../../../client/mode-test/demarrage.js', import.meta.url), 'utf8');
  assert.ok(/ajouterLigneProfil\(/.test(texte));
  assert.ok(!/ajouterEntree/.test(texte));
});
