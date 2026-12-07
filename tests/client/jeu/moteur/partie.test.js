// Tests 23 à 37 du lot 201 : partie, score, étoiles, re-test et événements (données fictives).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../../client/jeu/moteur/niveau.js';
import {
  calculerEtoiles,
  calculerScore,
  creerPartie,
  estReussie,
  estTerminee,
  genererIdPartie,
  optionsDuNiveau,
  questionCourante,
  questionsARetester,
  repondre,
  repondreReTest,
  resumerPartie,
  tirerSansRemise,
} from '../../../../client/jeu/moteur/partie.js';
import { CHAMPS_EVENEMENT, avecCode, paquetDeTest, saisie, suiteFixe } from './paquet-de-test.js';

const ID = 'p4k2m9x7qa';
const index = indexerPaquet(paquetDeTest());
const options = (autres = {}) => ({ ...optionsDuNiveau(index, ID), ...autres });
const partie = (idNiveau, autres) => creerPartie(preparerNiveau(index, idNiveau), options(autres));

// Partie du test 29 : NIV-0001, deux bonnes réponses sur trois (la troisième est fausse).
function jouerNiv0001(autres) {
  let etat = partie('NIV-0001', autres);
  const pas = [];
  for (const reponse of ['Réponse 1', 'Réponse 1', 'Réponse 1']) {
    const resultat = repondre(etat, saisie(reponse));
    pas.push(resultat);
    etat = resultat.etat;
  }
  return { etat, pas };
}

test('23. genererIdPartie', () => {
  const modele = /^p[a-z0-9]{9}$/;
  assert.match(genererIdPartie(new Array(9).fill(0)), modele);
  assert.match(genererIdPartie(new Array(9).fill(255)), modele);
  assert.match(genererIdPartie([17, 200, 3, 99, 254, 36, 71, 128, 5]), modele);
  assert.equal(genererIdPartie([0, 1, 2, 3, 4, 5, 6, 7, 8]), 'pabcdefghi');
  assert.equal(genererIdPartie(new Uint8Array([35, 36, 0, 0, 0, 0, 0, 0, 0])), 'p9aaaaaaaa');
});

test('24. tirerSansRemise', () => {
  const elements = ['a', 'b', 'c', 'd', 'e'];
  assert.deepEqual(tirerSansRemise(elements, 3, () => 0), ['a', 'b', 'c']);
  // i = 0 : j = 2 ; i = 1 : j = 1 ; i = 2 : j = 4.
  const tires = tirerSansRemise(elements, 3, suiteFixe([0.5, 0, 0.99]));
  assert.deepEqual(tires, ['c', 'b', 'e']);
  assert.equal(new Set(tirerSansRemise(elements, 5, suiteFixe([0.7, 0.3, 0.9, 0.1, 0.5]))).size, 5);
  assert.deepEqual(elements, ['a', 'b', 'c', 'd', 'e']);
  assert.throws(() => tirerSansRemise(elements, 0, () => 0), avecCode('tirage_impossible'));
  assert.throws(() => tirerSansRemise(elements, 6, () => 0), avecCode('tirage_impossible'));
  // Nombre non entier passé directement.
  for (const nombre of [2.5, NaN, Infinity, '2', null, undefined]) {
    assert.throws(() => tirerSansRemise(elements, nombre, () => 0), avecCode('tirage_impossible'), String(nombre));
  }
  // Tirage hors de [0, 1) : jamais une position hors du tableau.
  for (const tire of [1, 1.5, -0.1, NaN, Infinity, undefined, null, '0.5']) {
    assert.throws(() => tirerSansRemise(elements, 3, () => tire), avecCode('tirage_impossible'), String(tire));
  }
  // Un tirage invalide au milieu de la série est aussi refusé.
  assert.throws(() => tirerSansRemise(elements, 3, suiteFixe([0.2, 1, 0.3])), avecCode('tirage_impossible'));
  assert.deepEqual(tirerSansRemise(elements, 1, () => 0.9999999999999999).length, 1);
  assert.deepEqual(elements, ['a', 'b', 'c', 'd', 'e']);
});

test('25. optionsDuNiveau', () => {
  assert.deepEqual(optionsDuNiveau(index, ID), {
    idPartie: ID, seuilsEtoiles: [60, 80, 100], seuilDeReussite: 60, tirage: null, reTestAutorise: true, modeTest: false,
  });
  const paquet = paquetDeTest();
  delete paquet.reglages['etoiles.seuil_2'];
  assert.throws(() => optionsDuNiveau(indexerPaquet(paquet), ID), avecCode('reglage_invalide'));
  const decroissant = paquetDeTest();
  decroissant.reglages['etoiles.seuil_1'] = '90';
  assert.throws(() => optionsDuNiveau(indexerPaquet(decroissant), ID), avecCode('reglage_invalide'));
});

