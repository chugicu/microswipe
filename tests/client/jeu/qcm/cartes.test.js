// Aspect « cartes » du QCM (extension du lot 205, demande de l'auteur du 8 décembre) : clé `aspect`, dessins neutres. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ASPECTS_DU_QCM, lireReglagesDuQcm } from '../../../../client/jeu/qcm/regles-qcm.js';
import { balisageDeLaCarte, FORMES_DES_CARTES } from '../../../../client/jeu/qcm/dessins-cartes.js';
import { lire, retirerCommentairesJs } from '../../design/aides-css.js';

const R = (qcm) => JSON.stringify({ v: 1, qcm });

test('aspect : « cases » par défaut, « cartes » lisible, valeur inconnue illisible', () => {
  assert.deepEqual([...ASPECTS_DU_QCM], ['cases', 'cartes']);
  assert.equal(lireReglagesDuQcm(R({ choix: 3 })).aspect, 'cases');
  assert.equal(lireReglagesDuQcm(R({ choix: 3, aspect: 'cases' })).aspect, 'cases');
  assert.deepEqual({ ...lireReglagesDuQcm(R({ choix: 4, aspect: ' cartes ' })) }, { lisible: true, choix: 4, aspect: 'cartes' });
  for (const aspect of ['grille', '', 3, null, ['cartes']]) assert.equal(lireReglagesDuQcm(R({ choix: 3, aspect })).lisible, false, String(aspect));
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
  const source = retirerCommentairesJs(lire('client/jeu/qcm/dessins-cartes.js'));
  assert.ok(!/Math\.random/.test(source));
});
