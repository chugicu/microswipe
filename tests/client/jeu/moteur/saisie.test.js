// Tests 45 et 46 du lot 201 : objet de saisie, nombre de réponses proposées, ordre des contrôles (données fictives).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appliquerReponse, appliquerReTest } from '../../../../client/jeu/moteur/conduite.js';
import { creerEmetteur } from '../../../../client/jeu/moteur/evenements.js';
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../../client/jeu/moteur/niveau.js';
import {
  creerPartie,
  estNombreDeReponsesProposees,
  optionsDuNiveau,
  repondre,
  repondreReTest,
} from '../../../../client/jeu/moteur/partie.js';
import { CHAMPS_EVENEMENT, avecCode, paquetDeTest, saisie } from './paquet-de-test.js';

const index = indexerPaquet(paquetDeTest());
const nouvellePartie = () => creerPartie(preparerNiveau(index, 'NIV-0001'), optionsDuNiveau(index, 'p4k2m9x7qa'));

// Partie du test 29 : deux bonnes réponses sur trois, Q-000003 ratée.
function partieTerminee() {
  let etat = nouvellePartie();
  for (const reponse of ['Réponse 1', 'Réponse 1', 'Réponse 1']) etat = repondre(etat, saisie(reponse)).etat;
  return etat;
}

// Vérifie le code d'erreur, et que ni l'état ni la saisie n'ont changé.
function leveSansRienChanger(appel, etat, s, code) {
  const etatAvant = structuredClone(etat);
  const saisieAvant = s === undefined ? undefined : structuredClone(s);
  assert.throws(appel, avecCode(code));
  assert.deepEqual(etat, etatAvant);
  assert.deepEqual(s, saisieAvant);
}

function emetteurQuiNote() {
  const emetteur = creerEmetteur();
  const emissions = [];
  emetteur.abonnerAuxReponses((e) => emissions.push(e));
  emetteur.abonnerAuxFinsDePartie((e) => emissions.push(e));
  return { emetteur, emissions };
}

test('45. saisie et repondre', () => {
  for (const n of [2, 5, 100]) {
    const { evenementReponse } = repondre(nouvellePartie(), saisie('Réponse 1', { reponsesProposees: n, temps: 2400 }));
    assert.equal(evenementReponse.reponsesProposees, n);
    assert.equal(evenementReponse.temps, 2400);
  }

  const sansNombre = saisie('Réponse 1');
  delete sansNombre.reponsesProposees;
  const invalides = [sansNombre, ...[null, 0, 1, 2.5, '3', NaN, 101].map((n) => saisie('Réponse 1', { reponsesProposees: n }))];
  for (const s of invalides) {
    const etat = nouvellePartie();
    leveSansRienChanger(() => repondre(etat, s), etat, s, 'reponses_proposees_invalides');
  }

  for (const s of [null, undefined, ['Réponse 1'], 'Réponse 1']) {
    const etat = nouvellePartie();
    leveSansRienChanger(() => repondre(etat, s), etat, s, 'saisie_mal_formee');
  }

  const avecChampEnPlus = repondre(nouvellePartie(), saisie('Réponse 1', { autre: 1 }));
  assert.deepEqual(Object.keys(avecChampEnPlus.evenementReponse), CHAMPS_EVENEMENT);
  assert.equal(avecChampEnPlus.correction.resultat, 1);

  // Ordre des contrôles.
  const terminee = partieTerminee();
  leveSansRienChanger(() => repondre(terminee, null), terminee, null, 'partie_terminee');
  const etat = nouvellePartie();
  const tempsEtNombre = saisie('Réponse 1', { temps: -1, reponsesProposees: 1 });
  leveSansRienChanger(() => repondre(etat, tempsEtNombre), etat, tempsEtNombre, 'temps_invalide');
  const reponseNumerique = saisie(3);
  leveSansRienChanger(() => repondre(etat, reponseNumerique), etat, reponseNumerique, 'reponse_mal_formee');
});

test('46. re-test, conduite et estNombreDeReponsesProposees', () => {
  const etat = partieTerminee();
  const re = repondreReTest(etat, 'Q-000003', saisie('Réponse 2', { reponsesProposees: 4 }));
  assert.equal(re.evenementReponse.reponsesProposees, 4);
  assert.equal(re.evenementReponse.reTest, true);

  leveSansRienChanger(() => repondreReTest(etat, 'Q-000001', null), etat, null, 're_test_refuse');
  const unSeul = saisie('Réponse 2', { reponsesProposees: 1 });
  leveSansRienChanger(() => repondreReTest(etat, 'Q-000003', unSeul), etat, unSeul, 'reponses_proposees_invalides');
  assert.deepEqual(etat.reTests, []);

  const neuve = nouvellePartie();
  const premiere = emetteurQuiNote();
  leveSansRienChanger(() => appliquerReponse(neuve, saisie('Réponse 1', { reponsesProposees: 1 }), premiere.emetteur), neuve, undefined, 'reponses_proposees_invalides');
  assert.deepEqual(premiere.emissions, []);
  const seconde = emetteurQuiNote();
  leveSansRienChanger(() => appliquerReTest(etat, 'Q-000003', unSeul, seconde.emetteur), etat, unSeul, 'reponses_proposees_invalides');
  assert.deepEqual(seconde.emissions, []);

  for (const n of [2, 100]) assert.equal(estNombreDeReponsesProposees(n), true);
  for (const n of [1, 101, 2.5, '2']) assert.equal(estNombreDeReponsesProposees(n), false);
});
