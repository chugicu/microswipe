// Tests 7 et 8 du lot 205 : saisie, nombre de réponses proposées, états de correction. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { corriger } from '../../../../client/jeu/moteur/reponses.js';
import { preparerNiveau } from '../../../../client/jeu/moteur/niveau.js';
import { controlerSaisie } from '../../../../client/jeu/moteur/partie.js';
import { paquetInternesFictif } from '../../../../client/donnees-fictives/paquets-fictifs.js';
import { etatsApresCorrection, saisieDuQcu, tirerLesChoix } from '../../../../client/jeu/qcu/regles-qcu.js';

test('7. saisieDuQcu : reponsesProposees = nombre de choix, saisie valide, correction du moteur', () => {
  const index = indexerPaquet(paquetInternesFictif());
  const question = preparerNiveau(index, 'NIV-0003').questions[0];
  for (const n of [2, 3, 4, 5]) {
    const choix = tirerLesChoix({ question: { ...question, leurres: ['Leurre 1', 'Leurre 2', 'Leurre 3', 'Leurre 4'] }, choix: n, aleatoire: () => 0.5 });
    assert.equal(choix.length, n);
    const juste = choix.find((c) => c.juste);
    const leurre = choix.find((c) => !c.juste);
    const s = saisieDuQcu({ choisi: juste, nombreDeChoix: n, temps: 1200 });
    assert.deepEqual(s, { reponse: juste.texte, temps: 1200, reponsesProposees: n });
    assert.doesNotThrow(() => controlerSaisie(s));
    assert.equal(corriger(question, s.reponse).resultat, 1);
    assert.equal(corriger(question, saisieDuQcu({ choisi: leurre, nombreDeChoix: n, temps: 0 }).reponse).resultat, 0);
  }
});

test('8. etatsApresCorrection', () => {
  const quatre = [{ juste: false }, { juste: true }, { juste: false }, { juste: false }];
  assert.deepEqual(etatsApresCorrection({ choix: quatre, rangChoisi: 1 }), ['ecarte', 'juste', 'ecarte', 'ecarte']);
  assert.deepEqual(etatsApresCorrection({ choix: quatre, rangChoisi: 2 }), ['ecarte', 'juste', 'faux', 'ecarte']);
  assert.deepEqual(etatsApresCorrection({ choix: [{ juste: true }, { juste: false }], rangChoisi: 1 }), ['juste', 'faux']);
  assert.deepEqual(etatsApresCorrection({ choix: [{ juste: true }, { juste: false }], rangChoisi: 0 }), ['juste', 'ecarte']);
});
