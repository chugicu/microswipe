// Tests 1 à 15 du lot 402 : conversions, calcul d'un paquet et traitement `elo`, données fictives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { copie, mondeElo, S } from './aide-elo.js';
import { QUESTIONS_ELO_DE_TEST, REGLAGES_ELO_DE_TEST, SUITE_S, reponse } from './elo-donnees-de-test.js';

const lignes = (paires) => paires.map(([cle, Valeur], i) => ({ numero: i + 2, valeurs: { 'Clé': cle, Valeur } }));
const code = (fn) => { try { fn(); } catch (e) { return S.codeDeLErreur(e); } return null; };
const LUS = S.lireReglagesElo(REGLAGES_ELO_DE_TEST).reglages;
const QUESTIONS = S.indexerQuestionsElo(QUESTIONS_ELO_DE_TEST);
const lot = (champs) => S.calculerLotElo({
  idCompte: 'compte-A', reponses: SUITE_S, reglagesLus: LUS, questions: QUESTIONS, interne: null, etatsDesQuestions: {}, vues: [], ...champs,
});

test('1. reglagesDepuisLignes et données de l’essai', () => {
  const paires = Object.entries(REGLAGES_ELO_DE_TEST);
  assert.deepEqual(S.reglagesDepuisLignes(lignes([...paires.map(([c, v]) => [` ${c} `, ` ${v} `]), ['', 'x']])), REGLAGES_ELO_DE_TEST);
  const double = S.reglagesDepuisLignes(lignes([...paires, ['elo.interne.k', '0:40']]));
  assert.equal(double['elo.interne.k'], null);
  assert.deepEqual(S.lireReglagesElo(double), { valide: false, defauts: [{ cle: 'elo.interne.k', defaut: 'illisible' }] });
  assert.deepEqual(S.donneesDEssaiElo(), { reglages: REGLAGES_ELO_DE_TEST, questions: QUESTIONS_ELO_DE_TEST });
  assert.deepEqual(S.DESCRIPTIONS_DES_REGLAGES_ELO.map((d) => d.cle), S.CLES_REGLAGES_ELO);
});

test('2. numeroDeQuestion et idDeQuestion', () => {
  assert.equal(S.numeroDeQuestion('Q-000412'), 412);
  for (const id of ['Q-412', 'q-000412', '']) assert.equal(S.numeroDeQuestion(id), null);
  assert.equal(S.idDeQuestion(412), 'Q-000412');
  for (const n of [1, 999999]) assert.equal(S.numeroDeQuestion(S.idDeQuestion(n)), n);
});

test('3. vues dans le Suivi', () => {
  assert.deepEqual(S.lireVuesDuSuivi({ v: 1 }), []);
  assert.deepEqual(S.lireVuesDuSuivi({ vues: [1, 2] }), [1, 2]);
  for (const vues of ['1', [1, '2'], [-1], [1.5]]) assert.equal(code(() => S.lireVuesDuSuivi({ vues })), 'vues_illisibles');
  const etat = { v: 1, installations: { a: 3 }, autre: 'gardé', vues: [9] };
  const avant = copie(etat);
  assert.deepEqual(S.ecrireVuesDansLeSuivi(etat, [12, 2, 2, 1]), { ...avant, vues: [1, 2, 12] });
  assert.deepEqual(etat, avant);
});

test('4. états depuis Scores et Etalonnage', () => {
  const scores = (ELO, n) => S.etatInterneDepuisScores({ numero: 2, valeurs: { ELO, 'Réponses comptées': n } });
  assert.equal(S.etatInterneDepuisScores(null), null);
  assert.equal(scores('', ''), null);
  assert.deepEqual(scores('1012.37', '3'), { elo: 1012.37, reponsesComptees: 3 });
  assert.deepEqual(scores(1012.37, 3), { elo: 1012.37, reponsesComptees: 3 });
  for (const [elo, n] of [['abc', '3'], ['1000', ''], ['1000', '-1'], ['1000', '1.5']]) assert.equal(code(() => scores(elo, n)), 'scores_illisible');
  const question = (ELO, n, taux) => S.etatQuestionDepuisEtalonnage({ numero: 2, valeurs: { ELO, 'Réponses comptées': n, 'Taux de réussite': taux } });
  assert.deepEqual(question('998.05', '1', '0.5'), { elo: 998.05, reponsesComptees: 1, tauxDeReussite: 0.5 });
  assert.equal(question('', '', ''), null);
  for (const cas of [['abc', '1', '1'], ['998', '', '1'], ['998', '1.5', '1'], ['998', '1', ''], ['998', '1', 'x']]) assert.equal(code(() => question(...cas)), 'etalonnage_illisible');
});

