// Test 7 du lot 202 : l'état provisoire « tout ouvert ».
import test from 'node:test';
import assert from 'node:assert/strict';
import { paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../client/jeu/moteur/niveau.js';
import { etatProvisoire } from '../../../client/carte/etat-provisoire.js';

const indexFictif = indexerPaquet(gelerEnProfondeur(paquetInternesFictif()));
const preparerFictif = (id) => preparerNiveau(indexFictif, id);

test('7. etatProvisoire sur le paquet « internes » fictif', () => {
  const e = etatProvisoire(indexFictif, preparerFictif);
  assert.deepEqual(e.mondes.map((m) => m.monde), ['MON-01', 'MON-02', 'MON-04']);
  assert.ok(e.mondes.every((m) => m.ouvert && m.etoiles === 0 && m.etoilesRequises === null && !m.bossReussi && !m.maitrise && m.anomalies.length === 0));
  assert.deepEqual(e.mondes[0].niveaux.map((n) => n.niveau), ['NIV-0001', 'NIV-0002', 'NIV-0003']);
  assert.equal(e.mondes[0].boss.niveau, 'NIV-0004');
  for (const m of e.mondes) {
    for (const n of [...m.niveaux, m.boss]) {
      assert.equal(n.jouable, preparerFictif(n.niveau).jouable);
      assert.equal(n.etat, n.jouable ? 'ouvert' : 'verrouille');
      assert.equal(n.meilleurScore, null);
    }
    for (const n of m.niveaux) assert.equal(n.etoiles, 0);
    assert.deepEqual(m.boss.raisons, []);
  }
  assert.equal(e.totalEtoiles, 0);
  assert.equal(e.niveauCourant, 'NIV-0001');
});

const ligne = (id, monde, ordre, type) => ({ ID: id, Monde: monde, Ordre: ordre, Type: type });

test('7 bis. cas écrits dans le test', () => {
  const index = {
    mondes: [{ ID: 'M-B', Ordre: 'x' }, { ID: 'M-A', Ordre: '1' }, { ID: 'M-C', Ordre: '2' }],
    niveaux: [
      ligne('N1', 'M-A', '3', 'normal'), ligne('N2', 'M-A', 'abc', 'normal'), ligne('N3', 'M-A', '1', 'normal'),
      ligne('B2', 'M-A', '9', 'boss'), ligne('B1', 'M-A', '5', 'boss'),
      ligne('N4', 'M-C', '1', 'normal'),
    ],
  };
  const jouables = new Set(['N1', 'N2', 'B1', 'B2']);
  const e = etatProvisoire(index, (id) => ({ jouable: jouables.has(id) }));
  assert.deepEqual(e.mondes.map((m) => m.monde), ['M-A', 'M-C', 'M-B'], 'Ordre illisible après les autres');
  assert.deepEqual(e.mondes[0].niveaux.map((n) => n.niveau), ['N3', 'N1', 'N2'], 'Ordre illisible en dernier');
  assert.equal(e.mondes[0].niveaux[0].etat, 'verrouille', 'sans question jouable');
  assert.equal(e.mondes[0].boss.niveau, 'B1', 'deux boss : le premier par Ordre');
  assert.equal(e.mondes[1].boss, null, 'monde sans boss');
  assert.equal(e.niveauCourant, 'N1');
  const vide = etatProvisoire({ mondes: [], niveaux: [] }, () => ({ jouable: false }));
  assert.deepEqual(vide.mondes, []);
  assert.equal(vide.niveauCourant, null);
});
