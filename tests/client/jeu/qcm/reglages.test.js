// Tests 2 et 3 du lot 205 : textes, constantes et lecture de la clé `qcm`. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REPONSES_PROPOSEES_MIN } from '../../../../client/jeu/moteur/constantes.js';
import { CHOIX_QCM_MAX, CHOIX_QCM_MIN, COLONNES_MONTREES_DU_QCM, lireReglagesDuQcm, TEXTES_DU_QCM } from '../../../../client/jeu/qcm/regles-qcm.js';

test('2. textes et constantes du § 6.2', () => {
  assert.deepEqual(TEXTES_DU_QCM, { groupeChoix: 'Réponses proposées' });
  assert.equal(CHOIX_QCM_MIN, REPONSES_PROPOSEES_MIN);
  assert.equal(CHOIX_QCM_MIN, 2);
  assert.equal(CHOIX_QCM_MAX, 5);
  assert.deepEqual(COLONNES_MONTREES_DU_QCM, ['Questions:Énoncé', 'Questions:Réponse propre', 'Questions:Leurres']);
  for (const o of [TEXTES_DU_QCM, COLONNES_MONTREES_DU_QCM]) assert.ok(Object.isFrozen(o));
});

const R = (qcm, reste = {}) => JSON.stringify({ v: 1, ...reste, qcm });

test('3. lireReglagesDuQcm : cas lisibles', () => {
  for (const [choix, attendu] of [[2, 2], [5, 5], ['3', 3], [' 4 ', 4]]) {
    assert.deepEqual({ ...lireReglagesDuQcm(R({ choix })) }, { lisible: true, choix: attendu, aspect: 'cases' }, String(choix));
  }
  assert.equal(lireReglagesDuQcm(R({ choix: 3, autre: 'x' })).lisible, true, 'clé inconnue ignorée');
  assert.equal(lireReglagesDuQcm(R({ choix: 3 }, { swipe: { directions: [] }, correspondances: {} })).lisible, true, 'blocs voisins');
});

test('3. lireReglagesDuQcm : cas illisibles', () => {
  const illisibles = [
    '', '   ', '{pas du json', '[]', JSON.stringify({ v: 2, qcm: { choix: 3 } }), JSON.stringify({ v: '1', qcm: { choix: 3 } }),
    JSON.stringify({ v: 1 }), JSON.stringify({ v: 1, qcm: [] }), JSON.stringify({ v: 1, qcm: null }),
    R({}), R({ choix: 1 }), R({ choix: 6 }), R({ choix: 2.5 }), R({ choix: '2,5' }), R({ choix: 'abc' }), R({ choix: null }), R({ choix: [3] }),
  ];
  for (const t of illisibles) assert.deepEqual({ ...lireReglagesDuQcm(t) }, { lisible: false }, t);
  assert.deepEqual({ ...lireReglagesDuQcm(null) }, { lisible: false });
  assert.deepEqual({ ...lireReglagesDuQcm(undefined) }, { lisible: false });
});
