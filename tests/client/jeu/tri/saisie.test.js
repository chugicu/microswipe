// Tests 7 et 8 du lot 206 : saisie, nombre de réponses proposées, correction partielle, libellé du bandeau.
import test from 'node:test';
import assert from 'node:assert/strict';
import { controlerSaisie } from '../../../../client/jeu/moteur/partie.js';
import { corriger } from '../../../../client/jeu/moteur/reponses.js';
import { creerPlacement, placer } from '../../../../client/jeu/tri/placement.js';
import { etatsApresCorrection, libelleDeLaCorrection, saisieDuTri } from '../../../../client/jeu/tri/regles-tri.js';
import { questionDeTest } from './aides-tri.js';

const casesDe = (n) => Array.from({ length: n }, (_, i) => `Case ${String.fromCharCode(65 + i)}`);

test('7. reponsesProposees = nombre de cases, reponse = un texte de case par étiquette dans l’ordre des faits', () => {
  for (let n = 2; n <= 6; n += 1) {
    let p = creerPlacement(3, n);
    p = placer(p, 0, 1); p = placer(p, 1, 0); p = placer(p, 2, 1);
    const saisie = saisieDuTri({ placement: p, cases: casesDe(n), temps: 12 });
    assert.equal(saisie.reponsesProposees, n);
    assert.deepEqual(saisie.reponse, ['Case B', 'Case A', 'Case B']);
    assert.ok(saisie.reponse.every((t) => casesDe(n).includes(t)), 'jamais un libellé d’étiquette');
  }
});

test('7. la saisie passe controlerSaisie et corriger (forme multiple)', () => {
  const question = questionDeTest();
  let p = creerPlacement(3, 2);
  p = placer(p, 0, 0); p = placer(p, 1, 1); p = placer(p, 2, 0);
  const saisie = saisieDuTri({ placement: p, cases: ['Case A', 'Case B'], temps: 5 });
  assert.doesNotThrow(() => controlerSaisie(saisie));
  assert.equal(corriger(question, saisie.reponse).resultat, 1);
  const p2 = placer(p, 2, 1);
  const c = corriger(question, saisieDuTri({ placement: p2, cases: ['Case A', 'Case B'], temps: 5 }).reponse);
  assert.ok(Math.abs(c.resultat - 2 / 3) < 1e-9);
});

test('8. correction : états et libellé', () => {
  assert.deepEqual(etatsApresCorrection({ correction: { detail: [true, false, true] } }), ['juste', 'faux', 'juste']);
  assert.equal(libelleDeLaCorrection({ correction: { detail: [true, true, true] } }), null);
  assert.equal(libelleDeLaCorrection({ correction: { detail: [true, false, true] } }), '2 sur 3 bien placées');
  assert.equal(libelleDeLaCorrection({ correction: { detail: [true, false] } }), '1 sur 2 bien placée');
  assert.equal(libelleDeLaCorrection({ correction: { detail: [false, false] } }), '0 sur 2 bien placée');
});
