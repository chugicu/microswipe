// Tests 1 à 9 du lot 403 : fonctions pures du recalcul complet de l'ELO, données fictives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { copie, S } from './aide-elo.js';
import { E, QUESTIONS_ELO_DE_TEST, REGLAGES_ELO_DE_TEST } from './elo-donnees-de-test.js';

const LUS = E.lireReglagesElo(REGLAGES_ELO_DE_TEST).reglages;
const QUESTIONS = E.indexerQuestionsElo(QUESTIONS_ELO_DE_TEST);
const nouvelEtat = (annees = [2027]) => S.creerEtatDeRecalcul('empreinte', annees, '2027-01-12T00:00:00.000Z', 'compte-A', 0);
const code = (fn) => { try { fn(); } catch (e) { return S.codeDeLErreur(e); } return null; };
const ligne = (numero, champs = {}, installation = 'k3f9x2ab7q') => ({
  ID: `${installation}-${String(numero).padStart(6, '0')}`, 'ID compte': 'compte-A', Question: 'Q-000001', Mode: 'classé', 'Résultat': 1, 'Re-test': 'non', 'Réponses proposées': 2, ...champs,
});
const lire = (lignes, etat = nouvelEtat()) => { S.appliquerLignesDuJournal(etat, lignes, QUESTIONS, LUS); return etat; };
const suiteS = () => [1, 1, 0, 1, 1, 1].map((r, i) => ligne(i + 1, { Question: `Q-00000${i + 1}`, 'Résultat': String(r) }));

test('1. listerAnneesDuJournal', () => {
  assert.deepEqual(S.listerAnneesDuJournal(['JOURNAL_2028', 'JOURNAL_2027', 'ID_CONTENU', 'JOURNAL_27', 'ESSAI_JOURNAL_2027']), [2027, 2028]);
});

test('2. completerLesAnnees', () => {
  const etat = nouvelEtat([2027]);
  S.completerLesAnnees(etat, [2027, 2028]);
  assert.deepEqual(etat.annees, [2027, 2028]);
  assert.equal(code(() => S.completerLesAnnees(etat, [2026, 2027, 2028])), 'journal_inattendu');
});

test('3. doublons, lignes illisibles, cellules inattendues', () => {
  const doublons = lire([ligne(1), ligne(2, { Question: 'Q-000002' }), ligne(3, { Question: 'Q-000003' }), ligne(3, { Question: 'Q-000003' }), ligne(2, { Question: 'Q-000004' })]);
  assert.deepEqual([doublons.doublons, doublons.elo.internes['compte-A'].reponsesComptees, doublons.lignesLues], [2, 3, 5]);
  const croises = lire([ligne(1), ligne(1, {}, 'autreinst1'), ligne(1, { 'ID compte': 'compte-B' })]);
  assert.equal(croises.doublons, 0);
  assert.deepEqual([croises.elo.internes['compte-A'].reponsesComptees, croises.elo.internes['compte-B'].reponsesComptees], [2, 1]);
  assert.equal(lire([ligne(1, { ID: 'mauvais' }), ligne(1, { 'ID compte': '' })]).lignesIllisibles, 2);
  assert.equal(lire([ligne(1, { 'Re-test': 'oui' })]).elo.internes['compte-A'].reponsesComptees, 0);
  const sansHasard = lire([ligne(1, { 'Réponses proposées': '' })]);
  assert.deepEqual([sansHasard.elo.sansEffet, sansHasard.elo.vues], [{ hasard_inconnu: 1 }, { 'compte-A': { 'Q-000001': true } }]);
  assert.deepEqual(lire([ligne(1, { 'Résultat': '' })]).elo.sansEffet, { resultat_illisible: 1 });
});

test('4. suite S', () => {
  const { elo } = lire(suiteS());
  assert.deepEqual(elo.internes['compte-A'], { elo: 1014.33, reponsesComptees: 6 });
  assert.deepEqual(elo.questions, { 'Q-000006': { elo: 998.05, reponsesComptees: 1, tauxDeReussite: 1 } });
});

test('5. avancerLaPosition, et reprise au bout de la dernière année', () => {
  const etat = nouvelEtat([2027, 2028]);
  S.avancerLaPosition(etat, 7, 7);
  assert.deepEqual(etat.position, { rang: 0, ligne: 9 });
  S.avancerLaPosition(etat, 3, 7);
  assert.deepEqual(etat.position, { rang: 1, ligne: 2 });
  S.reprendreLaDerniereAnnee(etat);
  assert.deepEqual(etat.position, { rang: 1, ligne: 2 }, 'pas à la fin : rien ne bouge');
  S.avancerLaPosition(etat, 4, 7);
  assert.equal(S.estALaFin(etat), true);
  S.reprendreLaDerniereAnnee(etat);
  assert.deepEqual(etat.position, { rang: 1, ligne: 6 });
});

test('6. questionsChangees', () => {
  const etat = lire([ligne(1), ligne(2, { Question: 'Q-000008' }), ligne(3, { Question: 'Q-000099' })]);
  assert.equal(S.questionsChangees(etat, QUESTIONS), false);
  const avec = (id, champs) => ({ ...QUESTIONS, [id]: { ...QUESTIONS[id], ...champs } });
  assert.equal(S.questionsChangees(etat, avec('Q-000001', { palier: 'facile' })), true);
  assert.equal(S.questionsChangees(etat, avec('Q-000008', { plancher: '' })), true);
  assert.equal(S.questionsChangees(etat, avec('Q-000001', { simplifiee: true })), true);
  assert.equal(S.questionsChangees(etat, avec('Q-000002', { palier: 'facile' })), false);
  const { 'Q-000001': _, ...sans } = QUESTIONS;
  assert.equal(S.questionsChangees(etat, sans), true);
});

