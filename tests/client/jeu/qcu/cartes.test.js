// Aspect « cartes » du QCU (extension du lot 205, demande de l'auteur du 8 décembre) : clé `aspect`, dessins neutres. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { balisageDeLaBoite } from '../../../../client/jeu/qcu/dessins-cartes.js';
import { ASPECTS_DU_QCU, lireReglagesDuQcu } from '../../../../client/jeu/qcu/regles-qcu.js';
import { balisageDeLaCarte, FORMES_DES_CARTES } from '../../../../client/jeu/qcu/dessins-cartes.js';
import { lire, retirerCommentairesJs } from '../../design/aides-css.js';

const R = (qcu) => JSON.stringify({ v: 1, qcu });

test('aspect : « ardoises » par défaut, « cartes » et « petri » lisibles, valeur inconnue illisible', () => {
  assert.deepEqual([...ASPECTS_DU_QCU], ['ardoises', 'cartes', 'petri']);
  assert.equal(lireReglagesDuQcu(R({ choix: 3 })).aspect, 'ardoises');
  assert.equal(lireReglagesDuQcu(R({ choix: 3, aspect: 'petri' })).aspect, 'petri');
  assert.equal(lireReglagesDuQcu(R({ choix: 3, aspect: 'cases' })).lisible, false);
  assert.deepEqual({ ...lireReglagesDuQcu(R({ choix: 4, aspect: ' cartes ' })) }, { lisible: true, choix: 4, aspect: 'cartes' });
  for (const aspect of ['grille', '', 3, null, ['cartes']]) assert.equal(lireReglagesDuQcu(R({ choix: 3, aspect })).lisible, false, String(aspect));
});

test('dessins des cartes : cinq formes, balisage décoratif, aucune couleur ni forme ronde', () => {
  assert.equal(FORMES_DES_CARTES.length, 5);
  assert.ok(Object.isFrozen(FORMES_DES_CARTES));
  assert.equal(new Set(FORMES_DES_CARTES).size, 5);
  for (let rang = 0; rang < 5; rang += 1) {
    const svg = balisageDeLaCarte(rang);
    assert.match(svg, /aria-hidden="true"/);
    assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|<circle|<ellipse|<rect/.test(svg));
  }
  assert.equal(balisageDeLaCarte(0), balisageDeLaCarte(5));
  const source = retirerCommentairesJs(lire('client/jeu/qcu/dessins-cartes.js'));
  assert.ok(!/Math\.random/.test(source));
});

test('boîtes de Petri : cinq tracés, colonies rondes et bombées, aucun hasard', () => {
  for (let rang = 0; rang < 5; rang += 1) {
    const svg = balisageDeLaBoite(rang);
    assert.match(svg, /aria-hidden="true"/);
    assert.equal((svg.match(/<radialGradient/g) ?? []).length, 1, 'un dégradé radial pour le bombé');
    assert.equal((svg.match(/fill="url\(#bombe-/g) ?? []).length, 3, 'trois colonies');
    assert.equal((svg.match(/<circle/g) ?? []).length, 2 + 3 * 2, 'disque, fond, puis colonie et reflet par colonie');
    assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(svg));
  }
  assert.equal(balisageDeLaBoite(0), balisageDeLaBoite(5));
});
