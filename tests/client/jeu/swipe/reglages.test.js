// Test 3 du lot 204 : lecture de la clé `swipe` des Réglages d'un niveau. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lireReglagesDuSwipe, SENS_DU_SWIPE } from '../../../../client/jeu/swipe/regles-swipe.js';
import {
  REGLAGES_SWIPE_1, REGLAGES_SWIPE_2, REGLAGES_SWIPE_4, REGLAGES_SWIPE_6, REGLAGES_SWIPE_8, REGLAGES_SWIPE_9,
} from '../../../../client/donnees-fictives/lignes-fictives.js';
import { direction, reglagesSwipe, SWIPE_12 } from './aides-swipe.js';

test('3. lireReglagesDuSwipe : les six blocs du jeu fictif sont lisibles', () => {
  const attendus = [
    [REGLAGES_SWIPE_1, ['gauche', 'droite'], true, []],
    [REGLAGES_SWIPE_2, ['gauche', 'droite', 'bas-gauche', 'bas-droite'], false, []],
    [REGLAGES_SWIPE_4, ['gauche', 'droite', 'haut', 'bas'], false, []],
    [REGLAGES_SWIPE_6, ['gauche', 'droite'], false, ['Autres_faits_fictifs:Libellé']],
    [REGLAGES_SWIPE_8, ['gauche', 'droite'], false, []],
    [REGLAGES_SWIPE_9, ['gauche', 'droite', 'haut', 'bas'], true, []],
  ];
  for (const [texteReglages, sens, dessin, carte] of attendus) {
    const lu = lireReglagesDuSwipe(texteReglages);
    assert.equal(lu.lisible, true);
    assert.deepEqual(lu.directions.map((d) => d.sens), sens, 'directions dans l’ordre du texte');
    assert.equal(lu.dessin, dessin);
    assert.deepEqual([...lu.carte], carte);
    assert.ok(Object.isFrozen(lu.directions));
  }
  const lu = lireReglagesDuSwipe(REGLAGES_SWIPE_2);
  assert.deepEqual(lu.directions[0], { sens: 'gauche', reponse: 'non', libelle: 'Non' });
});

test('3. lireReglagesDuSwipe : textes passés par `texte`, clés inconnues ignorées', () => {
  const lu = lireReglagesDuSwipe(reglagesSwipe({
    directions: [direction('gauche', '  Réponse 1 ', ' Libellé 1 '), direction('droite', 'Réponse 2')],
    dessin: ' non ',
    autre: 'ignorée',
  }));
  assert.equal(lu.lisible, true);
  assert.equal(lu.directions[0].reponse, 'Réponse 1');
  assert.equal(lu.directions[0].libelle, 'Libellé 1');
  assert.equal(lu.dessin, false);
});

test('3. lireReglagesDuSwipe : cas illisibles', () => {
  const cinq = ['gauche', 'droite', 'haut', 'bas', 'bas-droite'].map((s, i) => direction(s, `Réponse ${i + 1}`));
  const six = [...cinq, direction('haut-gauche', 'Réponse 6')];
  const cas = [
    ['texte vide', ''],
    ['JSON invalide', '{ pas du json'],
    ['tableau', '[]'],
    ['v = 2', JSON.stringify({ v: 2, correspondances: {}, swipe: SWIPE_12 })],
    ['swipe absent', JSON.stringify({ v: 1, correspondances: {} })],
    ['swipe tableau', JSON.stringify({ v: 1, swipe: [] })],
    ['une direction', reglagesSwipe({ directions: [direction('gauche', 'Réponse 1')] })],
    ['six directions', reglagesSwipe({ directions: six })],
    ['sens inconnu', reglagesSwipe({ directions: [direction('gauche', 'Réponse 1'), direction('nord', 'Réponse 2')] })],
    ['deux sens égaux', reglagesSwipe({ directions: [direction('gauche', 'Réponse 1'), direction('gauche', 'Réponse 2')] })],
    ['deux réponses égales après texte', reglagesSwipe({ directions: [direction('gauche', 'Réponse 1'), direction('droite', ' Réponse 1 ')] })],
    ['réponse vide', reglagesSwipe({ directions: [direction('gauche', '  '), direction('droite', 'Réponse 2')] })],
    ['libellé absent', reglagesSwipe({ directions: [{ sens: 'gauche', reponse: 'Réponse 1' }, direction('droite', 'Réponse 2')] })],
    ['carte pas une liste', reglagesSwipe({ ...SWIPE_12, carte: 'Faits_fictifs:Libellé' })],
    ['entrée de carte sans « : »', reglagesSwipe({ ...SWIPE_12, carte: ['Faits_fictifs'] })],
    ['entrée de carte avec deux « : »', reglagesSwipe({ ...SWIPE_12, carte: ['Faits_fictifs:Libellé:X'] })],
    ['dessin = peut-être', reglagesSwipe({ ...SWIPE_12, dessin: 'peut-être' })],
  ];
  for (const [nom, texteReglages] of cas) assert.deepEqual(lireReglagesDuSwipe(texteReglages), { lisible: false }, nom);
  assert.equal(lireReglagesDuSwipe(reglagesSwipe({ directions: cinq })).lisible, true, 'cinq directions');
});

test('3. SENS_DU_SWIPE : huit sens, angles du § 6.3', () => {
  assert.deepEqual({ ...SENS_DU_SWIPE }, {
    droite: 0, 'bas-droite': 45, bas: 90, 'bas-gauche': 135, gauche: 180, 'haut-gauche': 225, haut: 270, 'haut-droite': 315,
  });
  assert.ok(Object.isFrozen(SENS_DU_SWIPE));
});