test('26. creerPartie sur NIV-0001', () => {
  const niveau = preparerNiveau(index, 'NIV-0001');
  const etat = creerPartie(niveau, options());
  assert.deepEqual(etat, {
    v: 1,
    partie: ID,
    mode: 'campagne',
    niveau: 'NIV-0001',
    type: 'normal',
    modeTest: false,
    simplifie: false,
    seuilsEtoiles: [60, 80, 100],
    seuilDeReussite: 60,
    reTestAutorise: true,
    questions: niveau.questions,
    reponses: [],
    reTests: [],
  });
  assert.deepEqual(etat.questions.map((q) => q.id), ['Q-000001', 'Q-000002', 'Q-000003']);
  assert.deepEqual(JSON.parse(JSON.stringify(etat)), etat);
  assert.equal(questionCourante(etat).id, 'Q-000001');
  assert.equal(estTerminee(etat), false);
  // L'état contient une copie des questions préparées, pas les mêmes objets que le niveau préparé.
  assert.notEqual(etat.questions, niveau.questions);
  etat.questions.forEach((q, i) => {
    assert.notEqual(q, niveau.questions[i]);
    assert.notEqual(q.attendu, niveau.questions[i].attendu);
    assert.notEqual(q.faits, niveau.questions[i].faits);
  });
  const avant = structuredClone(niveau.questions);
  etat.questions[0].attendu.push('Réponse ajoutée');
  etat.questions[0].faits[0].champ = 'Autre champ';
  assert.deepEqual(niveau.questions, avant);
});

test('26 bis. avec tirage : l’état contient aussi des copies', () => {
  const niveau = preparerNiveau(index, 'NIV-0004');
  const avant = structuredClone(niveau.questions);
  const etat = creerPartie(niveau, options({ tirage: { nombre: 3, aleatoire: () => 0 } }));
  for (const q of etat.questions) {
    assert.ok(!niveau.questions.includes(q));
    q.attendu.push('Réponse ajoutée');
  }
  assert.deepEqual(niveau.questions, avant);
});

test('27. creerPartie : niveau non jouable, options invalides', () => {
  assert.throws(() => creerPartie(preparerNiveau(index, 'NIV-0005'), options()), avecCode('niveau_non_jouable'));
  assert.throws(() => creerPartie(preparerNiveau(index, 'NIV-0006'), options()), avecCode('niveau_non_jouable'));
  const niveau = preparerNiveau(index, 'NIV-0001');
  const invalides = {
    idPartie: [undefined, 'p123', 'P4k2m9x7qa', 'p4k2m9x7qA', 'q4k2m9x7qa', 12],
    seuilsEtoiles: [undefined, [60, 80], [0, 80, 100], [60, 80, 101], [80, 60, 100], [60, 80, 99.5], ['60', '80', '100']],
    seuilDeReussite: [undefined, 0, 101, 60.5, '60', null],
    tirage: [undefined, { nombre: 2 }, { nombre: '2', aleatoire: () => 0 }, { aleatoire: () => 0 }, 2],
    reTestAutorise: [undefined, 'oui', 1, null],
    modeTest: [undefined, 'non', 0, null],
  };
  for (const [option, valeurs] of Object.entries(invalides)) {
    for (const valeur of valeurs) {
      const o = options({ [option]: valeur });
      if (valeur === undefined) delete o[option];
      assert.throws(() => creerPartie(niveau, o), avecCode('option_invalide'), `${option} = ${JSON.stringify(valeur)}`);
    }
  }
  assert.throws(() => creerPartie(niveau, null), avecCode('option_invalide'));
  assert.equal(creerPartie(niveau, options({ seuilsEtoiles: null })).seuilsEtoiles, null);
});

test('27 bis. niveau de plus de 1000 questions → niveau_trop_long', () => {
  const niveau = preparerNiveau(index, 'NIV-0001');
  const long = { ...niveau, questions: Array.from({ length: 1001 }, () => niveau.questions[0]) };
  assert.throws(() => creerPartie(long, options()), avecCode('niveau_trop_long'));
});

