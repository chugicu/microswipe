// Tests 1 à 18 du lot 310 : fonctions pures de la progression officielle. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES_DU_BESTIAIRE } from '../../client/bestiaire/regles.js';
import { TOLERANCE_SCORE } from '../../client/jeu/moteur/constantes.js';
import { calculerEtoiles, calculerScore, estReussie } from '../../client/jeu/moteur/partie.js';
import { chargerServeur } from './charger-serveur.js';
import { date, partie, q, regles } from './aide-progression.js';

const S = chargerServeur();
const VIDE = { parties: [], rencontres: [] };
const avancer = (reponses, etat = VIDE, r = regles()) => S.avancerProgression({ etat, reponses, regles: r });
const gelerTout = (v) => { if (v && typeof v === 'object') { Object.freeze(v); Object.values(v).forEach(gelerTout); } return v; };

test('1. constantes', () => {
  assert.deepEqual(S.EN_TETE_PROGRESSION, ['ID compte', 'Niveau', 'Étoiles', 'Meilleur score', 'Tentatives', 'Réussites', 'Dernière réussite']);
  assert.deepEqual(S.EN_TETE_SCORES, ['ID compte', 'ELO', 'Provisoire', 'Réponses comptées', 'Étoiles', 'Records', 'Calculé le']);
  assert.equal(S.PARTIES_EN_COURS_MAX, 30);
  assert.deepEqual(S.MODES_DE_LA_PROGRESSION, ['campagne']);
  assert.deepEqual(S.MODES_DES_RENCONTRES, [...MODES_DU_BESTIAIRE]);
  assert.equal(S.TOLERANCE_DU_SCORE, TOLERANCE_SCORE);
  assert.equal(S.RAISONS_DE_RECALCUL_PROGRESSION.length, 6);
  for (const nom of ['EN_TETE_PROGRESSION', 'EN_TETE_SCORES', 'MODES_DE_LA_PROGRESSION', 'MODES_DES_RENCONTRES', 'RAISONS_DE_RECALCUL_PROGRESSION']) assert.ok(Object.isFrozen(S[nom]), nom);
});

test('2. concordance avec le moteur du téléphone (lot 201)', () => {
  const suites = [];
  for (let n = 1; n <= 40; n += 1) {
    for (let bonnes = 0; bonnes <= n; bonnes += 1) suites.push(Array.from({ length: n }, (_, i) => (i < bonnes ? 1 : 0)));
    for (const motif of [[1 / 3], [1 / 2], [2 / 3], [1 / 3, 1, 2 / 3], [2 / 3, 1 / 2, 0, 1]]) suites.push(Array.from({ length: n }, (_, i) => motif[i % motif.length]));
  }
  for (const resultats of suites) {
    const score = calculerScore({ reponses: resultats.map((resultat) => ({ resultat })), questions: resultats });
    assert.equal(S.scoreDeLaPartie(resultats, resultats.length), score);
    for (const seuils of [[60, 80, 100], [33, 34, 100], null]) assert.equal(S.etoilesDuScore(score, seuils), calculerEtoiles(score, seuils));
    for (const seuil of [60, 90]) assert.equal(S.partieReussie(score, seuil), estReussie(score, seuil));
  }
});

test('3. seuilDuBossLisible', () => {
  for (const [cellule, attendu] of [['90', 90], ['1', 1], ['100', 100], [90, 90], ['', null], ['abc', null], ['90 (provisoire)', null], ['0', null], ['101', null], ['9.5', null]]) {
    assert.equal(S.seuilDuBossLisible(cellule), attendu, String(cellule));
  }
});

