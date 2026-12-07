// Tests 38 à 43 du lot 201 : émetteur d'événements et conduite d'une partie (données fictives).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appliquerReponse, appliquerReTest } from '../../../../client/jeu/moteur/conduite.js';
import { creerEmetteur, emetteurDuJeu } from '../../../../client/jeu/moteur/evenements.js';
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../../client/jeu/moteur/niveau.js';
import { creerPartie, optionsDuNiveau } from '../../../../client/jeu/moteur/partie.js';
import { paquetDeTest, saisie } from './paquet-de-test.js';

const index = indexerPaquet(paquetDeTest());
const nouvellePartie = () => creerPartie(preparerNiveau(index, 'NIV-0001'), optionsDuNiveau(index, 'p4k2m9x7qa'));

// Les erreurs d'abonnés sont écrites par console.error : on les capture pour ne pas salir la sortie, et pour les compter.
function enCapturantConsole(t) {
  const ecrites = [];
  t.mock.method(console, 'error', (...args) => ecrites.push(args));
  return ecrites;
}

// Émetteur de test : un vrai émetteur dont les émissions sont notées dans l'ordre.
function emetteurDeTest() {
  const emetteur = creerEmetteur();
  const journal = [];
  emetteur.abonnerAuxReponses((e) => journal.push(['reponse', e.question]));
  emetteur.abonnerAuxFinsDePartie((e) => journal.push(['fin', e.partie]));
  return { emetteur, journal };
}

test('38. deux abonnés, dans l’ordre d’abonnement ; le retrait retire l’abonné', () => {
  const emetteur = creerEmetteur();
  const recus = [];
  const retirer1 = emetteur.abonnerAuxReponses((e) => recus.push(['1', e.question]));
  emetteur.abonnerAuxReponses((e) => recus.push(['2', e.question]));
  emetteur.emettreReponse({ question: 'Q-000001' });
  retirer1();
  emetteur.emettreReponse({ question: 'Q-000002' });
  assert.deepEqual(recus, [['1', 'Q-000001'], ['2', 'Q-000001'], ['2', 'Q-000002']]);

  const fins = [];
  const retirerFin = emetteur.abonnerAuxFinsDePartie((e) => fins.push(e.partie));
  emetteur.emettreFinDePartie({ partie: 'p4k2m9x7qa' });
  retirerFin();
  emetteur.emettreFinDePartie({ partie: 'p4k2m9x7qb' });
  assert.deepEqual(fins, ['p4k2m9x7qa']);
  assert.equal(typeof emetteurDuJeu.abonnerAuxReponses, 'function');
});

test('39. un abonné qui lève n’empêche pas le suivant', (t) => {
  const ecrites = enCapturantConsole(t);
  const emetteur = creerEmetteur();
  const recus = [];
  emetteur.abonnerAuxReponses(() => {
    throw new Error('abonné fictif en échec');
  });
  emetteur.abonnerAuxReponses((e) => recus.push(e.question));
  assert.equal(emetteur.emettreReponse({ question: 'Q-000001' }), undefined);
  assert.deepEqual(recus, ['Q-000001']);
  assert.equal(ecrites.length, 1);
});

test('40. promesse jamais résolue : retour immédiat ; promesse rejetée : aucun rejet non géré', async (t) => {
  const ecrites = enCapturantConsole(t);
  const nonGeres = [];
  const surRejet = (raison) => nonGeres.push(raison);
  process.on('unhandledRejection', surRejet);
  try {
    const emetteur = creerEmetteur();
    const recus = [];
    emetteur.abonnerAuxReponses(() => new Promise(() => {}));
    emetteur.abonnerAuxReponses(() => Promise.reject(new Error('rejet fictif')));
    emetteur.abonnerAuxReponses((e) => recus.push(e.question));
    assert.equal(emetteur.emettreReponse({ question: 'Q-000001' }), undefined);
    assert.deepEqual(recus, ['Q-000001']);
    await new Promise((resoudre) => setImmediate(resoudre));
    await new Promise((resoudre) => setImmediate(resoudre));
    assert.deepEqual(nonGeres, []);
    assert.equal(ecrites.length, 1);
  } finally {
    process.off('unhandledRejection', surRejet);
  }
});

