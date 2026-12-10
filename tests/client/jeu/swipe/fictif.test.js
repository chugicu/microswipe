// Test 13 du lot 204 : clés `swipe` du jeu fictif du lot 102, version 2, et ce que le jeu en garde. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gelerEnProfondeur } from '../../../../client/contenu/regles.js';
import {
  LIGNES_NIVEAUX, REGLAGES_A, REGLAGES_AC, REGLAGES_C, REGLAGES_FICTIFS,
  REGLAGES_QCM_10, REGLAGES_QCU_11, REGLAGES_QCU_3, REGLAGES_QCU_4, REGLAGES_SWIPE_1, REGLAGES_SWIPE_2, REGLAGES_SWIPE_4, REGLAGES_SWIPE_6, REGLAGES_SWIPE_8, REGLAGES_SWIPE_9, REGLAGES_TRI_5, REGLAGES_TRI_7, REGLAGES_TRI_12, REGLAGES_REVELATION_13, VERSION_CONTENU,
} from '../../../../client/donnees-fictives/lignes-fictives.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { registreDesMecaniques } from '../../../../client/jeu/ecran/mecaniques.js';
import { preparerNiveauPourLeJeu } from '../../../../client/jeu/ecran/regles-ecran.js';
import { lireReglagesDuSwipe } from '../../../../client/jeu/swipe/regles-swipe.js';
import '../../../../client/jeu/swipe/swipe.js';

const SIX = [
  ['NIV-0001', REGLAGES_SWIPE_1, REGLAGES_A],
  ['NIV-0002', REGLAGES_SWIPE_2, REGLAGES_A],
  ['NIV-0004', REGLAGES_QCU_4, REGLAGES_A], // lot 205 : le boss mixte reçoit aussi la clé `qcu`
  ['NIV-0006', REGLAGES_SWIPE_6, REGLAGES_C],
  ['NIV-0008', REGLAGES_SWIPE_8, REGLAGES_A],
  ['NIV-0009', REGLAGES_SWIPE_9, REGLAGES_AC],
];

test('13. six niveaux de swipe : bloc lisible, correspondances d’origine', () => {
  for (const [id, reglages, origine] of SIX) {
    const ligne = LIGNES_NIVEAUX.find((n) => n.ID === id);
    assert.equal(ligne['Mécanique'], 'swipe', id);
    assert.equal(ligne['Réglages'], reglages, id);
    if (id === 'NIV-0004') assert.deepEqual(JSON.parse(reglages).swipe, JSON.parse(REGLAGES_SWIPE_4).swipe, id);
    assert.equal(lireReglagesDuSwipe(reglages).lisible, true, id);
    assert.deepEqual(JSON.parse(reglages).correspondances, JSON.parse(origine).correspondances, id);
    for (const d of lireReglagesDuSwipe(reglages).directions) {
      assert.equal(d.libelle, d.reponse.charAt(0).toUpperCase() + d.reponse.slice(1), `${id} : libellé de « ${d.reponse} »`);
    }
  }
  // Les niveaux qcu et tri gardent leurs réglages d'origine.
  for (const ligne of LIGNES_NIVEAUX.filter((n) => n['Mécanique'] !== 'swipe')) {
    assert.ok([REGLAGES_A, REGLAGES_C, REGLAGES_AC, REGLAGES_QCU_3, REGLAGES_QCM_10, REGLAGES_QCU_11, REGLAGES_TRI_5, REGLAGES_TRI_7, REGLAGES_TRI_12, REGLAGES_REVELATION_13].includes(ligne['Réglages']), ligne.ID); // lot 205 : les niveaux qcu portent leur clé
  }
  assert.equal(VERSION_CONTENU, 15); // lot 211 : niveau révélation NIV-0013, onglet Notions
  assert.equal(REGLAGES_FICTIFS['contenu.version'], '15');
});

const SANS_ECRAN = {
  'NIV-0003': ['qcu'], 'NIV-0004': ['qcu'], 'NIV-0010': ['qcm'], 'NIV-0011': ['qcm'], 'NIV-0005': ['tri'], 'NIV-0007': ['tri'], 'NIV-0012': ['tri'], 'NIV-0013': ['qcu'], // lot 211
};

for (const [nom, fabrique] of [['internes', paquetInternesFictif], ['admin', paquetAdminFictif]]) {
  test(`13. preparerNiveauPourLeJeu sur le paquet fictif « ${nom} »`, () => {
    const paquet = gelerEnProfondeur(fabrique());
    assert.equal(paquet.versionContenu, 15);
    assert.equal(paquet.reglages['contenu.version'], '15');
    const index = indexerPaquet(paquet);
    const registre = registreDesMecaniques();
    for (const ligne of index.niveaux) {
      const prep = preparerNiveauPourLeJeu(index, ligne.ID, registre);
      assert.deepEqual(prep.mecaniquesSansEcran, SANS_ECRAN[ligne.ID] ?? [], ligne.ID);
      if (ligne['Mécanique'] === 'swipe') assert.deepEqual(prep.ecarteesParLeJeu, [], `${ligne.ID} : aucune question écartée par le swipe`);
    }
  });
}
