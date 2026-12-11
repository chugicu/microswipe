// Tests des erreurs du serveur (lot-301.md § 8, test 3 ; écrit en avance par le lot 214).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const { creerErreur, codeDeLErreur } = chargerServeur();

test('3. creerErreur porte message et code ; codeDeLErreur ne rend qu\'un code texte non vide', () => {
  const erreur = creerErreur('occupe');
  assert.ok(erreur instanceof Error);
  assert.equal(erreur.message, 'occupe');
  assert.equal(erreur.code, 'occupe');
  assert.equal(codeDeLErreur(erreur), 'occupe');
  assert.equal(codeDeLErreur(new Error('ordinaire')), null);
  assert.equal(codeDeLErreur(null), null);
  assert.equal(codeDeLErreur('occupe'), null);
  const vide = new Error('x');
  vide.code = '';
  assert.equal(codeDeLErreur(vide), null);
});
