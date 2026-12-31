// Tests 24 à 30 du lot 401 : état en mémoire, rejeu, volume, et structure du fichier (critères 2 à 5). Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paquetInternesFictif } from '../../client/donnees-fictives/paquets-fictifs.js';
import { E, QUESTIONS_ELO_DE_TEST, REGLAGES_ELO_DE_TEST, reponse, reponsesFictives, SUITE_S } from './elo-donnees-de-test.js';

const QUESTIONS = E.indexerQuestionsElo(QUESTIONS_ELO_DE_TEST);
const LUS = E.lireReglagesElo(REGLAGES_ELO_DE_TEST).reglages;
const rejouer = (reponses) => E.rejouerReponsesElo(reponses, QUESTIONS, REGLAGES_ELO_DE_TEST).etat;
const appliquer = (etat, reponses) => {
  reponses.forEach((r) => E.appliquerReponseElo(etat, r, QUESTIONS, LUS));
  return etat;
};
const etatPrepare = (internes) => ({ ...E.creerEtatElo(), internes });
const stable = (elo) => ({ elo, reponsesComptees: 5 });

test('24. suite en classé', () => {
  assert.deepEqual(SUITE_S.map((_, i) => rejouer(SUITE_S.slice(0, i + 1)).internes['compte-A'].elo), [1010, 1019.71, 989.14, 999.45, 1009.47, 1014.33]);
  const fin = rejouer(SUITE_S);
  assert.equal(fin.internes['compte-A'].reponsesComptees, 6);
  assert.deepEqual(fin.questions, { 'Q-000006': { elo: 998.05, reponsesComptees: 1, tauxDeReussite: 1 } });
  assert.deepEqual(Object.keys(fin.vues['compte-A']), SUITE_S.map((r) => r.question));
});

test('25. interne créé à sa première réponse', () => {
  const sprint = rejouer([reponse({ idCompte: 'compte-B', mode: 'sprint' })]);
  assert.deepEqual(sprint, { v: 1, internes: { 'compte-B': { elo: 1000, reponsesComptees: 0 } }, questions: {}, vues: { 'compte-B': { 'Q-000001': true } }, sansEffet: {} });
  const reTest = rejouer([reponse({ idCompte: 'compte-B', reTest: true })]);
  assert.deepEqual([reTest.internes, reTest.vues], [{ 'compte-B': { elo: 1000, reponsesComptees: 0 } }, {}]);
});

test('26. ordre de réception', () => {
  const a = reponse({ mode: 'campagne', resultat: 0 });
  const b = reponse({ idCompte: 'compte-B', mode: 'campagne', resultat: 1 });
  const elos = (ordre) => {
    const etat = etatPrepare({ 'compte-A': stable(1200), 'compte-B': stable(800) });
    const suite = ordre.map((r) => appliquer(etat, [r]).questions['Q-000001'].elo);
    assert.deepEqual([etat.questions['Q-000001'].reponsesComptees, etat.questions['Q-000001'].tauxDeReussite], [2, 0.5]);
    return suite;
  };
  assert.deepEqual(elos([a, b]), [1007.04, 1003.97]);
  assert.deepEqual(elos([b, a]), [996.96, 1004.01]);
});

test('27. première réponse, tous modes confondus', () => {
  const r = (question, mode, reTest = false) => reponse({ question, mode, reTest });
  const etat = appliquer(etatPrepare({ 'compte-A': stable(1000) }), [r('Q-000001', 'sprint'), r('Q-000001', 'campagne')]);
  assert.deepEqual(etat.questions, {});
  appliquer(etat, [r('Q-000002', 'pré-test')]);
  assert.equal(etat.questions['Q-000002'], undefined);
  appliquer(etat, [r('Q-000002', 'campagne'), r('Q-000003', 'campagne'), r('Q-000003', 'campagne', true), r('Q-000003', 'campagne')]);
  assert.deepEqual([etat.questions['Q-000002'].reponsesComptees, etat.questions['Q-000003'].reponsesComptees], [1, 1]);
});

test('28. réponses sans effet', () => {
  const etat = rejouer([
    reponse({ mode: 'autre' }), reponse({ question: 'Q-999999' }), reponse({ question: 'Q-000010' }), reponse({ reponsesProposees: null }),
    reponse({ reTest: true }), reponse({ mode: 'sprint' }),
  ]);
  assert.deepEqual(etat.sansEffet, { mode_inconnu: 1, question_inconnue: 1, palier_illisible: 1, hasard_inconnu: 1 });
});

test('29. rejeu interrompu', () => {
  const reponses = reponsesFictives(200, { comptes: ['compte-A', 'compte-B'], questions: QUESTIONS_ELO_DE_TEST.map((q) => q.ID) });
  assert.equal(new Set(reponses.map((r) => r.mode)).size, 9);
  const entier = rejouer(reponses);
  assert.ok(Object.keys(entier.questions).length > 0);
  const moitie = JSON.parse(JSON.stringify(rejouer(reponses.slice(0, 100))));
  assert.deepEqual(appliquer(moitie, reponses.slice(100)), entier);
  assert.deepEqual(rejouer(reponses), entier);
  assert.deepEqual(E.rejouerReponsesElo(reponses, QUESTIONS, {}), { valide: false, defauts: E.lireReglagesElo({}).defauts });
});

test('30. volume et jeu de données', (t) => {
  const questions = Array.from({ length: 200 }, (_, i) => ({ ID: `Q-${String(i + 1).padStart(6, '0')}`, Palier: ['facile', 'moyen', 'difficile', 'avancé'][i % 4], Plancher: '', 'Simplifiée': 'non' }));
  const reponses = reponsesFictives(100000, { comptes: Array.from({ length: 50 }, (_, i) => `compte-${i}`), questions: questions.map((q) => q.ID) });
  const debut = performance.now();
  const { etat } = E.rejouerReponsesElo(reponses, E.indexerQuestionsElo(questions), REGLAGES_ELO_DE_TEST);
  const duree = Math.round(performance.now() - debut);
  t.diagnostic(`100 000 réponses rejouées en ${duree} ms`);
  assert.ok(duree < 30000);
  assert.equal(Object.keys(etat.internes).length, 50);

  const paquet = paquetInternesFictif();
  const lus = E.lireReglagesElo(paquet.reglages);
  assert.equal(lus.valide, true);
  const motifs = {};
  for (const info of Object.values(E.indexerQuestionsElo(paquet.questions))) {
    const { motif } = E.departDeLaQuestion(info, lus.reglages);
    if (motif !== null) motifs[motif] = (motifs[motif] ?? 0) + 1;
  }
  assert.deepEqual(motifs, {});
});

test('critères 2, 4 et 5 : ni service, ni heure, ni hasard ; aucun réglage ni nom de palier dans le moteur', () => {
  const source = readFileSync(new URL('../../serveur/logique/elo.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /SpreadsheetApp|DriveApp|PropertiesService|CacheService|Date|Math\.random|console/);
  assert.doesNotMatch(source, /facile|moyen|difficile|avancé/);
  const code = source.replace(/\/\/.*$/gm, '').replace(/\/\^.*?\$\//g, '').replace(/'[^']*'/g, '');
  assert.deepEqual([...new Set(code.match(/\b\d+(\.\d+)?\b/g))].sort(), ['0', '1', '10', '2', '4', '400', '6']);
});