test('28. creerPartie avec tirage', () => {
  const niveau = preparerNiveau(index, 'NIV-0004');
  // i = 0 : j = 5 ; i = 1 : j = 3 ; i = 2 : j = 2 ; i = 3 : j = 3.
  const etat = creerPartie(niveau, options({ tirage: { nombre: 4, aleatoire: suiteFixe([0.9, 0.5, 0, 0.25]) } }));
  assert.deepEqual(etat.questions.map((q) => q.id), ['Q-000007', 'Q-000018', 'Q-000003', 'Q-000002']);
  assert.deepEqual(JSON.parse(JSON.stringify(etat)), etat);
  assert.throws(() => creerPartie(niveau, options({ tirage: { nombre: 7, aleatoire: () => 0 } })), avecCode('tirage_impossible'));
});

test('29. partie complète sur NIV-0001, 2 bonnes réponses sur 3', () => {
  const { pas } = jouerNiv0001();
  pas.forEach(({ evenementReponse }, i) => {
    assert.deepEqual(Object.keys(evenementReponse), CHAMPS_EVENEMENT);
    assert.equal(evenementReponse.question, ['Q-000001', 'Q-000002', 'Q-000003'][i]);
    assert.equal(evenementReponse.mode, 'campagne');
    assert.equal(evenementReponse.niveau, 'NIV-0001');
    assert.equal(evenementReponse.partie, ID);
    assert.equal(evenementReponse.questionsDeLaPartie, 3);
    assert.equal(evenementReponse.temps, 1000);
    assert.equal(evenementReponse.reponsesProposees, 2);
    assert.equal(evenementReponse.certitude, '');
    assert.equal(evenementReponse.reTest, false);
    assert.equal(evenementReponse.modeTest, false);
    assert.equal(evenementReponse.resultat, i < 2 ? 1 : 0);
  });
  assert.deepEqual(pas[2].correction, { resultat: 0, reponseDonnee: 'Réponse 1', detail: [false], attendu: ['Réponse 2'] });
  assert.equal(pas[0].evenementFin, null);
  assert.equal(pas[1].evenementFin, null);
  assert.deepEqual(pas[2].evenementFin, {
    partie: ID,
    mode: 'campagne',
    niveau: 'NIV-0001',
    type: 'normal',
    questionsDeLaPartie: 3,
    score: 2 / 3,
    etoiles: 1,
    reussi: true,
    modeTest: false,
    resultats: [
      { question: 'Q-000001', resultat: 1 },
      { question: 'Q-000002', resultat: 1 },
      { question: 'Q-000003', resultat: 0 },
    ],
  });
  assert.equal(questionCourante(pas[2].etat), null);
  assert.throws(() => resumerPartie(pas[1].etat), avecCode('partie_en_cours'));
});

test('30. étoiles avec les seuils du paquet de test', () => {
  const seuils = [60, 80, 100];
  assert.equal(calculerEtoiles(0.59, seuils), 0);
  assert.equal(calculerEtoiles(0.6, seuils), 1);
  assert.equal(calculerEtoiles(0.8, seuils), 2);
  assert.equal(calculerEtoiles(0.99, seuils), 2);
  assert.equal(calculerEtoiles(1, seuils), 3);
  for (const score of [0, 0.5, 1]) assert.equal(calculerEtoiles(score, null), 0);
  // Erreurs d'arrondi de JavaScript : sans TOLERANCE_SCORE, ces scores manqueraient leur seuil.
  assert.equal(0.57 * 100, 56.99999999999999);
  assert.equal(calculerEtoiles(0.57, [57, 80, 100]), 1);
  assert.equal(calculerEtoiles(0.29, [29, 80, 100]), 1);
  assert.equal(calculerEtoiles(0.58, [58, 80, 100]), 1);
  // Et la tolérance reste minuscule : un point de moins ne passe pas.
  assert.equal(calculerEtoiles(0.56, [57, 80, 100]), 0);
});

test('31. trois résultats de 1/3 : la tolérance ne fait pas franchir 34', () => {
  const question = (n) => ({
    id: `Q-90000${n}`,
    mecanique: 'tri',
    forme: 'multiple',
    faits: ['FF-1', 'FF-2', 'FF-3'].map((identifiant) => ({ onglet: 'Faits_fictifs', identifiant, champ: 'Colonne A' })),
    attendu: ['Réponse 1', 'Réponse 2', 'Réponse 3'],
    leurres: [],
  });
  const niveau = { niveau: 'NIV-9000', type: 'normal', jouable: true, questions: [1, 2, 3].map(question), ecartees: [], prevues: 3, incomplet: false, simplifie: false };
  let etat = creerPartie(niveau, options({ seuilsEtoiles: [33, 34, 100], seuilDeReussite: 33 }));
  let fin;
  for (let i = 0; i < 3; i += 1) {
    const resultat = repondre(etat, saisie(['Réponse 1', '', '']));
    assert.equal(resultat.correction.resultat, 1 / 3);
    etat = resultat.etat;
    fin = resultat.evenementFin;
  }
  assert.equal(fin.etoiles, 1);
  assert.equal(fin.reussi, true);
});

