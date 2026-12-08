// Tests 2 et 3 du lot 205 : textes, constantes et lecture de la clé `qcu`. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REPONSES_PROPOSEES_MIN } from '../../../../client/jeu/moteur/constantes.js';
import { CHOIX_QCU_MAX, CHOIX_QCU_MIN, COLONNES_MONTREES_DU_QCU, lireReglagesDuQcu, TEXTES_DU_QCU } from '../../../../client/jeu/qcu/regles-qcu.js';

test('2. textes et constantes du § 6.2', () => {
  assert.deepEqual(TEXTES_DU_QCU, { groupeChoix: 'Réponses proposées' });
  assert.equal(CHOIX_QCU_MIN, REPONSES_PROPOSEES_MIN);
  assert.equal(CHOIX_QCU_MIN, 2);
  assert.equal(CHOIX_QCU_MAX, 5);
  assert.deepEqual(COLONNES_MONTREES_DU_QCU, ['Questions:Énoncé', 'Questions:Réponse propre', 'Questions:Leurres']);
  for (const o of [TEXTES_DU_QCU, COLONNES_MONTREES_DU_QCU]) assert.ok(Object.isFrozen(o));
});

const R = (qcu, reste = {}) => JSON.stringify({ v: 1, ...reste, qcu });

test('3. lireReglagesDuQcu : cas lisibles', () => {
  for (const [choix, attendu] of [[2, 2], [5, 5], ['3', 3], [' 4 ', 4]]) {
    assert.deepEqual({ ...lireReglagesDuQcu(R({ choix })) }, { lisible: true, choix: attendu, aspect: 'ardoises' }, String(choix));
  }
  assert.equal(lireReglagesDuQcu(R({ choix: 3, autre: 'x' })).lisible, true, 'clé inconnue ignorée');
  assert.equal(lireReglagesDuQcu(R({ choix: 3 }, { swipe: { directions: [] }, correspondances: {} })).lisible, true, 'blocs voisins');
});

test('3. lireReglagesDuQcu : cas illisibles', () => {
  const illisibles = [
    '', '   ', '{pas du json', '[]', JSON.stringify({ v: 2, qcu: { choix: 3 } }), JSON.stringify({ v: '1', qcu: { choix: 3 } }),
    JSON.stringify({ v: 1 }), JSON.stringify({ v: 1, qcu: [] }), JSON.stringify({ v: 1, qcu: null }),
    R({}), R({ choix: 1 }), R({ choix: 6 }), R({ choix: 2.5 }), R({ choix: '2,5' }), R({ choix: 'abc' }), R({ choix: null }), R({ choix: [3] }),
  ];
  for (const t of illisibles) assert.deepEqual({ ...lireReglagesDuQcu(t) }, { lisible: false }, t);
  assert.deepEqual({ ...lireReglagesDuQcu(null) }, { lisible: false });
  assert.deepEqual({ ...lireReglagesDuQcu(undefined) }, { lisible: false });
});
