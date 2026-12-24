// Tests de l'état de Suivi (lot-308.md § 8, tests 1 à 5).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const { lireEtatSuivi, ecrireEtatSuivi, TAILLE_MAX_CELLULE_SUIVI, codeDeLErreur } = chargerServeur();
const leveCode = (fn, code) => assert.throws(fn, (e) => codeDeLErreur(e) === code);

test('1. cellules vides → objet de départ', () => {
  assert.deepEqual(lireEtatSuivi([]), { v: 1, installations: {} });
  assert.deepEqual(lireEtatSuivi(['', '']), { v: 1, installations: {} });
});

test('2. aller-retour', () => {
  const etat = { v: 1, installations: { k3f9x2ab7q: 126 } };
  assert.deepEqual(lireEtatSuivi(ecrireEtatSuivi(etat)), etat);
});

test('3. état de plus de 45 000 caractères : plusieurs morceaux', () => {
  const etat = { v: 1, installations: { k3f9x2ab7q: 1 }, vues: Array.from({ length: 9000 }, (_, i) => 'Q-' + String(i).padStart(6, ' ')) };
  const morceaux = ecrireEtatSuivi(etat);
  assert.ok(morceaux.length > 1);
  morceaux.forEach((m) => assert.ok(m.length <= TAILLE_MAX_CELLULE_SUIVI));
  assert.deepEqual(lireEtatSuivi(morceaux), etat);
});

test('4. une clé inconnue survit', () => {
  const etat = { v: 1, installations: {}, autre: { x: 1 } };
  assert.deepEqual(lireEtatSuivi(ecrireEtatSuivi(etat)), etat);
});

test('5. JSON invalide ou installations non objet → suivi_illisible', () => {
  leveCode(() => lireEtatSuivi(['{pas du json']), 'suivi_illisible');
  leveCode(() => lireEtatSuivi(['{"v":1,"installations":[]}']), 'suivi_illisible');
  leveCode(() => lireEtatSuivi(['{"v":1}']), 'suivi_illisible');
});