test('32. estReussie', () => {
  assert.equal(estReussie(0.9, 90), true);
  assert.equal(estReussie(0.89, 90), false);
  // Erreurs d'arrondi : 0.29 × 100 vaut 28.999999999999996, 0.57 × 100 vaut 56.99999999999999.
  assert.equal(0.29 * 100, 28.999999999999996);
  assert.equal(estReussie(0.29, 29), true);
  assert.equal(estReussie(0.58, 58), true);
  assert.equal(estReussie(0.57, 57), true);
  assert.equal(estReussie(0.28, 29), false);
});

test('33. repondre : partie terminée, temps invalide', () => {
  const { etat } = jouerNiv0001();
  assert.throws(() => repondre(etat, saisie('Réponse 1')), avecCode('partie_terminee'));
  const neuve = partie('NIV-0001');
  for (const temps of [-1, 1.5, '1000']) {
    assert.throws(() => repondre(neuve, saisie('Réponse 1', { temps })), avecCode('temps_invalide'), String(temps));
  }
  assert.equal(repondre(neuve, saisie('Réponse 1', { temps: 0 })).evenementReponse.temps, 0);
});

test('34. repondre ne modifie ni l’état ni la saisie reçus', () => {
  const etat = partie('NIV-0001');
  const etatAvant = structuredClone(etat);
  const s = saisie(' Réponse 1 ');
  const saisieAvant = structuredClone(s);
  const { etat: nouvelEtat } = repondre(etat, s);
  assert.deepEqual(etat, etatAvant);
  assert.deepEqual(s, saisieAvant);
  assert.notEqual(nouvelEtat, etat);
  assert.equal(nouvelEtat.reponses.length, 1);
});

test('35. re-test', () => {
  const { etat } = jouerNiv0001();
  const scoreAvant = calculerScore(etat);
  assert.deepEqual(questionsARetester(etat), ['Q-000003']);
  const re = repondreReTest(etat, 'Q-000003', saisie('Réponse 2'));
  assert.deepEqual(Object.keys(re.evenementReponse), CHAMPS_EVENEMENT);
  assert.equal(re.evenementReponse.reTest, true);
  assert.equal(re.evenementReponse.question, 'Q-000003');
  assert.equal(re.evenementReponse.questionsDeLaPartie, 3);
  assert.equal(re.evenementReponse.resultat, 1);
  assert.equal(re.correction.resultat, 1);
  assert.deepEqual(re.etat.reponses, etat.reponses);
  assert.deepEqual(re.etat.reTests, ['Q-000003']);
  assert.equal(calculerScore(re.etat), scoreAvant);
  assert.deepEqual(resumerPartie(re.etat), resumerPartie(etat));
  assert.deepEqual(questionsARetester(re.etat), []);
  assert.throws(() => repondreReTest(re.etat, 'Q-000003', saisie('Réponse 2')), avecCode('re_test_refuse'));
  assert.throws(() => repondreReTest(etat, 'Q-000001', saisie('Réponse 1')), avecCode('re_test_refuse'));
  // Partie non terminée : rien à re-tester.
  assert.deepEqual(questionsARetester(partie('NIV-0001')), []);
});

test('36. reTestAutorise faux → aucune question à re-tester', () => {
  const { etat } = jouerNiv0001({ reTestAutorise: false });
  assert.deepEqual(questionsARetester(etat), []);
  assert.throws(() => repondreReTest(etat, 'Q-000003', saisie('Réponse 2')), avecCode('re_test_refuse'));
});

test('37. modeTest vrai sur chaque événement', () => {
  const { etat, pas } = jouerNiv0001({ modeTest: true });
  assert.equal(etat.modeTest, true);
  for (const { evenementReponse } of pas) assert.equal(evenementReponse.modeTest, true);
  assert.equal(pas[2].evenementFin.modeTest, true);
  assert.equal(repondreReTest(etat, 'Q-000003', saisie('Réponse 2')).evenementReponse.modeTest, true);
});
