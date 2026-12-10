// Test 12 du lot 206 : clés `tri` du jeu fictif, version 10, ce que le jeu en garde. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gelerEnProfondeur } from '../../../../client/contenu/regles.js';
import { LIGNES_NIVEAUX, REGLAGES_A, REGLAGES_AC, REGLAGES_FICTIFS, REGLAGES_TRI_5, REGLAGES_TRI_7, VERSION_CONTENU } from '../../../../client/donnees-fictives/lignes-fictives.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { registreDesMecaniques } from '../../../../client/jeu/ecran/mecaniques.js';
import { preparerNiveauPourLeJeu } from '../../../../client/jeu/ecran/regles-ecran.js';
import { lireReglagesDuSwipe } from '../../../../client/jeu/swipe/regles-swipe.js';
import { casesDuTri, etiquettesDuTri, lireReglagesDuTri } from '../../../../client/jeu/tri/regles-tri.js';
import '../../../../client/jeu/swipe/swipe.js';
import '../../../../client/jeu/qcu/qcu.js';
import '../../../../client/jeu/qcm/qcm.js';
import '../../../../client/jeu/tri/tri.js';

test('12. NIV-0005 et NIV-0007 : bloc tri lisible, correspondances d’origine, swipe de NIV-0007', () => {
  const n5 = LIGNES_NIVEAUX.find((n) => n.ID === 'NIV-0005');
  const n7 = LIGNES_NIVEAUX.find((n) => n.ID === 'NIV-0007');
  assert.equal(n5['Réglages'], REGLAGES_TRI_5);
  assert.equal(n7['Réglages'], REGLAGES_TRI_7);
  assert.equal(lireReglagesDuTri(REGLAGES_TRI_5).aspect, 'lames');
  assert.equal(lireReglagesDuTri(REGLAGES_TRI_7).aspect, 'tubes');
  assert.deepEqual(JSON.parse(REGLAGES_TRI_5).correspondances, JSON.parse(REGLAGES_A).correspondances);
  assert.deepEqual(JSON.parse(REGLAGES_TRI_7).correspondances, JSON.parse(REGLAGES_AC).correspondances);
  const swipe = lireReglagesDuSwipe(REGLAGES_TRI_7);
  assert.equal(swipe.lisible, true);
  assert.equal(swipe.directions.length, 4);
  assert.equal(VERSION_CONTENU, 15); // lot 211 : niveau révélation NIV-0013, onglet Notions
  assert.equal(REGLAGES_FICTIFS['contenu.version'], '15');
});

for (const [nom, fabrique] of [['internes', paquetInternesFictif], ['admin', paquetAdminFictif]]) {
  test(`12. cases, étiquettes et jeu complet sur le paquet « ${nom} »`, () => {
    const paquet = gelerEnProfondeur(fabrique());
    assert.equal(paquet.versionContenu, 15);
    const index = indexerPaquet(paquet);
    const registre = registreDesMecaniques();
    const niveau = index.niveauxParId.get('NIV-0005');
    const reglagesTri = lireReglagesDuTri(niveau['Réglages']);
    const prep = preparerNiveauPourLeJeu(index, 'NIV-0005', registre);
    const [q11, q12] = prep.niveauPrepare.questions;
    assert.deepEqual([...casesDuTri({ question: q11, ligne: index.questionsParId.get('Q-000011'), niveau })], ['Réponse 1', 'Réponse 2']);
    assert.deepEqual([...casesDuTri({ question: q12, ligne: index.questionsParId.get('Q-000012'), niveau })], ['oui', 'non']);
    assert.deepEqual([...etiquettesDuTri({ question: q11, reglagesTri, index }).textes], ['Bactérie A', 'Bactérie B', 'Bactérie C']);
    assert.deepEqual([...etiquettesDuTri({ question: q12, reglagesTri, index }).textes], ['Bactérie D', 'Bactérie E']);
    for (const ligne of index.niveaux) {
      const p = preparerNiveauPourLeJeu(index, ligne.ID, registre);
      assert.deepEqual(p.mecaniquesSansEcran, [], ligne.ID);
      assert.deepEqual(p.ecarteesParLeJeu, [], `${ligne.ID} : aucune question écartée par le jeu`);
    }
  });
}