test('4. règles d’une partie', () => {
  const r = regles();
  assert.deepEqual(S.regleDeLaPartie(r, 'NIV-0001'), { seuils: [60, 80, 100], seuilDeReussite: 60 });
  assert.deepEqual(S.regleDeLaPartie(r, 'NIV-0002'), { seuils: [60, 80, 100], seuilDeReussite: 60 });
  assert.deepEqual(S.regleDeLaPartie(r, 'NIV-0003'), { seuils: null, seuilDeReussite: 90 });
  assert.deepEqual(S.regleDeLaPartie(r, 'NIV-0006'), { erreur: 'type_inattendu' });
  assert.deepEqual(S.regleDeLaPartie(r, 'NIV-0099'), { erreur: 'niveau_inconnu' });
  const sansSeuils = regles({ seuils: ['80', '60', '100'] });
  assert.equal(sansSeuils.seuils, null);
  assert.deepEqual(S.regleDeLaPartie(sansSeuils, 'NIV-0001'), { erreur: 'regles_illisibles' });
  assert.deepEqual(S.regleDeLaPartie(sansSeuils, 'NIV-0003'), { seuils: null, seuilDeReussite: 90 });
  assert.deepEqual(S.regleDeLaPartie(regles({ seuilDuBoss: 'abc' }), 'NIV-0003'), { erreur: 'regles_illisibles' });
  const comptes = [...r.niveaux].map(([id, n]) => [id, n.compte]).filter(([id]) => id !== 'NIV-0006');
  assert.deepEqual(comptes, [['NIV-0001', true], ['NIV-0002', true], ['NIV-0003', false], ['NIV-0004', false], ['NIV-0005', false], ['NIV-0007', false]]);
});

test('5. une partie de 3 dans un paquet', () => {
  const reponses = partie('p1', 'NIV-0001', [1, 0, 1]);
  reponses[1].dateTelephone = date(50);
  const { etat, terminees, anomalies } = avancer(gelerTout(reponses), gelerTout({ parties: [], rencontres: [] }));
  assert.deepEqual(terminees, [{ niveau: 'NIV-0001', score: 2 / 3, etoiles: 1, reussi: true, date: date(50) }]);
  assert.deepEqual([etat.parties, anomalies], [[], []]);
});

test('6. une partie en deux paquets', () => {
  const reponses = partie('p1', 'NIV-0001', [1, 0, 1]);
  let lectures = 0;
  const r = () => { lectures += 1; return regles(); };
  const un = avancer(reponses.slice(0, 2), VIDE, r);
  assert.deepEqual([un.terminees.length, un.etat.parties.length, lectures], [0, 1, 0]);
  const deux = avancer(reponses.slice(2), gelerTout(JSON.parse(JSON.stringify(un.etat))), r);
  assert.equal(lectures, 1);
  assert.deepEqual(deux.terminees, avancer(reponses).terminees);
  assert.deepEqual(deux.etat, avancer(reponses).etat);
});

test('7. re-test : rencontre seulement', () => {
  const reTest = partie('p1', 'NIV-0001', [1], { question: q(9), reTest: true, questionsDeLaPartie: 2 });
  const { etat, terminees } = avancer([...partie('p1', 'NIV-0001', [1, 0]).slice(0, 1), ...reTest]);
  assert.deepEqual([terminees.length, etat.parties[0].resultats], [0, [[1, 1]]]);
  assert.deepEqual(etat.rencontres, ['1:1', '9:1']);
});

test('8. boss', () => {
  const boss = (bonnes) => avancer(partie('p1', 'NIV-0003', Array.from({ length: 10 }, (_, i) => (i < bonnes ? 1 : 0)))).terminees[0];
  assert.deepEqual([boss(9).etoiles, boss(9).reussi], [0, true]);
  assert.deepEqual([boss(8).etoiles, boss(8).reussi], [0, false]);
});

test('9. modes hors campagne', () => {
  for (const mode of ['classé', 'entraînement', 'sprint', 'survie', 'jour']) {
    assert.deepEqual(avancer(partie('p1', '', [1, 1], { mode })), { etat: VIDE, terminees: [], anomalies: [] }, mode);
  }
});