test('7. ecrituresDeLaBascule', () => {
  const etat = lire([...suiteS(), ligne(1, { 'ID compte': 'compte-B' })]);
  const onglet = (enTete, objets) => ({ enTete, lignes: objets.map((o, i) => ({ numero: i + 2, valeurs: Object.fromEntries(enTete.map((n) => [n, o[n] ?? ''])) })) });
  const enTeteScores = [...S.EN_TETE_SCORES, 'Autre'];
  const pleine = { ELO: '900', Provisoire: 'oui', 'Réponses comptées': '2', 'Calculé le': 'x' };
  const scores = onglet(enTeteScores, [
    { 'ID compte': 'compte-A', ...pleine, 'Étoiles': '12', Records: 'texte fictif', Autre: 'gardé' },
    { 'ID compte': 'compte-C', ...pleine, 'Étoiles': '3' },
    { 'ID compte': 'compte-A', ...pleine, 'Étoiles': '4' },
    { 'ID compte': 'compte-D', 'Étoiles': '5' },
  ]);
  const etalonnage = onglet(S.EN_TETE_ETALONNAGE, [{ Question: 'Q-000001', ELO: '990', 'Réponses comptées': '1', 'Taux de réussite': '1', 'Calculé le': 'x' }]);
  const suivi = [
    { idCompte: 'compte-A', numero: 2, etatSuivi: { v: 1, installations: { a: 9 }, autre: 'gardé', vues: [77] } },
    { idCompte: 'compte-C', numero: 3, etatSuivi: { v: 1, installations: {}, vues: [5] } },
  ];
  const entrees = copie([etat, scores, etalonnage, suivi]);
  const rendu = S.ecrituresDeLaBascule(etat, scores, etalonnage, suivi, LUS, 'D');
  assert.deepEqual(rendu.scores, {
    entieres: [
      { numero: 2, valeurs: ['compte-A', '1014.33', 'non', '6', '12', 'texte fictif', 'D', 'gardé'] },
      { numero: 3, valeurs: ['compte-C', '', '', '', '3', '', '', ''] },
      { numero: 4, valeurs: ['compte-A', '', '', '', '4', '', '', ''] },
    ],
    nouvelles: [['compte-B', '1010', 'oui', '1', '', '', 'D', '']],
  });
  assert.deepEqual(rendu.etalonnage, {
    entieres: [{ numero: 2, valeurs: ['Q-000001', '', '', '', ''] }],
    nouvelles: [['Q-000006', '998.05', '1', '1', 'D']],
  });
  assert.deepEqual(rendu.suivi, [
    { idCompte: 'compte-A', numero: 2, etatSuivi: { v: 1, installations: { a: 9 }, autre: 'gardé', vues: [1, 2, 3, 4, 5, 6] } },
    { idCompte: 'compte-C', numero: 3, etatSuivi: { v: 1, installations: {}, vues: [] } },
    { idCompte: 'compte-B', numero: null, etatSuivi: { v: 1, installations: {}, vues: [1] } },
  ]);
  assert.deepEqual(copie([etat, scores, etalonnage, suivi]), entrees, 'aucun paramètre modifié');
  const sansOnglet = S.ecrituresDeLaBascule(etat, null, null, [], LUS, 'D');
  assert.deepEqual([sansOnglet.scores.entieres, sansOnglet.scores.nouvelles.length, sansOnglet.etalonnage.nouvelles.length], [[], 2, 1]);
});

test('8. resumeDuRecalcul : des nombres seulement', () => {
  const etat = lire([...suiteS(), ligne(6), ligne(1, { ID: '' })]);
  assert.deepEqual(S.resumeDuRecalcul(etat), { reponses: 6, internes: 1, questions: 1, doublons: 1, lignesIllisibles: 1, redemarrages: 0, sansEffet: {} });
});

test('9. état JSON simple, aucun paramètre modifié', () => {
  const entier = lire(suiteS());
  const debut = lire(suiteS().slice(0, 4));
  assert.deepEqual(copie(debut), debut);
  assert.deepEqual(lire(suiteS().slice(4), copie(debut)), entier);
  const lignes = suiteS();
  const avant = copie([lignes, QUESTIONS, LUS]);
  lire(lignes);
  const annees = Object.freeze([2027, 2028]);
  S.completerLesAnnees(nouvelEtat(annees), annees);
  assert.deepEqual(copie([lignes, QUESTIONS, LUS]), avant);
  const gele = Object.freeze(copie(entier));
  S.questionsChangees(gele, QUESTIONS);
  S.resumeDuRecalcul(gele);
  S.avancementDuRecalcul(gele);
  assert.deepEqual(gele, copie(entier));
});

test('journal fictif de l’essai : tous les cas annoncés', () => {
  const [un, deux] = S.journalFictifDuRecalcul();
  assert.deepEqual([un.annee, deux.annee], [2001, 2002]);
  const lignes = [...un.lignes, ...deux.lignes];
  const distincts = (nom) => new Set(lignes.map((l) => l[nom])).size;
  assert.deepEqual([lignes.length, distincts('ID'), distincts('ID compte'), distincts('Question')], [120, 117, 3, 12]);
  assert.deepEqual([...new Set(lignes.map((l) => l.Mode))].sort(), Object.keys(E.EFFETS_ELO_PAR_MODE).sort());
  assert.ok(lignes.some((l) => l['Re-test'] === 'oui'));
  assert.equal(new Set(lignes.filter((l) => l['Réponses proposées'] === '').map((l) => l.ID)).size, 1);
  assert.ok(lignes.every((l) => Object.keys(l).every((nom) => S.EN_TETE_REPONSES.includes(nom))));
});
