// Test 28 du lot 210 : section `especes` du paquet (contrôle de forme, index) et jouabilité des trois questions du jeu fictif.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { controlerFormeDuPaquet } from '../../../client/contenu/forme-du-paquet.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../client/jeu/moteur/niveau.js';

test('28. contrôle de forme, index et jeu fictif', () => {
  // Contrôle de forme.
  for (const fabrique of [paquetInternesFictif, paquetAdminFictif]) {
    const paquet = fabrique();
    assert.deepEqual(controlerFormeDuPaquet(paquet), []);
    const sans = { ...paquet };
    delete sans.especes;
    assert.notDeepEqual(controlerFormeDuPaquet(sans), []);
    for (const mauvais of [{}, 'EF-01', null, [3], [{ ID: 4 }]]) assert.notDeepEqual(controlerFormeDuPaquet({ ...paquet, especes: mauvais }), [], JSON.stringify(mauvais));
    assert.deepEqual(controlerFormeDuPaquet({ ...paquet, especes: [] }), []);
  }
  // Index : ajout additif.
  const paquet = gelerEnProfondeur(paquetInternesFictif());
  const index = indexerPaquet(paquet);
  assert.deepEqual([...index.especesParId.keys()], ['EF-01', 'EF-02', 'EF-03', 'EF-04', 'EF-05', 'EF-06']);
  assert.equal(index.especesParId.get('EF-01'), paquet.especes[0]);
  assert.equal(index.especes.length, 6);
  const sansSection = { ...paquet };
  delete sansSection.especes;
  const avant = indexerPaquet(gelerEnProfondeur(sansSection));
  assert.deepEqual(avant.especes, []);
  assert.equal(avant.especesParId.size, 0);
  const reste = (i) => Object.fromEntries(Object.entries(i).filter(([cle]) => cle !== 'especes' && cle !== 'especesParId'));
  assert.deepEqual(reste(index), reste(avant));
  // Première ligne gardée sur un identifiant en double.
  const doublon = indexerPaquet(gelerEnProfondeur({ ...paquetInternesFictif(), especes: [{ ID: 'EF-09', Nom: 'Premier' }, { ID: 'EF-09', Nom: 'Second' }] }));
  assert.equal(doublon.especesParId.get('EF-09').Nom, 'Premier');
  // Les trois questions sont jouables, et aucune question n'est écartée dans « internes ».
  const niv3 = preparerNiveau(index, 'NIV-0003');
  assert.deepEqual(niv3.questions.map((q) => q.id).slice(-3), ['Q-000020', 'Q-000021', 'Q-000022']);
  assert.equal(niv3.incomplet, false);
  for (const ligne of index.niveaux) assert.deepEqual(preparerNiveau(index, ligne.ID).ecartees, [], ligne.ID);
});
