// Tests 1 à 7 du lot 401 : lecture et contrôle des sept réglages ELO. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { E, REGLAGES_ELO_DE_TEST } from './elo-donnees-de-test.js';

const avec = (champs) => ({ ...REGLAGES_ELO_DE_TEST, ...champs });
const sans = (...cles) => Object.fromEntries(Object.entries(REGLAGES_ELO_DE_TEST).filter(([cle]) => !cles.includes(cle)));

test('1. lireNombreElo', () => {
  assert.deepEqual(['12', ' 12.5 ', '0'].map(E.lireNombreElo), [12, 12.5, 0]);
  for (const mauvais of ['-1', '1,5', '1e3', '.5', '5.', 'abc', '', null, 12]) assert.equal(E.lireNombreElo(mauvais), null, String(mauvais));
});

test('2. lireTranchesElo', () => {
  assert.deepEqual(E.lireTranchesElo('0:40;5:20;10:10'), [{ depuis: 0, k: 40 }, { depuis: 5, k: 20 }, { depuis: 10, k: 10 }]);
  assert.deepEqual(E.lireTranchesElo('0:8'), [{ depuis: 0, k: 8 }]);
  assert.deepEqual(E.lireTranchesElo('0:8; ;3:4;'), [{ depuis: 0, k: 8 }, { depuis: 3, k: 4 }]);
  assert.deepEqual(E.lireTranchesElo(' 0 : 8 ; 3 : 8 '), [{ depuis: 0, k: 8 }, { depuis: 3, k: 8 }]);
  for (const mauvais of ['1:8', '0:8;0:4', '0:8;5:4;3:2', '0:8;3:9', '0:8;3', '0:8:1', 'a:8', '']) assert.equal(E.lireTranchesElo(mauvais), null, mauvais);
});

test('3. lireListeNommeeElo', () => {
  assert.deepEqual(E.lireListeNommeeElo(REGLAGES_ELO_DE_TEST['elo.paliers']), { facile: 800, moyen: 1000, difficile: 1200, 'avancé': 1400 });
  assert.deepEqual(E.lireListeNommeeElo(''), {});
  assert.deepEqual(E.lireListeNommeeElo('constructor:5'), { constructor: 5 });
  for (const mauvais of ['a:1;a:2', 'a', 'a:1:2', ':1', 'a:abc']) assert.equal(E.lireListeNommeeElo(mauvais), null, mauvais);
});

test('4. lireReglagesElo : réglages valides', () => {
  assert.deepEqual(E.lireReglagesElo(REGLAGES_ELO_DE_TEST), {
    valide: true,
    reglages: {
      depart: 1000,
      kInterne: [{ depuis: 0, k: 40 }, { depuis: 5, k: 20 }, { depuis: 10, k: 10 }],
      provisoire: 5,
      kQuestion: [{ depuis: 0, k: 8 }, { depuis: 3, k: 4 }],
      poidsEntrainement: 0.5,
      paliers: { facile: 800, moyen: 1000, difficile: 1200, 'avancé': 1400 },
      planchers: { difficile: 1100, 'avancé': 1300 },
    },
  });
});

test('5. lireReglagesElo : défauts', () => {
  for (const cle of E.CLES_REGLAGES_ELO) {
    assert.deepEqual(E.lireReglagesElo(sans(cle)), { valide: false, defauts: [{ cle, defaut: 'absente' }] });
    for (const mauvais of ['x', null, 12]) assert.deepEqual(E.lireReglagesElo(avec({ [cle]: mauvais })), { valide: false, defauts: [{ cle, defaut: 'illisible' }] });
  }
  assert.deepEqual(E.lireReglagesElo({ ...sans('elo.paliers'), 'elo.interne.k': '1:8' }).defauts, [
    { cle: 'elo.interne.k', defaut: 'illisible' }, { cle: 'elo.paliers', defaut: 'absente' },
  ]);
  assert.deepEqual(E.lireReglagesElo(null).defauts, E.CLES_REGLAGES_ELO.map((cle) => ({ cle, defaut: 'absente' })));
  assert.equal(E.lireReglagesElo(avec({ 'elo.question.poids_entrainement': '1.5' })).defauts[0].defaut, 'illisible');
  assert.equal(E.lireReglagesElo(avec({ 'elo.paliers': '' })).defauts[0].defaut, 'illisible');
  assert.deepEqual(E.lireReglagesElo(avec({ 'elo.planchers': '' })).reglages.planchers, {});
  assert.deepEqual(E.lireReglagesElo(avec({ 'cle.inconnue': 'x' })), E.lireReglagesElo(REGLAGES_ELO_DE_TEST));
});

test('6. empreinteDesReglagesElo', () => {
  const empreinte = E.empreinteDesReglagesElo(REGLAGES_ELO_DE_TEST);
  const autrement = Object.fromEntries(Object.entries(REGLAGES_ELO_DE_TEST).reverse().map(([cle, valeur]) => [cle, ` ${valeur} `]));
  assert.equal(E.empreinteDesReglagesElo(autrement), empreinte);
  for (const cle of E.CLES_REGLAGES_ELO) assert.notEqual(E.empreinteDesReglagesElo(avec({ [cle]: '7' })), empreinte, cle);
  assert.equal(E.empreinteDesReglagesElo(avec({ 'contenu.version': '9' })), empreinte);
  assert.equal(JSON.parse(E.empreinteDesReglagesElo(sans('elo.paliers')))[5], null);
});

test('7. l\'objet reçu n\'est pas modifié', () => {
  const recu = Object.freeze({ ...REGLAGES_ELO_DE_TEST });
  E.lireReglagesElo(recu);
  E.empreinteDesReglagesElo(recu);
  assert.deepEqual(recu, REGLAGES_ELO_DE_TEST);
});
