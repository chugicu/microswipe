// Test de la règle pure d'installation (lot-301.md § 8, test 25).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const { peutInstaller } = chargerServeur();

test('25. peutInstaller : projet vierge seulement', () => {
  assert.equal(peutInstaller({}), true);
  assert.equal(peutInstaller({ ENVIRONNEMENT: 'test' }), true);
  assert.equal(peutInstaller({ ENVIRONNEMENT: 'production' }), false);
  for (const nom of ['ID_DOSSIER_DONNEES', 'ID_CONTENU', 'ID_JOUEURS']) {
    assert.equal(peutInstaller({ ENVIRONNEMENT: 'test', [nom]: 'x' }), false, nom);
  }
});
