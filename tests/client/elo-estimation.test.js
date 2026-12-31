// Tests 23 à 29 du lot 402 : estimation de l'ELO sur le téléphone, texte de Profil, structure. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { estimerElo, texteElo } from '../../client/elo/estimation.js';
import { calculerEstimation } from '../../client/sync/logique.js';
import { QUESTIONS_ELO_DE_TEST, REGLAGES_ELO_DE_TEST, SUITE_S, reponse } from '../serveur/elo-donnees-de-test.js';
import { monde } from './sync/aide.js';

const PAR_ID = new Map(QUESTIONS_ELO_DE_TEST.map((q) => [q.ID, q]));
const BASE = { valeur: 1000, provisoire: true, reponsesComptees: 0 };
const FILE = SUITE_S.slice(0, 5);
const estimer = (file, base = BASE) => estimerElo(base, file, PAR_ID, REGLAGES_ELO_DE_TEST);
const FINAL = { valeur: 1009.47, provisoire: false, reponsesComptees: 5 };

test('23. estimation de la suite S', () => {
  assert.deepEqual(estimer(FILE), FINAL);
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => estimer(FILE.slice(0, n)).valeur), [1010, 1019.71, 989.14, 999.45, 1009.47]);
});

test('24. seul le classé compte', () => {
  const intrus = [
    reponse({ mode: 'campagne' }), reponse({ mode: 'entraînement' }), reponse({ mode: 'sprint' }), reponse({ reTest: true }),
    reponse({ question: 'Q-000099' }), reponse({ question: 'Q-000010' }), reponse({ reponsesProposees: undefined }),
  ];
  assert.deepEqual(estimer(FILE.flatMap((r, i) => [intrus[i], r]).concat(intrus.slice(5))), FINAL);
});

test('25. cas neutres, rien de modifié', () => {
  const { 'elo.interne.k': _, ...incomplets } = REGLAGES_ELO_DE_TEST;
  assert.deepEqual(estimerElo(BASE, FILE, PAR_ID, incomplets), BASE);
  assert.deepEqual(estimerElo(BASE, FILE, null, REGLAGES_ELO_DE_TEST), BASE);
  assert.deepEqual(estimerElo(BASE, FILE, null, null), BASE);
  assert.deepEqual(estimer(FILE, { valeur: 1000, provisoire: true }), { ...BASE, reponsesComptees: null });
  const base = Object.freeze({ ...BASE });
  const file = Object.freeze(FILE.map((r) => Object.freeze({ ...r })));
  assert.deepEqual(estimer(file, base), FINAL);
});

test('26. ELO de départ du palier, plancher compris', () => {
  // 40 × (1 − p), p = 0,5 + 0,5 / (1 + 10^((question − 1000) / 400)).
  const attendu = (elo) => Math.round((1000 + 40 * (0.5 - 0.5 / (1 + 10 ** ((elo - 1000) / 400)))) * 100) / 100;
  assert.equal(estimer([reponse({ question: 'Q-000008' })]).valeur, attendu(1300));
  assert.equal(estimer([reponse({ question: 'Q-000009' })]).valeur, attendu(1000));
});

test('27. calculerEstimation : nombre, objet, base', () => {
  const base = { valeur: 1000, provisoire: true, reponsesComptees: 4 };
  assert.deepEqual(calculerEstimation(base, [{}], (v, r) => v + r.length), { valeur: 1001, provisoire: true, reponsesComptees: 4, estime: true });
  let recue;
  const rendu = calculerEstimation(base, [], (v, r, b) => { recue = b; return { valeur: 7, provisoire: false, reponsesComptees: 9 }; });
  assert.deepEqual(rendu, { valeur: 7, provisoire: false, reponsesComptees: 9, estime: false });
  assert.equal(recue, base);
  assert.equal(calculerEstimation(null, [], () => 1), null);
});

test('28. texteElo', () => {
  assert.equal(texteElo(null), '');
  for (const reponsesComptees of [0, null, undefined]) assert.equal(texteElo({ valeur: 1000, provisoire: true, reponsesComptees }), '');
  assert.equal(texteElo({ valeur: 1012.37, provisoire: true, reponsesComptees: 3 }), 'ELO 1012 · provisoire');
  assert.equal(texteElo({ valeur: 1012.5, provisoire: false, reponsesComptees: 40 }), 'ELO 1013');
  assert.equal(texteElo({ valeur: 989.14, provisoire: false, reponsesComptees: 6 }), 'ELO 989');
});

test('29. la valeur officielle remplace l’estimation ; le mode test ne change rien', async () => {
  const m = await monde();
  m.s.definirEstimateur((valeur, reponses, base) => estimerElo(base, reponses, PAR_ID, REGLAGES_ELO_DE_TEST));
  m.serveur.elo = BASE;
  await m.s.synchroniser({ memeSiVide: true });
  const jouer = async (champs) => { for (const { question, resultat } of FILE) await m.jouer(1, { mode: 'classé', niveau: '', question, resultat, ...champs }); };
  await jouer({ modeTest: true });
  assert.equal((await m.s.etatDeLaFile()).enAttente, 0);
  assert.deepEqual(await m.s.lireElo(), { ...BASE, estime: false });
  await jouer();
  assert.deepEqual(await m.s.lireElo(), { ...FINAL, estime: true });
  m.serveur.elo = { valeur: 1011.2, provisoire: false, reponsesComptees: 5 };
  await m.s.synchroniser();
  assert.deepEqual(await m.s.lireElo(), { valeur: 1011.2, provisoire: false, reponsesComptees: 5, estime: false });
});

test('structure : aucune formule hors du moteur, démarrage branché', () => {
  const lire = (chemin) => readFileSync(new URL(`../../${chemin}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  for (const f of ['client/elo/estimation.js', 'client/elo/branchement.js', 'serveur/logique/elo-officiel.js', 'serveur/elo-officiel.js', 'serveur/installation-elo.js']) {
    assert.ok(!/Math\.pow|\*\*|arrondirElo|kDeLaTranche|probabiliteDeReussite|localStorage|sessionStorage/.test(lire(f)), f);
  }
  assert.match(lire('client/demarrage.js'), /lancer\(demarrerElo\)/);
  assert.match(lire('serveur/elo-officiel.js'), /'ELO_A_RECALCULER'/);
});
