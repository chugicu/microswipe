// Tests 34 à 47 du lot 208 : suivi, dépôt en mémoire, émetteur d'essai, fournisseur d'options. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { creerEmetteur } from '../../../client/jeu/moteur/evenements.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { registreDesMecaniques } from '../../../client/jeu/ecran/mecaniques.js';
import { creerProgression, preparerPourLeChemin } from '../../../client/progression/suivi.js';
import '../../../client/jeu/swipe/swipe.js';
import '../../../client/jeu/qcu/qcu.js';
import '../../../client/jeu/qcm/qcm.js';
import '../../../client/jeu/tri/tri.js';
import { INDEX_FICTIF, QUESTIONS_FICTIVES, fin, ligne, preparerFictif } from './chemin-fictif.js';
import { creerDepotMemoire } from './depot-memoire.js';

const attendre = () => new Promise((resolve) => setImmediate(resolve));

// INDEX_FICTIF n'a pas de réglages d'étoiles : l'index du paquet fictif sert au fournisseur d'options.
// Compte fictif des essais de ce fichier (lot 303 : la progression n'a plus de compte par défaut).
const COMPTE_LOCAL = 'local';

function monter({ depot = creerDepotMemoire(), index = INDEX_FICTIF, installation = { installee: true, moyen: 'aucun' }, invitations = [], preparer = (i, id) => preparerFictif()(id), compte = () => COMPTE_LOCAL, ...autres } = {}) {
  const emetteur = creerEmetteur();
  const reperes = { index, ecouteurs: new Set() };
  const progression = creerProgression({
    depot,
    emetteur,
    compteCourant: compte,
    maintenant: () => '2026-12-09T12:00:00.000Z',
    lireIndex: () => reperes.index,
    ecouterIndex: (fn) => { reperes.ecouteurs.add(fn); return () => reperes.ecouteurs.delete(fn); },
    preparer,
    etatDeLInstallation: () => installation,
    demanderInvitation: () => invitations.push(1),
    ...autres,
  });
  return { progression, emetteur, depot, reperes, invitations };
}
const jouer = async (m, ...fins) => { for (const f of fins) m.emetteur.emettreFinDePartie(f); await attendre(); await attendre(); };

test('34. rien avant le chargement des lignes', async () => {
  const m = monter();
  assert.equal(m.progression.charge(), false);
  assert.equal(m.progression.etatDeLaCarte(), null);
  assert.equal(m.progression.source.lire(), null);
  await m.progression.pret;
  assert.equal(m.progression.etatDeLaCarte().niveauCourant, 'NIV-A1');
  const lecture = m.progression.source.lire();
  assert.equal(lecture.apparence, 'normale');
  assert.equal(lecture.etoilesVisibles, true);
});

test('35. la ligne est en mémoire avant l’écriture du dépôt', async () => {
  let ouvrir;
  const delai = new Promise((resolve) => { ouvrir = resolve; });
  const depot = creerDepotMemoire({ delai });
  const m = monter({ depot });
  await m.progression.pret;
  let changements = 0;
  m.progression.evenements.addEventListener('progression-changee', () => { changements += 1; });
  m.emetteur.emettreFinDePartie(fin('NIV-A1', { etoiles: 2 }));
  await attendre();
  assert.equal(changements, 1);
  assert.equal(m.progression.etatDeLaCarte().mondes[0].niveaux[0].etoiles, 2);
  assert.equal(depot.magasin.size, 0);
  ouvrir();
  await attendre();
  assert.equal(depot.magasin.get('local|NIV-A1').etoiles, 2);
});

test('36. mode test ou autre mode : rien', async () => {
  const m = monter();
  await m.progression.pret;
  let changements = 0;
  m.progression.evenements.addEventListener('progression-changee', () => { changements += 1; });
  await jouer(m, fin('NIV-A1', { modeTest: true }), fin('NIV-A1', { mode: 'entrainement' }));
  assert.equal(changements, 0);
  assert.equal(m.depot.magasin.size, 0);
  assert.equal(m.depot.ecritures, 0);
  assert.equal(m.progression.deblocageDe('pabcdefghi'), null);
});

test('37. écriture en échec : deux essais, puis console.error', async () => {
  const erreurs = [];
  const origine = console.error;
  console.error = (...a) => erreurs.push(a);
  try {
    const deux = monter({ depot: creerDepotMemoire({ echecs: 2 }) });
    await deux.progression.pret;
    await jouer(deux, fin('NIV-A1'));
    assert.equal(deux.progression.etatDeLaCarte().mondes[0].niveaux[0].etat, 'reussi');
    assert.equal(erreurs.length, 1);
    assert.equal(deux.depot.ecritures, 2);
    const un = monter({ depot: creerDepotMemoire({ echecs: 1 }) });
    await un.progression.pret;
    await jouer(un, fin('NIV-A1'));
    assert.equal(un.depot.ecritures, 2);
    assert.ok(un.depot.magasin.has('local|NIV-A1'));
    assert.equal(erreurs.length, 1);
  } finally {
    console.error = origine;
  }
});