test('10. trente parties commencées au plus', () => {
  const debut = (n) => partie(`p${n}`, 'NIV-0001', [1, 1]).slice(0, 1);
  const trente = Array.from({ length: 30 }, (_, i) => debut(i + 1)).flat();
  assert.deepEqual(avancer([...trente, ...debut(31)]).etat.parties.map((p) => p.partie), Array.from({ length: 30 }, (_, i) => `p${i + 2}`));
  const touchee = avancer([...trente, ...debut(1), ...debut(31)]).etat.parties.map((p) => p.partie);
  assert.ok(touchee.includes('p1') && !touchee.includes('p2'));
  assert.deepEqual(touchee.slice(-2), ['p1', 'p31']);
});

test('11. parties non comptées : anomalie, les autres comptent', () => {
  const r = avancer([...partie('p1', 'NIV-0099', [1]), ...partie('p2', 'NIV-0006', [1]), ...partie('p3', 'NIV-0001', [1])]);
  assert.deepEqual(r.anomalies, [{ partie: 'p1', raison: 'niveau_inconnu' }, { partie: 'p2', raison: 'type_inattendu' }]);
  assert.deepEqual([r.terminees.length, r.etat.parties.length], [1, 0]);
  const sans = avancer([...partie('p1', 'NIV-0001', [1]), ...partie('p2', 'NIV-0003', [1])], VIDE, regles({ seuils: ['', '80', '100'] }));
  assert.deepEqual(sans.anomalies, [{ partie: 'p1', raison: 'regles_illisibles' }]);
  assert.equal(sans.terminees[0].niveau, 'NIV-0003');
});

test('12. question en double, niveau incohérent', () => {
  const [a, b] = partie('p1', 'NIV-0001', [0, 1]);
  const r = avancer([a, { ...a, resultat: 1 }, { ...b, niveau: 'NIV-0002' }, b]);
  assert.deepEqual(r.anomalies, [{ partie: 'p1', raison: 'partie_incoherente' }]);
  assert.deepEqual(r.terminees.map((t) => t.score), [0.5]);
});

test('13. appliquerPartieTerminee', () => {
  const t = (surcharge) => ({ niveau: 'NIV-0001', score: 0.8, etoiles: 2, reussi: true, date: date(5), ...surcharge });
  const un = gelerTout(S.appliquerPartieTerminee(null, t(), 'compte-A'));
  assert.deepEqual(un, { compte: 'compte-A', niveau: 'NIV-0001', etoiles: 2, meilleurScore: 0.8, tentatives: 1, reussites: 1, derniereReussite: date(5) });
  assert.deepEqual(S.appliquerPartieTerminee(un, t({ score: 0.1, etoiles: 0, reussi: false, date: date(9) }), 'compte-A'), { ...un, tentatives: 2 });
  assert.deepEqual(S.appliquerPartieTerminee(un, t({ score: 0.6, etoiles: 1, date: date(2) }), 'compte-A'), { ...un, tentatives: 2, reussites: 2 });
  assert.deepEqual(S.appliquerPartieTerminee(null, t({ score: 0, etoiles: 0, reussi: false }), 'compte-A').derniereReussite, '');
});

test('14. rencontres', () => {
  const [a, b] = partie('p1', 'NIV-0002', [0, 1, 1]);
  assert.deepEqual(avancer([b, a, b], { parties: [], rencontres: ['7:1'] }).etat.rencontres, ['7:1', '2:2', '1:2']);
  assert.equal(S.encoderRencontre('Q-000412', 'NIV-0007'), '412:7');
  assert.deepEqual(S.decoderRencontre('412:7'), { question: 'Q-000412', niveau: 'NIV-0007' });
  for (const mauvais of ['412', 'a:7', '412:7:1', '', null]) assert.equal(S.decoderRencontre(mauvais), null);
});

// Suite fixée de nombres dans [0, 1).
function suite(graine) {
  let x = graine;
  return () => { x = (x * 48271) % 2147483647; return x / 2147483647; };
}

