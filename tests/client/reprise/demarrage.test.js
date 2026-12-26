// Tests 25 à 30 du lot 209 : démarrage de la reprise, dépendances doublées, puis parcours de bout en bout avec le vrai moteur. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerEmetteur } from '../../../client/jeu/moteur/evenements.js';
import { creerDerouleDeLaPartie } from '../../../client/jeu/ecran/regles-ecran.js';
import { appliquerReponse } from '../../../client/jeu/moteur/conduite.js';
import { demarrerReprise, reinitialiserLaReprisePourLesTests } from '../../../client/reprise/demarrage.js';
import { creerEnregistrement, decisionALOuverture } from '../../../client/reprise/regles.js';
import { creerReprise } from '../../../client/reprise/suivi.js';
import { attendre, creerDepotMemoire, emettre, etatApres, indexFictif, registre, saisieJuste, silence } from './aide.js';

function enregistrementDe(etat, version = indexFictif().versionContenu) {
  return creerEnregistrement({ compte: 'local', etat, versionContenu: version, enregistreLe: '2026-12-09T12:00:00.000Z' });
}

function monter({ enregistrement = enregistrementDe(etatApres(2)), index = indexFictif(), partieEnCours = false, ouvrirLaPartie = null } = {}) {
  reinitialiserLaReprisePourLesTests();
  let finAccueil;
  const accueilTermine = new Promise((r) => { finAccueil = r; });
  const evenementsDeLIndex = new EventTarget();
  const etat = { index };
  const depot = creerDepotMemoire({ lignes: enregistrement ? [enregistrement] : [] });
  const ouvertures = [];
  const evenements = new EventTarget();
  const reprise = demarrerReprise({
    accueilTermine,
    evaluationReglee: () => Promise.resolve(),
    indexEnCours: () => etat.index,
    evenementsDeLIndex,
    partieEnCours: () => partieEnCours,
    ouvrirLaPartie: ouvrirLaPartie ?? ((a) => { ouvertures.push(a); }),
    registreDesMecaniques: registre,
    creerDepotDeReprise: () => depot,
    compteCourant: () => 'local',
    evenements,
  });
  return { reprise, finAccueil, evenementsDeLIndex, etat, depot, ouvertures, evenements };
}
const laisser = async () => { for (let i = 0; i < 5; i++) await attendre(); };

test('25. rien avant l’accueil ni avant le premier index ; une ouverture ensuite', async () => {
  const m = monter({ index: null });
  await laisser();
  assert.equal(m.ouvertures.length, 0);
  m.finAccueil();
  await laisser();
  assert.equal(m.ouvertures.length, 0); // pas d'index
  m.etat.index = indexFictif();
  await laisser();
  assert.equal(m.ouvertures.length, 0); // aucun index-change reçu
  m.evenementsDeLIndex.dispatchEvent(new Event('index-change'));
  await laisser();
  assert.equal(m.ouvertures.length, 1);
  const a = m.ouvertures[0];
  assert.deepEqual(a.etat, etatApres(2));
  assert.equal(a.index, m.etat.index);
  assert.equal(a.sansEntree, true);
  assert.equal(a.contexte.niveau, 'NIV-0001');
  assert.deepEqual(a.intercalaire, { titre: 'Ta partie reprend', texte: `${a.contexte.titre} · question 3 sur 3`, bouton: 'Continuer' });
});

test('25 bis. index déjà là : rien avant la fin de l’accueil, reprise ensuite', async () => {
  const m = monter();
  await laisser();
  assert.equal(m.ouvertures.length, 0);
  m.finAccueil();
  await laisser();
  assert.equal(m.ouvertures.length, 1);
});

test('26. index arrivé plus tard : un second index-change ne rouvre rien', async () => {
  const m = monter({ index: null });
  m.finAccueil();
  await laisser();
  m.etat.index = indexFictif();
  m.evenementsDeLIndex.dispatchEvent(new Event('index-change'));
  await laisser();
  m.evenementsDeLIndex.dispatchEvent(new Event('index-change'));
  await laisser();
  assert.equal(m.ouvertures.length, 1);
});

test('27. contenu changé : dépôt vide, aucune ouverture', async () => {
  await silence(async () => {
    const m = monter({ enregistrement: enregistrementDe(etatApres(2), 1) });
    m.finAccueil();
    await laisser();
    await m.reprise.termine();
    assert.equal(m.ouvertures.length, 0);
    assert.equal(m.depot.magasin.size, 0);
  });
});

test('28. partie déjà ouverte : rien, l’enregistrement reste', async () => {
  const m = monter({ partieEnCours: true });
  m.finAccueil();
  await laisser();
  assert.equal(m.ouvertures.length, 0);
  assert.equal(m.depot.magasin.size, 1);
});

test('29. ouvrirLaPartie qui lève : dépôt vide, erreur écrite', async () => {
  const erreurs = [];
  const e = console.error;
  console.error = (x) => erreurs.push(x);
  try {
    const m = monter({ ouvrirLaPartie: () => { throw new Error('boum'); } });
    m.finAccueil();
    await laisser();
    await m.reprise.termine();
    assert.equal(m.depot.magasin.size, 0);
    assert.equal(erreurs.length, 1);
  } finally {
    console.error = e;
  }
});

test('30. de bout en bout, avec le vrai moteur : une seule fin, toutes les questions', async () => {
  const emetteur = creerEmetteur();
  const evenements = new EventTarget();
  const depot = creerDepotMemoire();
  const index = indexFictif();
  const lancer = () => creerReprise({ depot, evenements, compteCourant: () => 'local', lireIndex: () => index });
  // Première ouverture : deux réponses, puis « interruption ».
  const premiere = lancer();
  await premiere.pret;
  let etat = etatApres(0);
  emettre(evenements, 'partie-ouverte', { partie: etat.partie, niveau: etat.niveau, modeTest: false });
  const deroule = creerDerouleDeLaPartie(etat, (e, s) => appliquerReponse(e, s, emetteur));
  for (let i = 0; i < 2; i++) {
    const r = deroule.appliquer(saisieJuste(deroule.etat()));
    emettre(evenements, 'reponse-appliquee', { etat: r.etat, modeTest: false });
  }
  await attendre();
  await premiere.termine();
  premiere.arreter();
  // Réouverture : nouvelle instance, même dépôt.
  const seconde = lancer();
  await seconde.pret;
  const decision = decisionALOuverture({ enregistrement: seconde.enAttente(), compte: 'local', index, registre: registre() });
  assert.equal(decision.action, 'reprendre');
  const fins = [];
  emetteur.abonnerAuxFinsDePartie((f) => fins.push(f));
  const suite = creerDerouleDeLaPartie(decision.etat, (e, s) => appliquerReponse(e, s, emetteur));
  assert.equal(suite.rang(), 3);
  while (suite.questionCourante()) suite.appliquer(saisieJuste(suite.etat()));
  assert.equal(fins.length, 1);
  const N = suite.total();
  assert.equal(fins[0].questionsDeLaPartie, N);
  assert.equal(fins[0].resultats.length, N);
  assert.deepEqual(fins[0].resultats.map((r) => r.question), etat.questions.map((q) => q.id));
  seconde.arreter();
});
