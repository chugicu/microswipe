// Tests 27 à 30 du lot 310 : règles pures de l'état de l'interne. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { decoderRencontres, doitAppliquer, fusionnerLignes, lireLignesDuServeur } from '../../../client/etat/regles.js';

const D1 = '2027-01-12T14:00:00.000Z';
const D2 = '2027-01-13T14:00:00.000Z';
const ligne = (surcharge = {}) => ({ niveau: 'NIV-0001', etoiles: 2, meilleurScore: 0.8, tentatives: 5, reussites: 2, derniereReussite: D1, ...surcharge });

test('27. lireLignesDuServeur', () => {
  assert.deepEqual(lireLignesDuServeur([ligne(), ligne({ derniereReussite: '' })]), { lignes: [ligne(), ligne({ derniereReussite: '' })], ignorees: 0 });
  const mauvaises = [
    { niveau: 'NIV-1' }, { niveau: 3 }, { etoiles: 4 }, { etoiles: 1.5 }, { etoiles: '2' }, { meilleurScore: 1.1 }, { meilleurScore: NaN }, { meilleurScore: '1' },
    { tentatives: -1 }, { tentatives: null }, { reussites: 0.5 }, { derniereReussite: 'hier' }, { derniereReussite: null },
  ].map(ligne);
  assert.deepEqual(lireLignesDuServeur([...mauvaises, null, 'x', ligne()]), { lignes: [ligne()], ignorees: mauvaises.length + 2 });
  for (const autre of [null, undefined, {}, 'x']) assert.deepEqual(lireLignesDuServeur(autre), { lignes: [], ignorees: 0 });
});

test('28. fusionnerLignes : le meilleur des deux', () => {
  assert.deepEqual(fusionnerLignes(null, ligne(), 'compte-A'), { compte: 'compte-A', ...ligne() });
  const locale = Object.freeze({ compte: 'compte-A', ...ligne({ etoiles: 3, tentatives: 2, meilleurScore: 1, derniereReussite: '' }) });
  assert.deepEqual(fusionnerLignes(locale, ligne(), 'compte-A'), { ...locale, tentatives: 5, derniereReussite: D1 });
  assert.equal(fusionnerLignes({ ...locale, derniereReussite: D1 }, ligne({ derniereReussite: D2 }), 'compte-A').derniereReussite, D2);
  assert.equal(fusionnerLignes({ ...locale, derniereReussite: D2 }, ligne({ derniereReussite: '' }), 'compte-A').derniereReussite, D2);
  const pareille = { compte: 'compte-A', ...ligne() };
  assert.equal(fusionnerLignes(pareille, ligne(), 'compte-A'), pareille);
  assert.equal(fusionnerLignes(pareille, ligne({ etoiles: 0, tentatives: 1 }), 'compte-A'), pareille);
});

test('29. decoderRencontres', () => {
  assert.deepEqual(decoderRencontres(['412:7', '1:1', '412:7', '412', 'a:7', '1:1:1', 4]), {
    paires: [{ question: 'Q-000412', niveau: 'NIV-0007' }, { question: 'Q-000001', niveau: 'NIV-0001' }], ignorees: 4,
  });
  assert.deepEqual(decoderRencontres(null), { paires: [], ignorees: 0 });
});

test('30. doitAppliquer', () => {
  const cas = (origine, compteDuMessage, compteCourant) => doitAppliquer({ origine, compteDuMessage, compteCourant });
  assert.equal(cas('serveur', 'compte-A', 'compte-A'), true);
  for (const c of [['fictif', 'compte-A', 'compte-A'], [null, 'compte-A', 'compte-A'], ['serveur', 'compte-A', 'compte-B'], ['serveur', null, 'compte-A'], ['serveur', 'compte-A', null], ['serveur', null, null]]) assert.equal(cas(...c), false);
});