test('5. lotDemandeLesQuestions', () => {
  const pour = (...modes) => S.lotDemandeLesQuestions(modes.map((mode) => reponse({ mode })));
  for (const mode of ['classé', 'campagne', 'entraînement', 'pré-test']) assert.equal(pour(mode), true, mode);
  for (const mode of ['sprint', 'survie', 'jour', 'duel', 'post-test', 'inconnu']) assert.equal(pour(mode), false, mode);
  assert.equal(S.lotDemandeLesQuestions([reponse({ reTest: true })]), false);
  assert.equal(pour('sprint', 'classé'), true);
});

test('6. suite S en un paquet', () => {
  assert.deepEqual(lot(), {
    interne: { elo: 1014.33, reponsesComptees: 6 },
    provisoire: false,
    interneAEcrire: true,
    questions: { 'Q-000006': { elo: 998.05, reponsesComptees: 1, tauxDeReussite: 1 } },
    vues: [1, 2, 3, 4, 5, 6],
    vuesChangees: true,
    sansEffet: {},
  });
});

test('7. suite S en deux paquets, par le texte des cellules', () => {
  const un = lot({ reponses: SUITE_S.slice(0, 3) });
  assert.deepEqual(un.interne, { elo: 989.14, reponsesComptees: 3 });
  const interne = S.etatInterneDepuisScores({ numero: 2, valeurs: S.cellulesDeScores(un.interne, un.provisoire, 'x') });
  const deux = lot({ reponses: SUITE_S.slice(3), interne, etatsDesQuestions: un.questions, vues: un.vues });
  const entier = lot();
  assert.deepEqual([deux.interne, deux.questions, deux.vues], [entier.interne, entier.questions, entier.vues]);
});

test('8. executerTraitementElo, suite S', () => {
  const m = mondeElo();
  const etat = m.traiter(SUITE_S, { etatSuivi: { v: 1, installations: { k3f9x2ab7q: 6 } } });
  assert.deepEqual(m.onglets.Scores, [{
    'ID compte': 'compte-A', ELO: '1014.33', Provisoire: 'non', 'Réponses comptées': '6', 'Étoiles': '', Records: '', 'Calculé le': '2027-01-12T15:00:00.000Z',
  }]);
  assert.deepEqual(m.onglets.Etalonnage, [{
    Question: 'Q-000006', ELO: '998.05', 'Réponses comptées': '1', 'Taux de réussite': '1', 'Calculé le': '2027-01-12T15:00:00.000Z',
  }]);
  assert.deepEqual(etat, { v: 1, installations: { k3f9x2ab7q: 6 }, vues: [1, 2, 3, 4, 5, 6] });
  assert.ok(m.appels.indexOf('ecrireEtalonnage') < m.appels.indexOf('ecrireScores'));
});

test('9. réglages invalides : rien n’est lu ni écrit', () => {
  const m = mondeElo({ reglages: { ...REGLAGES_ELO_DE_TEST, 'elo.interne.k': '' } });
  assert.equal(m.traiter(SUITE_S), undefined);
  assert.deepEqual(m.appels, ['lireReglagesBruts']);
  assert.equal(m.note.raison, 'reglages_invalides');
  assert.deepEqual(m.onglets, {});
});

test('10. empreinte et notes', () => {
  const m = mondeElo();
  const suite = m.traiter([SUITE_S[0]]);
  assert.deepEqual(m.notes, ['premier_calcul']);
  assert.equal(m.empreinte, S.empreinteDesReglagesElo(REGLAGES_ELO_DE_TEST));
  assert.equal(m.scores().ELO, '1010');
  m.traiter([SUITE_S[1]], { etatSuivi: suite });
  assert.deepEqual(m.notes, ['premier_calcul']);
  assert.equal(m.appels.filter((a) => a === 'ecrireEmpreinte').length, 1);
  m.reglages['elo.interne.k'] = '0:0';
  const avant = m.scores().ELO;
  m.traiter([SUITE_S[2]], { etatSuivi: suite });
  assert.deepEqual([m.scores().ELO, m.scores()['Réponses comptées']], [avant, '3']);
  assert.equal(m.empreinte, S.empreinteDesReglagesElo(m.reglages));
  assert.equal(m.note.raison, 'premier_calcul');
  const autre = mondeElo();
  autre.empreinte = 'ancienne';
  autre.traiter([SUITE_S[0]]);
  assert.equal(autre.note.raison, 'reglages_modifies');
});

