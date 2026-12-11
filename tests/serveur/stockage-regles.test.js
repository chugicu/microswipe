// Tests des règles pures du stockage (lot-301.md § 8, test 18 ; écrit en avance par le lot 214).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const { texteDeCellule } = chargerServeur();

test('18. texteDeCellule : null, texte vide, espaces, nombre, booléen, date', () => {
  assert.equal(texteDeCellule(null), '');
  assert.equal(texteDeCellule(undefined), '');
  assert.equal(texteDeCellule(''), '');
  assert.equal(texteDeCellule('  Valeur A1  '), 'Valeur A1');
  assert.equal(texteDeCellule(37), '37');
  assert.equal(texteDeCellule(0.5), '0.5');
  assert.equal(texteDeCellule(0), '0');
  assert.equal(texteDeCellule(true), 'true');
  assert.equal(texteDeCellule(false), 'false');
  assert.equal(texteDeCellule(new Date(Date.UTC(2027, 0, 2, 3, 4, 5))), '2027-01-02T03:04:05.000Z');
});