test('38. lecture en échec : on part de zéro', async () => {
  const origine = console.error;
  console.error = () => {};
  try {
    const m = monter({ depot: creerDepotMemoire({ lecturesEnEchec: true }) });
    await m.progression.pret;
    assert.equal(m.progression.charge(), true);
    assert.equal(m.progression.etatDeLaCarte().niveauCourant, 'NIV-A1');
    await jouer(m, fin('NIV-A1'));
    assert.equal(m.progression.etatDeLaCarte().mondes[0].niveaux[1].etat, 'ouvert');
  } finally {
    console.error = origine;
  }
});

test('39. fin reçue avant le chargement : appliquée après, sur la ligne chargée', async () => {
  const depot = creerDepotMemoire({ lignes: [ligne('NIV-A1', { etoiles: 1, reussites: 1, tentatives: 3 })] });
  const m = monter({ depot });
  m.emetteur.emettreFinDePartie(fin('NIV-A1', { etoiles: 2 }));
  await attendre(); await attendre();
  const l = depot.magasin.get('local|NIV-A1');
  assert.equal(l.tentatives, 4);
  assert.equal(l.etoiles, 2);
});

test('40. deux comptes', async () => {
  const depot = creerDepotMemoire({ lignes: [ligne('NIV-A1', { etoiles: 1 }), { ...ligne('NIV-A2', { etoiles: 1 }), compte: 'compte-B' }] });
  let compte = 'local';
  const m = monter({ depot, compte: () => compte });
  await m.progression.pret;
  assert.equal(m.progression.etatDeLaCarte().mondes[0].niveaux[0].etat, 'reussi');
  compte = 'compte-B';
  await m.progression.recharger();
  const niveaux = m.progression.etatDeLaCarte().mondes[0].niveaux;
  assert.equal(niveaux[0].etat, 'ouvert');
  assert.equal(niveaux[1].etat, 'reussi'); // un niveau réussi ne se referme jamais
});

test('41. survie au redémarrage', async () => {
  const depot = creerDepotMemoire();
  const m = monter({ depot });
  await m.progression.pret;
  await jouer(m, fin('NIV-A1'), fin('NIV-A2'));
  const avant = m.progression.etatDeLaCarte();
  const m2 = monter({ depot });
  await m2.progression.pret;
  assert.deepEqual(m2.progression.etatDeLaCarte(), avant);
});

test('42. deblocageDe', async () => {
  const m = monter();
  await m.progression.pret;
  await jouer(m, fin('NIV-A1', { partie: 'p000000001' }));
  assert.equal(m.progression.deblocageDe('p000000001'), 'niveau');
  await jouer(m, fin('NIV-A1', { partie: 'p000000002' }));
  assert.equal(m.progression.deblocageDe('p000000002'), null);
  assert.equal(m.progression.deblocageDe('p000000001'), null);
  await jouer(m, fin('NIV-A2', { etoiles: 3 }), fin('NIV-A4', { etoiles: 3, partie: 'p000000003' }));
  assert.equal(m.progression.deblocageDe('p000000003'), 'boss');
  await jouer(m, fin('NIV-AB', { partie: 'p000000004', etoiles: 0, type: 'boss' }));
  assert.equal(m.progression.deblocageDe('p000000004'), 'monde');
});

test('43. invitation après la 1re et la 10e partie seulement', async () => {
  const m = monter({ installation: { installee: false, moyen: 'consignes' } });
  await m.progression.pret;
  const appels = [];
  for (let i = 1; i <= 12; i += 1) {
    const avant = m.invitations.length;
    await jouer(m, fin(i % 2 ? 'NIV-A1' : 'NIV-A2', { etoiles: i === 3 ? 0 : 1, reussi: i !== 3 }));
    if (m.invitations.length > avant) appels.push(i);
  }
  assert.deepEqual(appels, [1, 10]);
  for (const installation of [{ installee: true, moyen: 'consignes' }, { installee: false, moyen: 'aucun' }]) {
    const autre = monter({ installation });
    await autre.progression.pret;
    for (let i = 0; i < 12; i += 1) await jouer(autre, fin('NIV-A1'));
    assert.equal(autre.invitations.length, 0);
  }
  const test = monter({ installation: { installee: false, moyen: 'bouton' } });
  await test.progression.pret;
  await jouer(test, fin('NIV-A1', { modeTest: true }));
  assert.equal(test.invitations.length, 0);
});

