// Tests des règles pures de la session (lot-302.md § 8, tests 1 à 6), sur des données fictives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const {
  jetonBienForme, versBooleenCarnetRea, lireSessionJours, trouverCompte, deciderSession, SESSION_JOURS_PAR_DEFAUT, MS_PAR_JOUR,
} = chargerServeur();

const MAINTENANT = 2000000000000;
const ligneSession = (surcharge = {}) => ({ numero: 2, valeurs: { uid: 'compte-A', 'dernière activité': String(MAINTENANT), ...surcharge } });
const compte = (id, del = '0', actif = '1', anon = '0') => ({ numero: 2, valeurs: { id, del, actif, anon } });
const donnees = (surcharge = {}) => ({
  ligneSession: ligneSession(),
  lignesUtilisateurs: [compte('compte-A')],
  ligneSecurite: null,
  maintenantMs: MAINTENANT,
  ...surcharge,
});
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

test('1. jetonBienForme : bornes et types', () => {
  assert.equal(jetonBienForme('a'.repeat(39)), false);
  assert.equal(jetonBienForme('a'.repeat(40)), true);
  assert.equal(jetonBienForme('a'.repeat(200)), true);
  assert.equal(jetonBienForme('a'.repeat(201)), false);
  for (const v of [null, undefined, 42, {}, ['a']]) assert.equal(jetonBienForme(v), false);
});

test('2. versBooleenCarnetRea', () => {
  for (const v of [true, 1, '1', 'TRUE', 'true']) assert.equal(versBooleenCarnetRea(v), true, String(v));
  for (const v of [false, 0, '0', '', 'oui', null]) assert.equal(versBooleenCarnetRea(v), false, String(v));
});

test('3. lireSessionJours', () => {
  const ligne = (valeur, del = '0') => ({ numero: 2, valeurs: { id: 'securite', del, valeur } });
  assert.equal(lireSessionJours(ligne('{"sessionJours":7}')), 7);
  assert.equal(lireSessionJours(null), SESSION_JOURS_PAR_DEFAUT);
  assert.equal(lireSessionJours(ligne('{"sessionJours":7}', '1')), 14);
  for (const v of ['pas du json', '{}', '{"sessionJours":0}', '{"sessionJours":-3}', '{"sessionJours":"abc"}']) {
    assert.equal(lireSessionJours(ligne(v)), 14, v);
  }
});

test('4. trouverCompte', () => {
  const a1 = compte('compte-A', '0', '1');
  const a2 = compte('compte-A', '0', '0');
  assert.equal(trouverCompte([a1, compte('compte-B')], 'compte-A'), a1);
  assert.equal(trouverCompte([a1], 'compte-Z'), null);
  assert.equal(trouverCompte([a1, a2], 'compte-A'), a2);
  assert.equal(trouverCompte([compte('')], ''), null);
});

test('5. deciderSession : un test par contrôle, dans l\'ordre', () => {
  assert.equal(deciderSession(donnees()), 'compte-A');
  assert.equal(code(() => deciderSession(donnees({ ligneSession: null }))), 'session_invalide');
  assert.equal(code(() => deciderSession(donnees({ ligneSession: ligneSession({ uid: '' }) }))), 'session_invalide');
  for (const v of ['', 'abc']) {
    assert.equal(code(() => deciderSession(donnees({ ligneSession: ligneSession({ 'dernière activité': v }) }))), 'session_invalide', v);
  }
  assert.equal(code(() => deciderSession(donnees({ ligneSession: ligneSession({ 'dernière activité': '1000' }) }))), 'session_invalide');
  assert.equal(code(() => deciderSession(donnees({ lignesUtilisateurs: [] }))), 'session_invalide');
  assert.equal(code(() => deciderSession(donnees({ lignesUtilisateurs: [compte('compte-A', '1')] }))), 'session_invalide');
  assert.equal(code(() => deciderSession(donnees({ lignesUtilisateurs: [compte('compte-A', '0', '0')] }))), 'session_invalide');
  assert.equal(code(() => deciderSession(donnees({ lignesUtilisateurs: [compte('compte-A', '0', '1', '1')] }))), 'session_invalide');
});

test('6. deciderSession : limite exacte de l\'expiration', () => {
  for (const jours of [14, 7]) {
    const securite = { numero: 2, valeurs: { id: 'securite', del: '0', valeur: JSON.stringify({ sessionJours: jours }) } };
    const limite = (decalage) => donnees({
      ligneSecurite: securite,
      ligneSession: ligneSession({ 'dernière activité': String(MAINTENANT - jours * MS_PAR_JOUR - decalage) }),
    });
    assert.equal(deciderSession(limite(0)), 'compte-A', 'égalité valide, ' + jours);
    assert.equal(code(() => deciderSession(limite(1))), 'session_invalide', 'une ms de plus, ' + jours);
  }
});