test('15. rejouer le journal = calcul au fil de l’eau, quel que soit le découpage', () => {
  const journal = [];
  const ajouter = (compte, reponses) => reponses.forEach((r) => journal.push({
    ID: `inst${compte}-${String(journal.length + 1).padStart(6, '0')}`, 'ID compte': compte, Question: r.question, Mode: r.mode, Niveau: r.niveau, Partie: r.partie,
    'Questions de la partie': r.questionsDeLaPartie === null ? '' : r.questionsDeLaPartie, 'Résultat': r.resultat, 'Re-test': r.reTest ? 'oui' : 'non', 'Date du téléphone': r.dateTelephone,
  }));
  const bonnes = (n, total) => Array.from({ length: total }, (_, i) => (i < n ? 1 : 0));
  const reprise = partie('pA3', 'NIV-0002', bonnes(20, 20));
  ajouter('compte-A', partie('pA1', 'NIV-0001', bonnes(20, 20)));
  ajouter('compte-B', partie('pB1', 'NIV-0001', bonnes(12, 20)));
  ajouter('compte-A', reprise.slice(0, 8)); // commencée, reprise plus loin
  ajouter('compte-A', partie('pA2', 'NIV-0001', bonnes(5, 20)));
  ajouter('compte-A', partie('pA2', 'NIV-0001', bonnes(15, 15), { reTest: true }));
  ajouter('compte-B', partie('pB2', 'NIV-0002', bonnes(9, 20)).slice(0, 9)); // abandonnée
  ajouter('compte-A', partie('pA4', 'NIV-0003', bonnes(18, 20))); // boss réussi
  ajouter('compte-B', partie('pX1', '', bonnes(30, 30), { mode: 'entraînement', questionsDeLaPartie: null }));
  ajouter('compte-A', reprise.slice(8));
  ajouter('compte-B', partie('pB3', 'NIV-0001', bonnes(16, 20)));
  ajouter('compte-A', partie('pX2', '', bonnes(10, 30), { mode: 'sprint', questionsDeLaPartie: null }));
  ajouter('compte-B', partie('pB4', 'NIV-0003', bonnes(17, 20)));
  ajouter('compte-A', partie('pA5', 'NIV-0005', bonnes(20, 20)));
  ajouter('compte-B', partie('pB5', 'NIV-0002', bonnes(20, 20)));
  ajouter('compte-B', partie('pX3', '', bonnes(29, 29), { mode: 'survie', questionsDeLaPartie: null }));
  ajouter('compte-A', partie('pA6', 'NIV-0099', bonnes(2, 2))); // niveau inconnu
  for (const rang of [3, 41, 90, 150, 200]) journal.splice(rang + 20, 0, { ...journal[rang] });
  assert.equal(journal.length, 300);

  const r = regles();
  const resultat = S.rejouerJournal(gelerTout(journal), r);
  const ligne = (compte, niveau, etoiles, meilleurScore, tentatives, reussites, n) => ({ compte, niveau, etoiles, meilleurScore, tentatives, reussites, derniereReussite: n ? date(n) : '' });
  assert.deepEqual([...resultat.get('compte-A').lignes.values()], [
    ligne('compte-A', 'NIV-0001', 3, 1, 2, 1, 20), ligne('compte-A', 'NIV-0003', 0, 0.9, 1, 1, 20), ligne('compte-A', 'NIV-0002', 3, 1, 1, 1, 20), ligne('compte-A', 'NIV-0005', 3, 1, 1, 1, 20),
  ]);
  assert.deepEqual([...resultat.get('compte-B').lignes.values()], [
    ligne('compte-B', 'NIV-0001', 2, 0.8, 2, 2, 20), ligne('compte-B', 'NIV-0003', 0, 0.85, 1, 0, 0), ligne('compte-B', 'NIV-0002', 3, 1, 1, 1, 20),
  ]);
  assert.deepEqual(resultat.get('compte-A').parties, []);
  assert.deepEqual(resultat.get('compte-A').anomalies, [{ partie: 'pA6', raison: 'niveau_inconnu' }]);
  assert.deepEqual(resultat.get('compte-B').parties.map((p) => [p.partie, p.resultats.length]), [['pB2', 9]]);
  assert.deepEqual([resultat.get('compte-A').rencontres.length, resultat.get('compte-B').rencontres.length], [82, 60]);

  const vus = new Set();
  const uniques = journal.filter((l) => !vus.has(l.ID) && vus.add(l.ID));
  const nombre = (l) => ({ question: l.Question, mode: l.Mode, niveau: l.Niveau, partie: l.Partie, questionsDeLaPartie: l['Questions de la partie'] || null, resultat: l['Résultat'], reTest: l['Re-test'] === 'oui', dateTelephone: l['Date du téléphone'] });
  for (let essai = 1; essai <= 20; essai += 1) {
    const hasard = suite(essai);
    for (const compte of ['compte-A', 'compte-B']) {
      const reste = uniques.filter((l) => l['ID compte'] === compte).map(nombre);
      let etat = VIDE;
      const lignes = new Map();
      while (reste.length > 0) {
        const pas = avancer(reste.splice(0, 1 + Math.floor(hasard() * 40)), etat, r);
        etat = JSON.parse(JSON.stringify(pas.etat));
        for (const t of pas.terminees) lignes.set(t.niveau, S.appliquerPartieTerminee(lignes.get(t.niveau) ?? null, t, compte));
      }
      const attendu = resultat.get(compte);
      assert.deepEqual([[...lignes], etat.parties, etat.rencontres], [[...attendu.lignes], attendu.parties, attendu.rencontres], `${compte}, découpage ${essai}`);
    }
  }
});