test('43 bis. demanderInvitation qui lève : la ligne est gardée, l’événement émis', async () => {
  const origine = console.error;
  console.error = () => {};
  try {
    const m = monter({ installation: { installee: false, moyen: 'bouton' }, demanderInvitation: () => { throw new Error('non'); } });
    await m.progression.pret;
    let changements = 0;
    m.progression.evenements.addEventListener('progression-changee', () => { changements += 1; });
    await jouer(m, fin('NIV-A1'));
    assert.equal(changements, 1);
    assert.equal(m.progression.etatDeLaCarte().mondes[0].niveaux[0].etat, 'reussi');
  } finally {
    console.error = origine;
  }
});

function indexDuJeu() {
  return indexerPaquet(gelerEnProfondeur(paquetInternesFictif()));
}

test('44. fournisseur d’options', async () => {
  const index = indexDuJeu();
  const registre = registreDesMecaniques();
  const m = monter({ index, preparer: (i, id) => preparerPourLeChemin(i, id, registre) });
  await m.progression.pret;
  const fournir = (idNiveau) => m.progression.fournisseurDOptions({ index, idNiveau, idPartie: 'pabcdefghi', aleatoire: () => 0.5 });
  const normal = fournir('NIV-0001');
  assert.equal(normal.tirage, null);
  assert.equal(normal.reTestAutorise, true);
  assert.throws(() => fournir('NIV-0002'), { code: 'niveau_verrouille' });
  assert.throws(() => fournir('NIV-0004'), { code: 'niveau_verrouille' });
  const tout = [];
  for (const id of ['NIV-0001', 'NIV-0002', 'NIV-0003', 'NIV-0013']) tout.push(fin(id, { etoiles: 2 })); // lot 211 : révélation de MON-01
  await jouer(m, ...tout);
  const boss = fournir('NIV-0004');
  assert.equal(boss.seuilsEtoiles, null);
  assert.equal(boss.tirage.nombre, 4);
  assert.equal(boss.reTestAutorise, false);
});

test('44 bis. boss à la réserve insuffisante', async () => {
  const index = indexDuJeu();
  const registre = registreDesMecaniques();
  const court = (i, id) => (id === 'NIV-0004' ? { jouable: true, questions: [{ id: 'Q-1' }] } : preparerPourLeChemin(i, id, registre));
  const m = monter({ index, preparer: court, depot: creerDepotMemoire({ lignes: ['NIV-0001', 'NIV-0002', 'NIV-0003', 'NIV-0013'].map((id) => ligne(id, { etoiles: 2 })) }) });
  await m.progression.pret;
  assert.throws(() => m.progression.fournisseurDOptions({ index, idNiveau: 'NIV-0004', idPartie: 'pabcdefghi', aleatoire: () => 0 }), { code: 'niveau_verrouille' });
});

test('45. chemin gardé par index', async () => {
  let appels = 0;
  const m = monter({ preparer: (i, id) => { appels += 1; return preparerFictif()(id); } });
  await m.progression.pret;
  m.progression.etatDeLaCarte();
  const premier = appels;
  assert.equal(premier, Object.keys(QUESTIONS_FICTIVES).length);
  await jouer(m, fin('NIV-A1'), fin('NIV-A2'));
  m.progression.etatDeLaCarte();
  assert.equal(appels, premier);
  m.reperes.index = { ...INDEX_FICTIF };
  m.progression.etatDeLaCarte();
  assert.equal(appels, premier * 2);
});

test('46. source.ecouter : progression et index', async () => {
  const m = monter();
  await m.progression.pret;
  let appels = 0;
  const retirer = m.progression.source.ecouter(() => { appels += 1; });
  await jouer(m, fin('NIV-A1'));
  assert.equal(appels, 1);
  m.reperes.ecouteurs.forEach((fn) => fn());
  assert.equal(appels, 2);
  retirer();
  assert.equal(m.reperes.ecouteurs.size, 0);
  await jouer(m, fin('NIV-A2'));
  assert.equal(appels, 2);
});

test('47. preparerPourLeChemin sur le paquet fictif', () => {
  const index = indexDuJeu();
  const registre = registreDesMecaniques();
  const attendu = { 'NIV-0001': 3, 'NIV-0004': 6, 'NIV-0007': 5, 'NIV-0011': 3 };
  for (const [id, n] of Object.entries(attendu)) {
    const p = preparerPourLeChemin(index, id, registre);
    assert.equal(p.jouable, true, id);
    assert.equal(p.questions.length, n, id);
  }
  for (const n of index.niveaux) assert.equal(preparerPourLeChemin(index, n.ID, registre).jouable, true, n.ID);
  assert.deepEqual(preparerPourLeChemin(index, 'NIV-INCONNU', registre), { jouable: false, questions: [] });
  const sansEcran = new Map([...registre].filter(([nom]) => nom !== 'swipe'));
  assert.equal(preparerPourLeChemin(index, 'NIV-0001', Object.freeze(sansEcran)).jouable, false);
});
