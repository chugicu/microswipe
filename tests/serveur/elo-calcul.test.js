// Tests 8 à 23 du lot 401 : formule, tranches, effet d'une réponse. Les nombres attendus sont ceux de la spec. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { E, QUESTIONS_ELO_DE_TEST, REGLAGES_ELO_DE_TEST } from './elo-donnees-de-test.js';

const lire = (champs = {}) => E.lireReglagesElo({ ...REGLAGES_ELO_DE_TEST, ...champs }).reglages;
const LUS = lire();
const INFOS = E.indexerQuestionsElo(QUESTIONS_ELO_DE_TEST);
const NEUF = { elo: 1000, reponsesComptees: 0 };
const STABLE = { elo: 1000, reponsesComptees: 5 };
const effet = ({ q = 'Q-000001', ...champs } = {}, lus = LUS) => E.calculerEffetElo({
  mode: 'classé', reTest: false, resultat: 1, reponsesProposees: 2, interne: STABLE, question: null, info: INFOS[q] ?? null, dejaVue: false, ...champs,
}, lus);
const proche = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} au lieu de ${b}`);
const interne = (elo, reponsesComptees) => ({ elo, reponsesComptees });
const question = (elo, reponsesComptees, tauxDeReussite) => ({ elo, reponsesComptees, tauxDeReussite });
function rienNeBouge(e, motif, vue, entree = STABLE) {
  assert.deepEqual([e.motif, e.probabilite, e.interneBouge, e.questionEtalonnee, e.vue], [motif, null, false, false, vue]);
  assert.deepEqual(e.interne, entree);
}

test('8. formule avec chaque valeur de c', () => {
  assert.deepEqual([2, 3, 4, 5].map(E.chanceAuHasard), [0.5, 1 / 3, 0.25, 0.2]);
  for (const mauvais of [1, 0, 2.5, '2', null]) assert.equal(E.chanceAuHasard(mauvais), null);
  [[2, 0.75], [3, 0.666666666667], [4, 0.625], [5, 0.6]].forEach(([n, p]) => proche(E.probabiliteDeReussite(1000, 1000, E.chanceAuHasard(n)), p));
  proche(E.probabiliteDeReussite(1400, 1000, 0.5), 0.954545454545);
  proche(E.probabiliteDeReussite(1000, 1400, 0.25), 0.318181818182);
});

test('9. la probabilité reste entre c et 1, croît avec l\'interne, décroît avec la question', () => {
  const elos = [600, 900, 1000, 1200, 1700];
  for (const c of [0.5, 0.2]) {
    for (const fixe of elos) {
      const parInterne = elos.map((e) => E.probabiliteDeReussite(e, fixe, c));
      const parQuestion = elos.map((e) => E.probabiliteDeReussite(fixe, e, c));
      for (const p of [...parInterne, ...parQuestion]) assert.ok(p > c && p < 1);
      for (let i = 1; i < elos.length; i += 1) assert.ok(parInterne[i] > parInterne[i - 1] && parQuestion[i] < parQuestion[i - 1]);
    }
  }
});

test('10. arrondis', () => {
  assert.deepEqual([1009.466, 1000].map(E.arrondirElo), [1009.47, 1000]);
  assert.deepEqual([2 / 3, 0, 1, 0.875].map(E.normaliserResultatElo), [0.666667, 0, 1, 0.875]);
  for (const mauvais of [-0.1, 1.1, NaN, '1']) assert.equal(E.normaliserResultatElo(mauvais), null);
});

test('11. K décroissant', () => {
  assert.deepEqual([0, 4, 5, 9, 10, 1000].map((n) => E.kDeLaTranche(LUS.kInterne, n)), [40, 40, 20, 20, 10, 10]);
});

test('12. departDeLaQuestion', () => {
  const depart = (n) => E.departDeLaQuestion(INFOS[`Q-0000${n}`], LUS);
  assert.deepEqual(depart('01'), { motif: null, depart: 1000, plancher: null });
  assert.deepEqual(depart('07'), { motif: null, depart: 1200, plancher: 1100 });
  assert.deepEqual(depart('08'), { motif: null, depart: 1300, plancher: 1300 });
  assert.deepEqual([depart('10'), depart('11'), depart('12')], [{ motif: 'palier_illisible' }, { motif: 'palier_illisible' }, { motif: 'plancher_illisible' }]);
  assert.deepEqual(E.departDeLaQuestion({ palier: 'constructor', plancher: '', simplifiee: false }, LUS), { motif: 'palier_illisible' });
});

test('13. classé, interne neuf', () => {
  for (const [resultat, elo] of [[1, 1010], [0, 970]]) {
    const e = effet({ interne: NEUF, resultat });
    assert.deepEqual(e.interne, interne(elo, 1));
    assert.deepEqual([e.motif, e.interneBouge, e.questionEtalonnee, e.question, e.vue, e.probabilite], [null, true, false, null, true, 0.75]);
  }
});

test('14. classé, interne stabilisé', () => {
  const e = effet({ reponsesProposees: 4 });
  assert.deepEqual([e.interne, e.question], [interne(1007.5, 6), question(997, 1, 1)]);
});

test('15. score partiel', () => {
  const e = effet({ resultat: 0.875 });
  assert.deepEqual([e.interne, e.question], [interne(1002.5, 6), question(999, 1, 0.875)]);
});

test('16. campagne', () => {
  for (const [resultat, attendue] of [[0, question(1006, 1, 0)], [1, question(998, 1, 1)]]) {
    const e = effet({ mode: 'campagne', resultat });
    assert.deepEqual([e.question, e.interne, e.interneBouge], [attendue, STABLE, false]);
  }
});

test('17. période provisoire', () => {
  const quatre = interne(1000, 4);
  for (const mode of ['campagne', 'entraînement']) rienNeBouge(effet({ mode, interne: quatre }), null, true, quatre);
  const e = effet({ interne: quatre });
  assert.deepEqual([e.interneBouge, e.interne.reponsesComptees, e.questionEtalonnee], [true, 5, false]);
});

test('18. première réponse seule étalonnée', () => {
  rienNeBouge(effet({ mode: 'campagne', dejaVue: true }), null, true);
  const e = effet({ dejaVue: true });
  assert.deepEqual([e.interneBouge, e.questionEtalonnee, e.question], [true, false, null]);
});

test('19. poids de l\'entraînement', () => {
  const e = effet({ mode: 'entraînement', resultat: 0 });
  assert.deepEqual([e.question, e.interne], [question(1003, 1, 0), STABLE]);
  rienNeBouge(effet({ mode: 'entraînement', resultat: 0 }, lire({ 'elo.question.poids_entrainement': '0' })), null, true);
});

test('20. modes sans effet, mode inconnu, re-test', () => {
  for (const mode of ['sprint', 'survie', 'jour', 'duel']) for (const q of ['Q-000001', 'Q-000010']) rienNeBouge(effet({ mode, q }), null, true);
  rienNeBouge(effet({ mode: 'post-test' }), null, false);
  for (const mode of ['test', 'autre', 'constructor']) rienNeBouge(effet({ mode }), 'mode_inconnu', false);
  assert.equal(Object.keys(E.EFFETS_ELO_PAR_MODE).length, 9);
  for (const mode of Object.keys(E.EFFETS_ELO_PAR_MODE)) for (const dejaVue of [true, false]) rienNeBouge(effet({ mode, dejaVue, reTest: true }), null, dejaVue);
});

test('21. pré-test', () => {
  const e = effet({ mode: 'pré-test', interne: NEUF, q: 'Q-000007', reponsesProposees: 4 });
  assert.deepEqual([e.interne, e.questionEtalonnee, e.vue], [interne(1022.79, 1), false, false]);
});

test('22. question simplifiée non étalonnée', () => {
  rienNeBouge(effet({ mode: 'campagne', q: 'Q-000009' }), null, true);
  const avant = question(1300, 4, 0.5);
  const e = effet({ q: 'Q-000009', question: avant });
  assert.deepEqual([e.interne, e.question, e.questionEtalonnee], [interne(1005, 6), avant, false]);
});

test('23. plancher respecté et cas sans effet', () => {
  const campagne = (elo) => effet({ mode: 'campagne', interne: interne(1101, 5), q: 'Q-000007', question: question(elo, 1, 0) });
  assert.deepEqual(campagne(1101).question, question(1100, 2, 0.5));
  proche(campagne(1050).probabilite, E.probabiliteDeReussite(1101, 1100, 0.5));

  const motifs = [
    [{ q: 'Q-000010' }, 'palier_illisible'], [{ q: 'Q-000012' }, 'plancher_illisible'], [{ info: null }, 'question_inconnue'],
    [{ reponsesProposees: 1 }, 'hasard_inconnu'], [{ reponsesProposees: null }, 'hasard_inconnu'], [{ resultat: 1.5 }, 'resultat_illisible'],
    [{ q: 'Q-000010', reponsesProposees: null }, 'palier_illisible'],
  ];
  for (const [champs, motif] of motifs) rienNeBouge(effet(champs), motif, true);

  const entree = { mode: 'classé', reTest: false, resultat: 1, reponsesProposees: 2, interne: { ...STABLE }, question: question(1010, 1, 1), info: { ...INFOS['Q-000001'] }, dejaVue: false };
  const lus = lire();
  const avant = structuredClone([entree, lus]);
  assert.equal(E.calculerEffetElo(entree, lus).questionEtalonnee, true);
  assert.deepEqual([entree, lus], avant);
});
