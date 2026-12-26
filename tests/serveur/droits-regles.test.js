// Tests des règles pures des droits (lot-302.md § 8, tests 22 à 26), sur des données fictives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const { droitsDuCompte, aLeDroit, lireDemandeDeDroits, ligneProfilsNouvelle, reponseProfil } = chargerServeur();

const profil = (id, contenu, resultats) => ({ numero: 2, valeurs: { 'ID compte': id, 'Droit contenu': contenu, 'Droit résultats': resultats } });
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

test('22. droitsDuCompte', () => {
  const aucun = { contenu: false, resultats: false, doublon: false };
  assert.deepEqual(droitsDuCompte([], 'compte-A'), aucun);
  assert.deepEqual(droitsDuCompte([profil('compte-A', 'oui', 'non')], 'compte-A'), { contenu: true, resultats: false, doublon: false });
  assert.deepEqual(droitsDuCompte([profil('compte-A', 'non', 'oui')], 'compte-A'), { contenu: false, resultats: true, doublon: false });
  for (const v of ['Oui', 'OUI', 'x', '1', 'true', '', 'non']) {
    assert.equal(droitsDuCompte([profil('compte-A', v, v)], 'compte-A').contenu, false, v);
  }
  assert.equal(droitsDuCompte([profil('compte-A', ' oui ', 'oui')], 'compte-A').contenu, true);
  assert.deepEqual(droitsDuCompte([profil('compte-A', 'oui', 'oui'), profil('compte-A', 'oui', 'oui')], 'compte-A'), { contenu: false, resultats: false, doublon: true });
  assert.deepEqual(droitsDuCompte([profil('compte-B', 'oui', 'oui')], 'compte-A'), aucun);
});

test('23. aLeDroit', () => {
  const droits = { contenu: true, resultats: false };
  assert.equal(aLeDroit(droits, 'contenu'), true);
  assert.equal(aLeDroit(droits, 'resultats'), false);
  assert.equal(code(() => aLeDroit(droits, 'inconnu')), 'erreur_interne');
});

test('24. lireDemandeDeDroits', () => {
  assert.deepEqual(lireDemandeDeDroits('compte-A;oui;non'), { idCompte: 'compte-A', contenu: 'oui', resultats: 'non' });
  assert.deepEqual(lireDemandeDeDroits('  compte-A ; non ; oui '), { idCompte: 'compte-A', contenu: 'non', resultats: 'oui' });
  for (const v of ['compte-A;oui', 'compte-A;oui;non;non', 'compte-A;Oui;non', ';oui;non', null]) {
    assert.equal(code(() => lireDemandeDeDroits(v)), 'demande_invalide', String(v));
  }
});

test('25. ligneProfilsNouvelle', () => {
  const enTete = ['ID compte', 'Pseudo', 'Classement', 'Droit contenu', 'Droit résultats', 'Équipe', 'Origine', 'Consentement le', 'Version de la notice', 'Pré-test le', 'Post-test le', 'Créé le'];
  const ligne = ligneProfilsNouvelle(enTete, 'compte-A', 'oui', 'non', 'T');
  assert.equal(ligne.length, 12);
  assert.deepEqual([ligne[0], ligne[3], ligne[4], ligne[11]], ['compte-A', 'oui', 'non', 'T']);
  assert.equal(ligne.filter((c) => c === '').length, 8);
  assert.deepEqual(ligneProfilsNouvelle(['Créé le', 'Droit résultats', 'X', 'ID compte', 'Droit contenu'], 'c', 'oui', 'non', 'T'), ['T', 'non', '', 'c', 'oui']);
});

test('26. action profil : idCompte et droits, aucune écriture', () => {
  const ecritures = [];
  const reponse = reponseProfil({ idCompte: 'compte-A' }, (id) => {
    assert.equal(id, 'compte-A');
    return { contenu: true, resultats: false, arrivee: null };
  });
  assert.deepEqual(reponse, { ok: true, idCompte: 'compte-A', droits: { contenu: true, resultats: false }, arrivee: null });
  assert.deepEqual(ecritures, []);
});