test('16. totalDesEtoiles', () => {
  const lignes = ['NIV-0001', 'NIV-0002', 'NIV-0003', 'NIV-0004', 'NIV-0005', 'NIV-0007', 'NIV-0099'].map((niveau, i) => ({ niveau, etoiles: i < 2 ? i + 1 : 3 }));
  assert.equal(S.totalDesEtoiles(lignes, regles()), 3);
});

test('17. cellules et lignes', () => {
  const ligne = { compte: 'compte-A', niveau: 'NIV-0001', etoiles: 1, meilleurScore: 2 / 3, tentatives: 12, reussites: 3, derniereReussite: date(1) };
  const cellules = S.ligneVersCellules(ligne);
  assert.deepEqual(cellules, ['compte-A', 'NIV-0001', '1', '0.6666666666666666', '12', '3', date(1)]);
  const objet = Object.fromEntries(S.EN_TETE_PROGRESSION.map((nom, i) => [nom, cellules[i]]));
  assert.deepEqual(S.celluleVersLigne(objet), ligne);
  assert.equal(S.celluleVersLigne({ ...objet, 'Dernière réussite': '' }).derniereReussite, '');
  for (const [nom, valeur] of [['Étoiles', '4'], ['Tentatives', '-1'], ['Réussites', 'abc'], ['Tentatives', ''], ['Meilleur score', '1.2'], ['Meilleur score', ''], ['Dernière réussite', '12/01/2027'], ['Niveau', '']]) {
    assert.equal(S.celluleVersLigne({ ...objet, [nom]: valeur }), null, `${nom} ${valeur}`);
  }
});

test('18. lireEtatDeProgression', () => {
  const etat = gelerTout({ v: 1, installations: {}, vues: [1], parties: [{ partie: 'p1', niveau: 'NIV-0001', attendues: 2, resultats: [[1, 0.5]], date: date(1) }], rencontres: ['1:1'] });
  assert.deepEqual(S.lireEtatDeProgression(etat), { parties: etat.parties, rencontres: ['1:1'] });
  assert.deepEqual(S.lireEtatDeProgression({ v: 1, installations: {} }), VIDE);
  for (const mauvais of [{ parties: {} }, { parties: [{ partie: 'p1' }] }, { parties: [{ ...etat.parties[0], resultats: [[1]] }] }, { rencontres: 'x' }, { rencontres: ['412'] }]) {
    assert.throws(() => S.lireEtatDeProgression(mauvais), (e) => e.code === 'etat_illisible');
  }
});
