// Tests de la logique du verrou (lot-301.md § 8, tests 19 à 22), sur des doublures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const { executerSousVerrou, codeDeLErreur } = chargerServeur();

function doublures(obtenu = true) {
  const appels = [];
  const etat = { tenu: false };
  return {
    appels,
    etat,
    deps: {
      prendre: () => { appels.push('prendre'); return obtenu; },
      liberer: () => appels.push('liberer'),
      forcerEcriture: () => appels.push('forcerEcriture'),
      apresObtention: () => appels.push('apresObtention'),
      etat,
    },
  };
}

test('19. verrou obtenu : ordre des appels et valeur rendue', () => {
  const { appels, deps } = doublures();
  const valeur = executerSousVerrou(() => { appels.push('fn'); return 42; }, 100, deps);
  assert.equal(valeur, 42);
  assert.deepEqual(appels, ['prendre', 'apresObtention', 'fn', 'forcerEcriture', 'liberer']);
  assert.equal(deps.etat.tenu, false);
});

test('20. verrou non obtenu → occupe, rien d\'autre appelé', () => {
  const { appels, deps } = doublures(false);
  assert.throws(() => executerSousVerrou(() => appels.push('fn'), 100, deps), (e) => codeDeLErreur(e) === 'occupe');
  assert.deepEqual(appels, ['prendre']);
});

test('21. fn lève : écriture forcée, verrou libéré, même erreur, état remis', () => {
  const { appels, deps } = doublures();
  const erreur = new Error('boum');
  assert.throws(() => executerSousVerrou(() => { throw erreur; }, 100, deps), (e) => e === erreur);
  assert.deepEqual(appels, ['prendre', 'apresObtention', 'forcerEcriture', 'liberer']);
  assert.equal(deps.etat.tenu, false);
});

test('22. appel imbriqué : un seul prendre', () => {
  const { appels, deps } = doublures();
  const valeur = executerSousVerrou(() => executerSousVerrou(() => 'interne', 100, deps), 100, deps);
  assert.equal(valeur, 'interne');
  assert.equal(appels.filter((a) => a === 'prendre').length, 1);
  assert.equal(appels.filter((a) => a === 'liberer').length, 1);
});
