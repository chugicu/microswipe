// Tests 1 à 7 du lot 213 : règles pures du mode test. Données fictives seulement.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculerEtatDeLaCarteDeTest, droitProvisoire, lignesDuBlocAdmin, optionsDePartieDeTest, resumeDuNiveauPourAdmin, texteEtatDeLaQuestion,
} from '../../../client/mode-test/regles.js';
import { cheminDeTest, indexAdminDeTest } from './aide.js';

const noeud = (etat, id) => etat.mondes.flatMap((m) => [...m.niveaux, ...(m.boss ? [m.boss] : [])]).find((n) => n.niveau === id);

test('1. droitProvisoire : refusé seulement sur l\'adresse publique de production', () => {
  assert.deepEqual(droitProvisoire({ origin: 'https://chugicu.github.io', pathname: '/microswipe/' }), { contenu: false, resultats: false });
  assert.deepEqual(droitProvisoire({ origin: 'https://chugicu.github.io', pathname: '/microswipe/index.html' }), { contenu: false, resultats: false });
  assert.deepEqual(droitProvisoire({ origin: 'http://localhost:8080', pathname: '/' }), { contenu: true, resultats: false });
  assert.deepEqual(droitProvisoire({ origin: 'https://chugicu.github.io', pathname: '/autre/' }), { contenu: true, resultats: false });
  for (const e of [{ origin: 'https://chugicu.github.io', pathname: '/microswipe/' }, { origin: 'http://localhost:8080', pathname: '/' }, {}]) {
    assert.equal(droitProvisoire(e).resultats, false);
  }
});

test('2. carte de test : tous les mondes ouverts, étoiles à 0, aucun niveau courant', () => {
  const etat = calculerEtatDeLaCarteDeTest(cheminDeTest());
  assert.deepEqual(etat.mondes.map((m) => [m.monde, m.ouvert]), [['MON-01', true], ['MON-02', true]]);
  assert.deepEqual(noeud(etat, 'NIV-0001'), { niveau: 'NIV-0001', type: 'normal', etat: 'ouvert', jouable: true, etoiles: 0, meilleurScore: null });
  assert.equal(noeud(etat, 'NIV-0002').etat, 'verrouille');
  assert.equal(noeud(etat, 'NIV-0002').jouable, false);
  assert.equal(noeud(etat, 'NIV-0004').etat, 'ouvert'); // monde invisible
  for (const m of etat.mondes) {
    assert.equal(m.etoiles, 0);
    assert.equal(m.bossReussi, false);
    assert.equal(m.etoilesRequises, 3);
  }
  assert.equal(etat.totalEtoiles, 0);
  assert.equal(etat.niveauCourant, null);
});

test('3. carte de test : boss ouverts quelles que soient leurs règles ; boss sans question verrouillé ; monde sans boss', () => {
  const chemin = [
    { monde: 'MON-01', regles: { etoilesRequises: 6, seuil: 50, questions: 4 }, niveaux: [], boss: { niveau: 'NIV-B1', jouable: false, reserve: 2 }, anomalies: ['reserve_insuffisante'] },
    { monde: 'MON-02', regles: null, niveaux: [], boss: { niveau: 'NIV-B2', jouable: false, reserve: 3 }, anomalies: ['regles_du_boss_illisibles'] },
    { monde: 'MON-03', regles: { etoilesRequises: 6, seuil: 50, questions: 4 }, niveaux: [], boss: { niveau: 'NIV-B3', jouable: false, reserve: 0 }, anomalies: ['reserve_insuffisante'] },
    { monde: 'MON-04', regles: { etoilesRequises: 6, seuil: 50, questions: 4 }, niveaux: [], boss: null, anomalies: ['sans_boss'] },
  ];
  const etat = calculerEtatDeLaCarteDeTest(chemin);
  for (const id of ['NIV-B1', 'NIV-B2']) {
    const b = noeud(etat, id);
    assert.equal(b.etat, 'ouvert');
    assert.equal(b.jouable, true);
    assert.deepEqual(b.raisons, []);
  }
  assert.equal(noeud(etat, 'NIV-B3').etat, 'verrouille');
  assert.equal(noeud(etat, 'NIV-B3').jouable, false);
  assert.equal(etat.mondes[3].boss, null);
  assert.deepEqual(etat.mondes.map((m) => m.anomalies), chemin.map((m) => m.anomalies));
  assert.equal(etat.mondes[1].etoilesRequises, null);
});

