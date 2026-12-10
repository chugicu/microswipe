// Test 11 du lot 205 : clés `qcu` du jeu fictif, version 3, ce que le jeu en garde. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gelerEnProfondeur } from '../../../../client/contenu/regles.js';
import {
  LIGNES_NIVEAUX, REGLAGES_AC, REGLAGES_C, REGLAGES_FICTIFS, REGLAGES_QCM_10, REGLAGES_QCU_11, REGLAGES_QCU_3, REGLAGES_QCU_4, REGLAGES_SWIPE_4, VERSION_CONTENU,
} from '../../../../client/donnees-fictives/lignes-fictives.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { registreDesMecaniques } from '../../../../client/jeu/ecran/mecaniques.js';
import { preparerNiveauPourLeJeu } from '../../../../client/jeu/ecran/regles-ecran.js';
import { lireReglagesDuSwipe } from '../../../../client/jeu/swipe/regles-swipe.js';
import { lireReglagesDuQcu } from '../../../../client/jeu/qcu/regles-qcu.js';
import { lireReglagesDuQcm } from '../../../../client/jeu/qcm/regles-qcm.js';
import '../../../../client/jeu/swipe/swipe.js';
import '../../../../client/jeu/qcu/qcu.js';
import '../../../../client/jeu/qcm/qcm.js';

const QUATRE = [['NIV-0003', REGLAGES_QCU_3, 4, undefined, 'cartes'], ['NIV-0004', REGLAGES_QCU_4, 3, REGLAGES_SWIPE_4, 'petri'], ['NIV-0011', REGLAGES_QCU_11, 2, REGLAGES_C]];

test('11. trois niveaux avec un bloc qcu lisible, tables et bloc swipe conservés', () => {
  for (const [id, reglages, choix, origine, aspect = 'ardoises'] of QUATRE) {
    assert.equal(LIGNES_NIVEAUX.find((n) => n.ID === id)['Réglages'], reglages, id);
    assert.deepEqual({ ...lireReglagesDuQcu(reglages) }, { lisible: true, choix, aspect }, id);
    assert.deepEqual(JSON.parse(reglages).correspondances, origine ? JSON.parse(origine).correspondances : undefined, id);
  }
  assert.deepEqual(JSON.parse(REGLAGES_QCU_4).swipe, JSON.parse(REGLAGES_SWIPE_4).swipe);
  assert.equal(lireReglagesDuSwipe(REGLAGES_QCU_11).lisible, true);
  assert.ok(REGLAGES_AC);
  assert.deepEqual({ ...lireReglagesDuQcm(REGLAGES_QCM_10) }, { lisible: true, choix: 4, aspect: 'petri' }, 'NIV-0010 est un niveau QCM');
});

for (const [nom, fabrique] of [['internes', paquetInternesFictif], ['admin', paquetAdminFictif]]) {
  test(`11. version 4 et jeu complet sur le paquet « ${nom} »`, () => {
    assert.equal(VERSION_CONTENU, 15); // lot 211 : niveau révélation NIV-0013, onglet Notions
    assert.equal(REGLAGES_FICTIFS['contenu.version'], '15');
    const paquet = gelerEnProfondeur(fabrique());
    assert.equal(paquet.versionContenu, 15);
    assert.equal(paquet.reglages['contenu.version'], '15');
    const index = indexerPaquet(paquet);
    const registre = registreDesMecaniques();
    for (const ligne of index.niveaux) {
      const prep = preparerNiveauPourLeJeu(index, ligne.ID, registre);
      const tri = ['NIV-0005', 'NIV-0007', 'NIV-0012'].includes(ligne.ID);
      assert.deepEqual(prep.mecaniquesSansEcran, tri ? ['tri'] : [], ligne.ID);
      if (!tri) assert.deepEqual(prep.ecarteesParLeJeu, [], `${ligne.ID} : aucune question écartée par le jeu`);
    }
  });
}