test('11. sprint seul : ni Questions ni Etalonnage', () => {
  const m = mondeElo();
  const etat = m.traiter([reponse({ mode: 'sprint' })]);
  assert.ok(!m.appels.includes('lireQuestions') && !m.appels.includes('lireEtalonnage'));
  const { ELO, Provisoire, 'Réponses comptées': n } = m.scores();
  assert.deepEqual([ELO, Provisoire, n], ['1000', 'oui', '0']);
  assert.deepEqual(etat.vues, [1]);
});

test('12. pré-test', () => {
  const m = mondeElo();
  assert.equal(m.traiter([reponse({ mode: 'pré-test', question: 'Q-000007', reponsesProposees: 4 })]), undefined);
  const { ELO, Provisoire, 'Réponses comptées': n } = m.scores();
  assert.deepEqual([ELO, Provisoire, n], ['1022.79', 'oui', '1']);
  assert.equal(m.onglets.Etalonnage, undefined);
});

test('13. l’ordre de réception fait le résultat', () => {
  const jouer = (ordre) => {
    const m = mondeElo();
    m.ajouter('Scores', { 'ID compte': 'compte-A', ELO: '1200', Provisoire: 'non', 'Réponses comptées': '5' });
    m.ajouter('Scores', { 'ID compte': 'compte-B', ELO: '800', Provisoire: 'non', 'Réponses comptées': '5' });
    ordre.forEach((idCompte) => m.traiter([reponse({ mode: 'campagne', resultat: idCompte === 'compte-A' ? 0 : 1 })], { idCompte }));
    const { ELO, 'Réponses comptées': n, 'Taux de réussite': taux } = m.question('Q-000001');
    assert.equal(m.onglets.Etalonnage.length, 1);
    return [ELO, n, taux];
  };
  assert.deepEqual(jouer(['compte-A', 'compte-B']), ['1003.97', '2', '0.5']);
  assert.deepEqual(jouer(['compte-B', 'compte-A']), ['1004.01', '2', '0.5']);
});

test('14. erreurs : notées puis relancées', () => {
  const m = mondeElo();
  m.dependances.ecrireScores = () => { throw new Error('boum'); };
  assert.throws(() => m.traiter(SUITE_S), /boum/);
  assert.deepEqual(m.notes, ['premier_calcul', 'ecriture_interrompue']);
  const illisible = mondeElo();
  illisible.ajouter('Scores', { 'ID compte': 'compte-A', ELO: 'abc', 'Réponses comptées': '3' });
  assert.equal(code(() => illisible.traiter(SUITE_S)), 'scores_illisible');
  assert.equal(illisible.notes.at(-1), 'etat_illisible');
  const vues = mondeElo();
  assert.equal(code(() => vues.traiter(SUITE_S, { etatSuivi: { v: 1, installations: {}, vues: 'x' } })), 'vues_illisibles');
  assert.equal(vues.notes.at(-1), 'etat_illisible');
  for (const cas of [illisible, vues]) assert.ok(!cas.appels.some((a) => ['ecrireScores', 'ecrireEtalonnage'].includes(a)));
});

test('15. Étoiles et Records intacts, aucun paramètre modifié, paquet vide', () => {
  const m = mondeElo();
  // Ligne créée par le lot 310 : colonnes ELO vides.
  m.ajouter('Scores', { 'ID compte': 'compte-A', 'Étoiles': '12', Records: 'texte fictif' });
  m.ajouter('Etalonnage', { Question: 'Q-000006' });
  const reponses = copie(SUITE_S);
  const etatSuivi = { v: 1, installations: {}, vues: [412] };
  assert.deepEqual(m.traiter(reponses, { etatSuivi }).vues, [1, 2, 3, 4, 5, 6, 412]);
  assert.deepEqual([reponses, etatSuivi], [SUITE_S, { v: 1, installations: {}, vues: [412] }]);
  assert.deepEqual([m.scores().ELO, m.scores()['Étoiles'], m.scores().Records], ['1014.33', '12', 'texte fictif']);
  assert.equal(m.onglets.Scores.length, 1);
  assert.deepEqual(m.onglets.Etalonnage.map((l) => l.ELO), ['998.05'], 'la ligne vidée est reprise');
  const entree = { idCompte: 'compte-A', reponses, reglagesLus: LUS, questions: QUESTIONS, interne: { elo: 1200, reponsesComptees: 9 }, etatsDesQuestions: { 'Q-000001': { elo: 990, reponsesComptees: 1, tauxDeReussite: 1 } }, vues: [] };
  const avant = copie(entree);
  S.calculerLotElo(entree);
  assert.deepEqual(entree, avant);
  const vide = mondeElo();
  assert.equal(vide.traiter([]), undefined);
  assert.deepEqual(vide.appels, []);
});
