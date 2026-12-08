// Tests 1 à 8 du lot 201 : lecture du paquet par le moteur de niveaux (données fictives).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  indexerPaquet,
  lireChamps,
  lireEntier,
  lireListe,
  lireReferences,
  lireReglagesDuNiveau,
  lireSeuilsEtoiles,
  texte,
} from '../../../../client/jeu/moteur/lecture.js';
import { REGLAGES_A, paquetDeTest } from './paquet-de-test.js';

test('1. texte', () => {
  assert.equal(texte(null), '');
  assert.equal(texte(undefined), '');
  assert.equal(texte('  Réponse 1  '), 'Réponse 1');
  assert.equal(texte(12), '12');
});

test('2. lireListe', () => {
  assert.deepEqual(lireListe(''), []);
  assert.deepEqual(lireListe('Leurre 1'), ['Leurre 1']);
  assert.deepEqual(lireListe('  Leurre 1 ;  Leurre 2  '), ['Leurre 1', 'Leurre 2']);
  assert.deepEqual(lireListe('Leurre 1;; ;Leurre 2;'), ['Leurre 1', 'Leurre 2']);
});

test('3. lireReferences', () => {
  assert.deepEqual(lireReferences('Faits_fictifs:FF-01'), [{ onglet: 'Faits_fictifs', identifiant: 'FF-01' }]);
  assert.deepEqual(lireReferences(' Faits_fictifs : FF-01 ; Autres:AF-02 '), [
    { onglet: 'Faits_fictifs', identifiant: 'FF-01' },
    { onglet: 'Autres', identifiant: 'AF-02' },
  ]);
  assert.equal(lireReferences('FF-01'), null);
  assert.equal(lireReferences('Faits_fictifs:FF-01:X'), null);
  assert.equal(lireReferences(':FF-01'), null);
  assert.equal(lireReferences('Faits_fictifs: '), null);
  assert.equal(lireReferences(''), null);
  assert.equal(lireReferences('Faits_fictifs:FF-01;FF-02'), null);
});

test('4. lireChamps', () => {
  assert.deepEqual(lireChamps('Colonne A', 3), ['Colonne A', 'Colonne A', 'Colonne A']);
  assert.deepEqual(lireChamps('Colonne A;Colonne B;Colonne C', 3), ['Colonne A', 'Colonne B', 'Colonne C']);
  assert.equal(lireChamps('Colonne A;Colonne B', 3), null);
  assert.equal(lireChamps('', 3), null);
});

test('5. lireEntier', () => {
  assert.equal(lireEntier('12'), 12);
  assert.equal(lireEntier(' 12 '), 12);
  for (const illisible of ['-1', '1.5', 'abc', '', null, undefined]) assert.equal(lireEntier(illisible), null);
});

test('6. lireReglagesDuNiveau', () => {
  const lus = lireReglagesDuNiveau(REGLAGES_A);
  assert.equal(lus.lisible, true);
  assert.deepEqual(Object.keys(lus.correspondances), ['Faits_fictifs:Colonne A', 'Faits_fictifs:Colonne B']);
  assert.deepEqual(lus.correspondances['Faits_fictifs:Colonne B'], { 'Valeur B1': 'oui', 'Valeur B2': 'non' });
  assert.equal('directions' in lus, false);
  assert.equal('directions' in lus.correspondances, false);

  assert.deepEqual(lireReglagesDuNiveau(''), { lisible: true, correspondances: {} });
  assert.deepEqual(lireReglagesDuNiveau(JSON.stringify({ v: 1 })), { lisible: true, correspondances: {} });

  // Espaces autour des clés et des réponses : passés par texte, clé Onglet:Champ reconstruite.
  const espaces = lireReglagesDuNiveau(JSON.stringify({ v: 1, correspondances: { ' Onglet X : Champ Y ': { ' Valeur 1 ': ' Réponse 1 ' } } }));
  assert.deepEqual(espaces.correspondances, { 'Onglet X:Champ Y': { 'Valeur 1': 'Réponse 1' } });

  const illisibles = [
    "ceci n'est pas du JSON",
    JSON.stringify([1]),
    'null',
    JSON.stringify({ correspondances: {} }),
    JSON.stringify({ v: 2 }),
    JSON.stringify({ v: '1' }),
    JSON.stringify({ v: 1, correspondances: [] }),
    JSON.stringify({ v: 1, correspondances: { 'Faits_fictifs:Colonne A': 'texte' } }),
    JSON.stringify({ v: 1, correspondances: { 'Faits_fictifs:Colonne A': { 'Valeur A1': 3 } } }),
    JSON.stringify({ v: 1, correspondances: { 'Faits_fictifs:Colonne A': { 'Valeur A1': '   ' } } }),
  ];
  for (const brut of illisibles) assert.deepEqual(lireReglagesDuNiveau(brut), { lisible: false, correspondances: {} }, brut);
});

