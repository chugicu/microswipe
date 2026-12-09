// Tests 2 et 3 du lot 206 : textes, constantes et lecture de la clé `tri`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REPONSES_PROPOSEES_MIN } from '../../../../client/jeu/moteur/constantes.js';
import { ASPECTS_DU_TRI, CASES_TRI_MAX, CASES_TRI_MIN, ETIQUETTES_TRI_MAX, ETIQUETTES_TRI_MIN, lireReglagesDuTri, MOTIFS_DU_TRI, TEXTES_DU_TRI } from '../../../../client/jeu/tri/regles-tri.js';
import { reglagesTri } from './aides-tri.js';

test('2. textes et constantes', () => {
  assert.deepEqual({ ...TEXTES_DU_TRI }, {
    groupeEtiquettes: 'Étiquettes à ranger', groupeCases: 'Cases', valider: 'Valider', partiel: '{n} sur {t} bien placées', partielUn: '{n} sur {t} bien placée',
    bonneCase: '→ {case}', bonneCaseLue: 'bonne case : {case}', etiquetteDans: '{etiquette}, dans {case}', etiquetteAPlacer: '{etiquette}, à ranger',
  });
  assert.deepEqual([...ASPECTS_DU_TRI], ['lames', 'petri', 'tubes']);
  assert.equal(CASES_TRI_MIN, REPONSES_PROPOSEES_MIN);
  assert.equal(CASES_TRI_MAX, 6);
  assert.equal(ETIQUETTES_TRI_MIN, 2);
  assert.equal(ETIQUETTES_TRI_MAX, 8);
  assert.deepEqual([...MOTIFS_DU_TRI], ['reglages_du_tri_illisibles', 'etiquettes_insuffisantes', 'trop_d_etiquettes', 'etiquette_illisible', 'etiquettes_en_double', 'cases_insuffisantes', 'trop_de_cases', 'reponse_hors_cases']);
  for (const o of [TEXTES_DU_TRI, ASPECTS_DU_TRI, MOTIFS_DU_TRI]) assert.ok(Object.isFrozen(o));
});

test('3. lireReglagesDuTri : lisible', () => {
  const minimal = lireReglagesDuTri(reglagesTri());
  assert.equal(minimal.lisible, true);
  assert.equal(minimal.aspect, 'lames');
  assert.deepEqual(minimal.etiquette.map((e) => ({ ...e })), [{ onglet: 'Onglet X', colonne: 'Libellé' }]);
  assert.equal(lireReglagesDuTri(reglagesTri({ etiquette: ['A:B'], aspect: 'petri' })).aspect, 'petri');
  assert.equal(lireReglagesDuTri(reglagesTri({ etiquette: ['A:B'], aspect: ' tubes ' })).aspect, 'tubes');
  assert.equal(lireReglagesDuTri(reglagesTri({ etiquette: ['A:B'], autre: 1 })).lisible, true);
  assert.equal(lireReglagesDuTri(reglagesTri({ etiquette: [' A : B ', 'C:D'] })).etiquette.length, 2);
  assert.equal(lireReglagesDuTri(reglagesTri(undefined, { correspondances: {}, swipe: {}, qcu: {}, qcm: {} })).lisible, true);
});

test('3. lireReglagesDuTri : illisible', () => {
  const cas = [
    '', '{', '[]', JSON.stringify({ v: 2, tri: { etiquette: ['A:B'] } }), JSON.stringify({ v: 1 }), JSON.stringify({ v: 1, tri: [] }),
    reglagesTri({}), reglagesTri({ etiquette: [] }), reglagesTri({ etiquette: 'A:B' }), reglagesTri({ etiquette: ['AB'] }), reglagesTri({ etiquette: ['A:B:C'] }),
    reglagesTri({ etiquette: [':B'] }), reglagesTri({ etiquette: ['A:'] }), reglagesTri({ etiquette: ['A:B', 'A:C'] }), reglagesTri({ etiquette: [3] }),
    reglagesTri({ etiquette: ['A:B'], aspect: 'cartes' }), reglagesTri({ etiquette: ['A:B'], aspect: null }),
  ];
  for (const c of cas) assert.deepEqual({ ...lireReglagesDuTri(c) }, { lisible: false }, c);
});