test('41. chaque abonné reçoit sa propre copie, gelée en profondeur ; l’événement émis n’est pas touché', (t) => {
  const ecrites = enCapturantConsole(t);
  const emetteur = creerEmetteur();
  // Les vérifications se font APRÈS l'émission : l'émetteur attrape toute erreur d'un abonné,
  // une assertion faite dans l'abonné serait avalée. L'abonné note seulement ce qu'il observe.
  const observations = [];
  const abonne = (e) => {
    observations.push({
      recu: e,
      resultats: e.resultats,
      premier: e.resultats[0],
      geleSuperficiel: Object.isFrozen(e),
      geleListe: Object.isFrozen(e.resultats),
      geleElement: Object.isFrozen(e.resultats[0]),
      // Reflect.set rend false, sans lever d'erreur, sur un objet gelé.
      ecritureRacine: Reflect.set(e, 'score', 0),
      ecritureAjout: Reflect.set(e, 'ajoute', true),
      ecritureElement: Reflect.set(e.resultats[0], 'resultat', 0),
      ecritureAjoutListe: Reflect.set(e.resultats, 'longueur', 9),
    });
  };
  emetteur.abonnerAuxFinsDePartie(abonne);
  emetteur.abonnerAuxFinsDePartie(abonne);
  const evenement = { partie: 'p4k2m9x7qa', score: 1, resultats: [{ question: 'Q-000001', resultat: 1 }] };
  emetteur.emettreFinDePartie(evenement);

  assert.equal(ecrites.length, 0, 'aucun abonné ne doit lever');
  assert.equal(observations.length, 2);
  for (const o of observations) {
    assert.equal(o.geleSuperficiel, true);
    assert.equal(o.geleListe, true);
    assert.equal(o.geleElement, true);
    assert.equal(o.ecritureRacine, false);
    assert.equal(o.ecritureAjout, false);
    assert.equal(o.ecritureElement, false);
    assert.equal(o.ecritureAjoutListe, false);
    assert.equal(o.recu.score, 1);
    assert.deepEqual(o.recu.resultats, [{ question: 'Q-000001', resultat: 1 }]);
    // Une copie, pas l'objet émis, ni aucune de ses parties.
    assert.notEqual(o.recu, evenement);
    assert.notEqual(o.resultats, evenement.resultats);
    assert.notEqual(o.premier, evenement.resultats[0]);
  }
  // Chaque abonné a sa propre copie, à tous les niveaux.
  const [un, deux] = observations;
  assert.notEqual(un.recu, deux.recu);
  assert.notEqual(un.resultats, deux.resultats);
  assert.notEqual(un.premier, deux.premier);
  // L'événement émis reste intact et modifiable.
  assert.equal(evenement.score, 1);
  assert.equal(evenement.resultats[0].resultat, 1);
  assert.equal(Object.isFrozen(evenement), false);
  assert.equal(Object.isFrozen(evenement.resultats), false);
  assert.equal(Object.isFrozen(evenement.resultats[0]), false);
});

test('41 bis. même garantie pour l’événement de réponse', (t) => {
  enCapturantConsole(t);
  const emetteur = creerEmetteur();
  const observations = [];
  emetteur.abonnerAuxReponses((e) => observations.push({ recu: e, gele: Object.isFrozen(e), ecriture: Reflect.set(e, 'resultat', 0) }));
  emetteur.abonnerAuxReponses((e) => observations.push({ recu: e, gele: Object.isFrozen(e), ecriture: Reflect.set(e, 'resultat', 0) }));
  const evenement = { question: 'Q-000001', resultat: 1 };
  emetteur.emettreReponse(evenement);
  assert.equal(observations.length, 2);
  for (const o of observations) {
    assert.equal(o.gele, true);
    assert.equal(o.ecriture, false);
    assert.equal(o.recu.resultat, 1);
    assert.notEqual(o.recu, evenement);
  }
  assert.notEqual(observations[0].recu, observations[1].recu);
  assert.equal(evenement.resultat, 1);
});

test('42. appliquerReponse : réponse, puis fin à la dernière question', () => {
  const { emetteur, journal } = emetteurDeTest();
  let etat = nouvellePartie();
  const fins = [];
  for (const reponse of ['Réponse 1', 'Réponse 1', 'Réponse 2']) {
    const resultat = appliquerReponse(etat, saisie(reponse), emetteur);
    fins.push(resultat.fin);
    etat = resultat.etat;
    assert.ok('correction' in resultat);
  }
  assert.deepEqual(journal, [['reponse', 'Q-000001'], ['reponse', 'Q-000002'], ['reponse', 'Q-000003'], ['fin', 'p4k2m9x7qa']]);
  assert.equal(fins[0], null);
  assert.equal(fins[1], null);
  assert.equal(fins[2].score, 1);
});

test('43. appliquerReTest : une émission de réponse, aucune de fin', () => {
  let etat = nouvellePartie();
  for (const reponse of ['Réponse 1', 'Réponse 2', 'Réponse 2']) etat = appliquerReponse(etat, saisie(reponse), creerEmetteur()).etat;
  const { emetteur, journal } = emetteurDeTest();
  const resultat = appliquerReTest(etat, 'Q-000002', saisie('Réponse 1'), emetteur);
  assert.deepEqual(journal, [['reponse', 'Q-000002']]);
  assert.deepEqual(Object.keys(resultat).sort(), ['correction', 'etat']);
  assert.deepEqual(resultat.etat.reTests, ['Q-000002']);
});
