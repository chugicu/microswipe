// Concordance de la correction du serveur avec celle du téléphone (lot-313.md § 8.1, tests 8 à 10), sur les paquets fictifs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet, lireReglagesDuNiveau } from '../../client/jeu/moteur/lecture.js';
import { corriger, preparerQuestion } from '../../client/jeu/moteur/reponses.js';
import { FORMES_PAR_MECANIQUE } from '../../client/jeu/moteur/constantes.js';

const { FORMES_DE_L_EVALUATION, lireTablesDuTest, preparerQuestionDuTest, corrigerReponseDuTest } = chargerServeur();

function variantes(question) {
  const faits = String(question.Fait);
  const v = (changement) => ({ ...question, ...changement });
  return [
    question,
    v({ 'Réponse propre': '' }),
    v({ 'Réponse propre': 'Réponse X;Réponse X' }),
    v({ 'Réponse propre': 'Réponse X' }),
    v({ 'Réponse propre': 'Réponse X;Réponse Y;Réponse Z;Réponse W' }),
    v({ 'Réponse propre': 'Réponse 1', Leurres: 'Réponse 1' }),
    v({ Champ: '' }),
    v({ Champ: 'Colonne absente' }),
    v({ Champ: 'Colonne A;Colonne B;Colonne C;Colonne D;Colonne E' }),
    v({ Fait: '' }),
    v({ Fait: 'sans-deux-points' }),
    v({ Fait: `${faits};Faits_fictifs:FF-99` }),
    ...Object.keys(FORMES_PAR_MECANIQUE).map((m) => v({ 'Mécanique': m })),
    v({ 'Mécanique': 'autre' }),
    v({ 'Mécanique': '__proto__' }),
  ];
}

function reponsesPour(preparee) {
  const juste = preparee.question.forme === 'unique' ? preparee.question.attendu[0] : [...preparee.question.attendu];
  const autres = Array.isArray(juste)
    ? [[...juste].reverse(), juste.map((t) => `  ${t} `), juste.map(() => 'faux'), juste.slice(1), [...juste, juste[0]], [], [1], 'texte']
    : [`  ${juste} `, 'faux', '', [juste], 3, null, { a: 1 }, 'x'.repeat(2500)];
  return [juste, ...autres];
}

test('8. même motif ou même attendu, même correction', () => {
  let preparees = 0;
  let corrections = 0;
  for (const paquet of [paquetInternesFictif(), paquetAdminFictif()]) {
    const index = indexerPaquet(paquet);
    const reglages = [...paquet.niveaux.map((n) => n['Réglages']), '', 'pas du JSON', '{"v":2}', '[]', '{"v":1,"correspondances":3}'];
    for (const texteReglages of reglages) {
      const tables = lireTablesDuTest(texteReglages);
      const lus = lireReglagesDuNiveau(texteReglages);
      for (const base of paquet.questions) {
        for (const question of variantes(base)) {
          const telephone = preparerQuestion(question, lus, index);
          const serveur = preparerQuestionDuTest(question, tables, paquet.faits);
          preparees += 1;
          if (!telephone.jouable) {
            assert.equal(serveur.motif, telephone.motif, JSON.stringify(question));
            continue;
          }
          assert.equal(serveur.motif, null, JSON.stringify(question));
          assert.deepEqual(serveur.attendu, telephone.question.attendu);
          assert.equal(serveur.forme, telephone.question.forme);
          for (const reponse of reponsesPour(telephone)) {
            corrections += 1;
            const s = corrigerReponseDuTest(serveur, reponse);
            let t = null;
            try {
              const c = corriger(telephone.question, reponse);
              t = { resultat: c.resultat, reponseDonnee: c.reponseDonnee };
            } catch {
              // refus attendu des deux côtés
            }
            assert.deepEqual(s, t, JSON.stringify([question, reponse]));
          }
        }
      }
    }
  }
  assert.ok(preparees > 1000 && corrections > 1000, `${preparees} questions, ${corrections} corrections`);
});

test('9. mêmes formes que le téléphone', () => {
  assert.deepEqual(FORMES_DE_L_EVALUATION, { ...FORMES_PAR_MECANIQUE });
});

test('10. réponse coupée ; « __proto__ » dans une table', () => {
  const preparee = { forme: 'unique', attendu: ['a'] };
  assert.equal(corrigerReponseDuTest(preparee, 'x'.repeat(5000)).reponseDonnee.length, 2000);
  const tables = lireTablesDuTest('{"v":1,"correspondances":{"__proto__":{"__proto__":"x"},"A:B":{"__proto__":"y"}}}');
  assert.equal({}.x, undefined);
  assert.equal(Object.getPrototypeOf(tables), Object.prototype);
  assert.equal(Object.getPrototypeOf(tables['A:B']), Object.prototype);
});