const BASE = Object.freeze({ idPartie: 'pabcdefghi', seuilsEtoiles: [60, 80, 100], seuilDeReussite: 60, tirage: null, reTestAutorise: true, modeTest: false });
const aleatoire = () => 0.5;

test('4. optionsDePartieDeTest, niveau normal : options de base et modeTest', () => {
  const monde = cheminDeTest()[0];
  assert.deepEqual(optionsDePartieDeTest(monde, 'NIV-0001', BASE, aleatoire), { ...BASE, modeTest: true });
  assert.deepEqual(optionsDePartieDeTest(null, 'NIV-0001', BASE, aleatoire), { ...BASE, modeTest: true });
});

test('5. optionsDePartieDeTest, boss : sans étoiles ni re-test, tirage borné par la réserve', () => {
  const monde = (regles, reserve) => ({ monde: 'MON-01', regles, niveaux: [], boss: { niveau: 'NIV-B', jouable: false, reserve }, anomalies: [] });
  const suffisante = optionsDePartieDeTest(monde({ etoilesRequises: 6, seuil: 70, questions: 4 }, 6), 'NIV-B', BASE, aleatoire);
  assert.equal(suffisante.seuilsEtoiles, null);
  assert.equal(suffisante.reTestAutorise, false);
  assert.equal(suffisante.modeTest, true);
  assert.equal(suffisante.seuilDeReussite, 70);
  assert.equal(suffisante.tirage.nombre, 4);
  assert.equal(suffisante.tirage.aleatoire, aleatoire);
  assert.equal(optionsDePartieDeTest(monde({ etoilesRequises: 6, seuil: 70, questions: 4 }, 2), 'NIV-B', BASE, aleatoire).tirage.nombre, 2);
  const sansRegles = optionsDePartieDeTest(monde(null, 3), 'NIV-B', BASE, aleatoire);
  assert.equal(sansRegles.tirage.nombre, 3);
  assert.equal(sansRegles.seuilDeReussite, BASE.seuilDeReussite);
  assert.equal(sansRegles.modeTest, true);
});

test('6. texteEtatDeLaQuestion', () => {
  const etat = { 'Q-000001': { servie: true, motifs: [] }, 'Q-000002': { servie: false, motifs: ['question_non_validee', 'monde_invisible'] } };
  assert.equal(texteEtatDeLaQuestion('Q-000001', etat), 'Q-000001 · servie aux internes');
  assert.equal(texteEtatDeLaQuestion('Q-000002', etat), 'Q-000002 · non servie : question_non_validee, monde_invisible');
  assert.equal(texteEtatDeLaQuestion('Q-000009', etat), 'Q-000009 · état inconnu');
  assert.equal(texteEtatDeLaQuestion('Q-000001', null), 'Q-000001 · état inconnu');
});

test('7. resumeDuNiveauPourAdmin : trois questions prévues, une non servie, une écartée', () => {
  const niveauPrepare = {
    prevues: 3,
    questions: [{ id: 'Q-000001' }, { id: 'Q-000002' }],
    ecartees: [{ question: 'Q-000004', motif: 'valeur_sans_correspondance' }],
  };
  const etat = indexAdminDeTest().etatDesQuestions;
  const resume = resumeDuNiveauPourAdmin(niveauPrepare, etat);
  assert.deepEqual(resume, { servies: 1, prevues: 3, ecartees: [{ question: 'Q-000004', motif: 'valeur_sans_correspondance' }] });
  assert.deepEqual(lignesDuBlocAdmin({ resume, codes: ['reserve_insuffisante'] }), [
    'Internes : 1 questions servies sur 3 prévues',
    'Q-000004 : valeur_sans_correspondance',
    'reserve_insuffisante',
  ]);
});
