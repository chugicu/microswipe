// Tests de la configuration du client (lot-301.md § 8, tests 26 et 27).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ADRESSES_SERVEUR, adresseDuServeur, choisirEnvironnement } from '../../client/config.js';

test('26. choisirEnvironnement : production seulement sur l\'origine et le chemin publics', () => {
  assert.equal(choisirEnvironnement({ origin: 'https://chugicu.github.io', pathname: '/microswipe/' }), 'production');
  assert.equal(choisirEnvironnement({ origin: 'https://chugicu.github.io', pathname: '/microswipe/index.html' }), 'production');
  assert.equal(choisirEnvironnement({ origin: 'https://chugicu.github.io', pathname: '/autre/' }), 'test');
  assert.equal(choisirEnvironnement({ origin: 'http://localhost:8080', pathname: '/' }), 'test');
  assert.equal(choisirEnvironnement({ origin: 'https://exemple.test', pathname: '/microswipe/' }), 'test');
});

test('27. adresseDuServeur : adresse de l\'environnement choisi', () => {
  assert.equal(adresseDuServeur({ origin: 'http://localhost:8080', pathname: '/' }), ADRESSES_SERVEUR.test);
  assert.equal(adresseDuServeur({ origin: 'https://chugicu.github.io', pathname: '/microswipe/' }), ADRESSES_SERVEUR.production);
});
