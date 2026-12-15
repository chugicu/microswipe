// Tests des règles pures de lecture de Reglages (lot-301.md § 8, tests 23 et 24).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const { trouverReglage, versEntier, codeDeLErreur } = chargerServeur();

const ligne = (cle, valeur) => ({ numero: 2, valeurs: { 'Clé': cle, Valeur: valeur } });

function code(fn) {
  try {
    fn();
  } catch (erreur) {
    return codeDeLErreur(erreur);
  }
  return undefined;
}

test('23. trouverReglage : présente, absente, en double, espaces autour de la clé', () => {
  const lignes = [ligne('cle.a', 'x'), ligne(' cle.b ', 5), ligne('cle.d', 'y'), ligne('cle.d', 'z')];
  assert.equal(trouverReglage(lignes, 'cle.a'), 'x');
  assert.equal(trouverReglage(lignes, 'cle.b'), '5');
  assert.equal(trouverReglage(lignes, 'cle.absente'), null);
  assert.equal(code(() => trouverReglage(lignes, 'cle.d')), 'reglage_en_double');
});

test('24. versEntier : entiers acceptés, le reste refusé', () => {
  assert.equal(versEntier('37'), 37);
  assert.equal(versEntier(' 37 '), 37);
  assert.equal(versEntier('-4'), -4);
  assert.equal(versEntier('0'), 0);
  for (const mauvais of ['3,5', '', 'abc', '1e3']) assert.equal(code(() => versEntier(mauvais)), 'reglage_invalide', mauvais);
});