test('7. lireSeuilsEtoiles', () => {
  assert.deepEqual(lireSeuilsEtoiles(paquetDeTest().reglages), [60, 80, 100]);
  const base = paquetDeTest().reglages;
  const sans = { ...base };
  delete sans['etoiles.seuil_2'];
  assert.equal(lireSeuilsEtoiles(sans), null);
  assert.equal(lireSeuilsEtoiles({ ...base, 'etoiles.seuil_1': 'abc' }), null);
  assert.equal(lireSeuilsEtoiles({ ...base, 'etoiles.seuil_1': '0' }), null);
  assert.equal(lireSeuilsEtoiles({ ...base, 'etoiles.seuil_3': '101' }), null);
  assert.equal(lireSeuilsEtoiles({ ...base, 'etoiles.seuil_1': '90' }), null);
  assert.equal(lireSeuilsEtoiles(undefined), null);
  assert.equal(lireSeuilsEtoiles(indexerPaquet({ ...paquetDeTest(), reglages: undefined }).reglages), null);
});

test('8. indexerPaquet', () => {
  const paquet = paquetDeTest();
  const index = indexerPaquet(paquet);
  assert.equal(index.type, 'internes');
  assert.equal(index.versionContenu, 1);
  assert.equal(index.niveauxParId.get('NIV-0003').Type, 'normal');
  assert.equal(index.questionsParId.get('Q-000006')['Réponse propre'], 'Réponse propre A');
  assert.equal(index.compositionParNiveau.get('NIV-0001').length, 4);
  const faits = index.faitsParCle.get('Faits_fictifs:FF-01');
  assert.ok(Array.isArray(faits));
  assert.equal(faits.length, 1);
  assert.equal(index.etatDesQuestions, null);
  assert.deepEqual(index.mondes, paquet.mondes);
  assert.deepEqual(index.niveaux, paquet.niveaux);

  // Fait présent deux fois (paquet « admin ») : tableau de deux lignes. ID en double : la première ligne est gardée.
  const double = paquetDeTest();
  double.faits.Faits_fictifs.push({ ID: 'FF-01', 'Colonne A': 'Valeur A2' });
  double.questions.push({ ...double.questions[0], 'Mécanique': 'qcu' });
  const indexDouble = indexerPaquet(double);
  assert.equal(indexDouble.faitsParCle.get('Faits_fictifs:FF-01').length, 2);
  assert.equal(indexDouble.questionsParId.get('Q-000001')['Mécanique'], 'swipe');

  const vide = indexerPaquet({ type: 'internes', versionContenu: 1 });
  assert.deepEqual(vide.reglages, {});
  assert.deepEqual(vide.compositionPrevue, {});
  assert.equal(indexerPaquet({ ...paquet, etatDesQuestions: { 'Q-000001': { servie: true, motifs: [] } } }).etatDesQuestions['Q-000001'].servie, true);
});
