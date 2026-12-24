// Tests 15 à 18 du lot 303 : démarrage en deux temps, effacement des lignes `local`, droits, rechargement. Dépendances injectées.
import test from 'node:test';
import assert from 'node:assert/strict';
import { brancherLesDroits, creerFournisseurDeDroits, creerRechargement, creerSecondTemps, definirReponsesEnAttente, demarrerCompte, effacerLesLignesLocales } from '../../../client/compte/demarrage.js';
import { creerSession } from '../../../client/compte/session.js';
import { ecouterLaSessionPartagee } from '../../../client/compte/session-partagee.js';
import { disableUnlock, touchUnlock } from '../../../client/compte/unlock.js';
import { TEXTES_DU_COMPTE, lireSessionPartagee } from '../../../client/compte/regles.js';
import { MIGRATIONS } from '../../../client/stockage/migrations.js';
import { creerDepotIndexedDB } from '../../../client/progression/depot-indexeddb.js';
import { creerDepotDeReprise } from '../../../client/reprise/depot-indexeddb.js';
import { creerDepotDuBestiaire } from '../../../client/bestiaire/depot-indexeddb.js';
import { creerBaseEnMemoire } from '../stockage/base-memoire.js';
import { MOT_DE_PASSE, carnetReaFictif, pageFictive, reponseDeConnexion, stockageEnMemoire } from './aide.js';

const attendre = () => new Promise((r) => setImmediate(r));

function monter({ valeurs = {}, partie = { enCours: false }, preferences = [] } = {}) {
  const stockage = stockageEnMemoire(valeurs);
  globalThis.localStorage = stockage;
  const page = pageFictive();
  const carnet = carnetReaFictif((r) => (r.a === 'login' ? reponseDeConnexion() : { ok: true }));
  const session = creerSession({
    appelerCarnetRea: carnet.appeler,
    lire: () => lireSessionPartagee(stockage.getItem('cr:session')),
    ecrire: (jeton, utilisateur) => stockage.setItem('cr:session', JSON.stringify({ token: jeton, user: utilisateur })),
    effacer: () => { stockage.removeItem('cr:session'); stockage.removeItem('cr:unlockAsked'); },
    ecouter: (fn) => ecouterLaSessionPartagee(fn, page),
    touchUnlock, disableUnlock,
  });
  const journal = [];
  const dialogues = [];
  const lignes = [];
  const demarrages = ['a', 'b', 'c'].map((nom) => () => { journal.push(nom); assert.equal(session.compteCourant(), 'compte-A'); });
  const secondTemps = creerSecondTemps({
    demarrages, lancer: (f) => f(),
    effacerLesLignesLocales: () => journal.push('effacement'),
    brancherLesDroits: () => journal.push('droits'),
    suite: () => journal.push('suite'),
  });
  const ecrans = { connexions: [], provisoires: [], retraits: 0, verrous: 0, afficherConnexion(o) { this.connexions.push(o); }, afficherProvisoire(o) { this.provisoires.push(o); }, afficherVerrou() { this.verrous += 1; }, retirer() { this.retraits += 1; } };
  const rechargements = { n: 0, planifies: [] };
  const prefs = new Map(preferences);
  demarrerCompte({
    secondTemps, session, ecrans,
    accueilTermine: Promise.resolve(),
    appelerCarnetRea: carnet.appeler,
    preferences: { lire: async (cle) => prefs.get(cle), ecrire: async (l) => prefs.set(l.cle, l) },
    partieEnCours: () => partie.enCours,
    recharger: () => { rechargements.n += 1; },
    planifier: (fn) => { rechargements.planifies.push(fn); return rechargements.planifies.length; },
    annuler: () => {},
    ouvrirDialogue: (o) => dialogues.push(o), annoncer: () => {}, ajouterLigneProfil: (l) => lignes.push(l), rafraichirProfil: () => {},
    cible: null, fenetre: null, maintenant: () => Date.now(),
  });
  return { session, stockage, page, journal, ecrans, rechargements, partie, prefs, dialogues, lignes };
}

test('15. sans session : second temps non lancé ; après connecter : tout lancé une fois, dans l\'ordre, après l\'effacement des lignes local', async () => {
  const m = monter();
  await attendre();
  assert.deepEqual(m.journal, []);
  assert.equal(m.ecrans.connexions.length, 1);
  await m.ecrans.connexions[0].surConnexion('prenom.a', MOT_DE_PASSE);
  await attendre();
  assert.deepEqual(m.journal, ['effacement', 'droits', 'a', 'b', 'c', 'suite']);
  assert.equal(m.ecrans.retraits, 1);
  await attendre();
  assert.deepEqual(m.journal.filter((x) => x === 'a').length, 1);
  assert.equal(m.rechargements.n, 0, 'la connexion qui lance le second temps ne recharge pas');

  const restaure = monter({ valeurs: { 'cr:session': JSON.stringify({ token: 'j'.repeat(45), user: { id: 'compte-A', username: 'prenom.a' } }) } });
  await attendre();
  assert.deepEqual(restaure.journal, ['effacement', 'droits', 'a', 'b', 'c', 'suite']);
  assert.equal(restaure.ecrans.connexions.length, 0);
});

test('15 bis. mot de passe provisoire : le second temps attend le changement', async () => {
  const stockage = stockageEnMemoire();
  globalThis.localStorage = stockage;
  const carnet = carnetReaFictif((r) => (r.a === 'login' ? reponseDeConnexion({ mustChange: true }) : { ok: true }));
  const session = creerSession({
    appelerCarnetRea: carnet.appeler, lire: () => null, ecrire: () => {}, effacer: () => {}, ecouter: () => () => {}, touchUnlock: () => {}, disableUnlock: () => {},
  });
  const journal = [];
  const ecrans = { connexions: [], provisoires: [], afficherConnexion(o) { this.connexions.push(o); }, afficherProvisoire(o) { this.provisoires.push(o); }, afficherVerrou() {}, retirer() {} };
  demarrerCompte({
    secondTemps: creerSecondTemps({ demarrages: [() => journal.push('a')], lancer: (f) => f(), effacerLesLignesLocales: () => {}, brancherLesDroits: () => {}, suite: () => {} }),
    session, ecrans, accueilTermine: Promise.resolve(), appelerCarnetRea: carnet.appeler,
    preferences: { lire: async () => undefined, ecrire: async () => {} },
    partieEnCours: () => false, recharger: () => {}, ouvrirDialogue: () => {}, annoncer: () => {}, ajouterLigneProfil: () => {}, rafraichirProfil: () => {}, cible: null, fenetre: null,
  });
  await attendre();
  await ecrans.connexions[0].surConnexion('prenom.a', MOT_DE_PASSE);
  await attendre();
  assert.equal(ecrans.provisoires.length, 1);
  assert.deepEqual(journal, []);
  await ecrans.provisoires[0].surEnregistrer('provisoire', 'nouveau');
  await attendre();
  assert.deepEqual(journal, ['a']);
});

test('16. effacement des lignes local : seules les lignes local disparaissent, preferences intact, second passage sans effet', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const obtenirBase = async () => base;
  const depots = { progression: creerDepotIndexedDB({ obtenirBase }), reprise: creerDepotDeReprise({ obtenirBase }), bestiaire: creerDepotDuBestiaire({ obtenirBase }) };
  for (const compte of ['local', 'compte-A']) {
    await base.ecrire('progression', { compte, niveau: 'NIV-0001', etoiles: 1 });
    await base.ecrire('progression', { compte, niveau: 'NIV-0002', etoiles: 2 });
    await base.ecrire('reprise', { compte, partie: 'p' });
    await base.ecrire('bestiaire', { compte, espece: 'ESP-A' });
    await base.ecrire('bestiaire', { compte, espece: 'ESP-B' });
    await base.ecrire('bestiaire-niveaux', { compte, niveaux: ['NIV-0001'] });
  }
  await base.ecrire('preferences', { cle: 'vibration', active: true });
  await effacerLesLignesLocales(depots);
  for (const magasin of ['progression', 'reprise', 'bestiaire', 'bestiaire-niveaux']) {
    const lignes = await base.lireTout(magasin);
    assert.ok(lignes.length > 0 && lignes.every((l) => l.compte === 'compte-A'), magasin);
  }
  assert.equal((await base.lireTout('progression')).length, 2);
  assert.deepEqual(await base.lireTout('preferences'), [{ cle: 'vibration', active: true }]);
  await effacerLesLignesLocales(depots);
  assert.equal((await base.lireTout('progression')).length, 2);
  // Un échec est écrit dans la console, sans rien propager.
  const sauve = console.error;
  const ecrits = [];
  console.error = (e) => ecrits.push(e);
  try {
    await effacerLesLignesLocales({ progression: { effacerLignes: async () => { throw new Error('x'); } }, reprise: depots.reprise, bestiaire: depots.bestiaire });
  } finally {
    console.error = sauve;
  }
  assert.equal(ecrits.length, 1);
});

test('17. fournisseur de droits : profil ok → droits ; ok faux, rejet ou idCompte différent → aucun droit', async () => {
  const AUCUN = { contenu: false, resultats: false };
  const monterFournisseur = (reponse) => creerFournisseurDeDroits({
    appelerServeur: async (action) => { assert.equal(action, 'profil'); if (reponse instanceof Error) throw reponse; return reponse; },
    compteCourant: () => 'compte-A',
  });
  assert.deepEqual(await monterFournisseur({ ok: true, idCompte: 'compte-A', droits: { contenu: true, resultats: false } })(), { contenu: true, resultats: false });
  assert.deepEqual(await monterFournisseur({ ok: false, erreur: 'session_invalide' })(), AUCUN);
  assert.deepEqual(await monterFournisseur(new Error('reseau'))(), AUCUN);
  const sauve = console.error;
  const ecrits = [];
  console.error = (e) => ecrits.push(e);
  try {
    assert.deepEqual(await monterFournisseur({ ok: true, idCompte: 'compte-B', droits: { contenu: true, resultats: true } })(), AUCUN);
  } finally {
    console.error = sauve;
  }
  assert.equal(ecrits.length, 1);
  assert.equal(typeof brancherLesDroits, 'function');
});

test('18. rechargement hors partie : tout de suite sans partie ; pendant une partie, pas avant la fin ; trois événements : un seul rechargement', async () => {
  const m = monter();
  await attendre();
  await m.ecrans.connexions[0].surConnexion('prenom.a', MOT_DE_PASSE);
  await attendre();
  m.session.deconnecter();
  await attendre();
  assert.equal(m.rechargements.n, 1);
  m.page.declencher({ key: 'cr:session', newValue: null });
  m.session.perdreLaSession();
  await attendre();
  assert.equal(m.rechargements.n, 1, 'un seul rechargement');

  const enPartie = monter({ partie: { enCours: true } });
  await attendre();
  await enPartie.ecrans.connexions[0].surConnexion('prenom.a', MOT_DE_PASSE);
  await attendre();
  enPartie.session.deconnecter();
  enPartie.session.perdreLaSession();
  enPartie.session.deconnecter();
  await attendre();
  assert.equal(enPartie.rechargements.n, 0);
  assert.equal(enPartie.rechargements.planifies.length, 1);
  enPartie.rechargements.planifies[0]();
  assert.equal(enPartie.rechargements.n, 0, 'la partie continue');
  enPartie.partie.enCours = false;
  enPartie.rechargements.planifies[0]();
  assert.equal(enPartie.rechargements.n, 1);

  // creerRechargement seul
  let n = 0;
  const r = creerRechargement({ partieEnCours: () => false, recharger: () => { n += 1; } });
  r.demander(); r.demander(); r.demander();
  assert.equal(n, 1);
});

test('18 bis. perte de session : le message survit au rechargement par la préférence, puis s\'affiche une fois', async () => {
  const m = monter({ valeurs: { 'cr:session': JSON.stringify({ token: 'j'.repeat(45), user: { id: 'compte-A', username: 'prenom.a' } }) } });
  await attendre();
  m.session.perdreLaSession();
  await attendre();
  assert.deepEqual(m.prefs.get('session-expiree'), { cle: 'session-expiree', actif: true });
  assert.equal(m.rechargements.n, 1);
  // Après le rechargement : même préférence, aucune session.
  const apres = monter({ preferences: [['session-expiree', { cle: 'session-expiree', actif: true }]] });
  await attendre();
  assert.equal(apres.ecrans.connexions[0].message, 'Ta session a expiré, reconnecte-toi.');
  assert.deepEqual(apres.prefs.get('session-expiree'), { cle: 'session-expiree', actif: false });
  const encore = monter({ preferences: [['session-expiree', { cle: 'session-expiree', actif: false }]] });
  await attendre();
  assert.equal(encore.ecrans.connexions[0].message, '');
});

test('22 bis. verrou affiché : la partie en cours est mise en pause, reprise quand le verrou se retire', async () => {
  const stockage = stockageEnMemoire({
    'cr:session': JSON.stringify({ token: 'j'.repeat(45), user: { id: 'compte-A', username: 'prenom.a' } }),
    'cr:unlock': JSON.stringify({ uid: 'compte-A', id: 'x' }),
    'cr:unlockAt': String(Date.now() - 10 * 60 * 1000),
  });
  globalThis.localStorage = stockage;
  const session = creerSession({
    appelerCarnetRea: async () => ({ ok: true }),
    lire: () => lireSessionPartagee(stockage.getItem('cr:session')),
    ecrire: () => {}, effacer: () => {}, ecouter: () => () => {}, touchUnlock, disableUnlock,
  });
  const etats = [];
  const ecrans = { afficherConnexion() {}, afficherProvisoire() {}, afficherVerrou() { etats.push('verrou'); }, retirer() {} };
  const { verrou } = demarrerCompte({
    secondTemps: () => {}, session, ecrans, accueilTermine: Promise.resolve(),
    appelerCarnetRea: async () => ({ ok: true }),
    preferences: { lire: async () => undefined, ecrire: async () => {} },
    pauseDuVerrou: { definir: (actif) => etats.push(actif ? 'pause' : 'reprise') },
    partieEnCours: () => false, recharger: () => {}, ouvrirDialogue: () => {}, annoncer: () => {}, ajouterLigneProfil: () => {}, rafraichirProfil: () => {}, cible: null, fenetre: null,
  });
  await attendre();
  assert.deepEqual(etats, ['pause', 'verrou']);
  await verrou.tenter(); // verifyUnlock réel : indisponible hors navigateur → le verrou reste
  assert.deepEqual(etats, ['pause', 'verrou']);
});

test('lot 309. déconnexion : avertissement seulement si des réponses attendent l\'envoi', async () => {
  const m = monter({ valeurs: { 'cr:session': JSON.stringify({ token: 'j'.repeat(45), user: { id: 'compte-A', username: 'prenom.a' } }) } });
  await attendre();
  const appuyer = () => m.lignes.find((l) => l.id === 'compte').lire().surAppui();
  appuyer();
  definirReponsesEnAttente(() => true);
  appuyer();
  definirReponsesEnAttente(() => false);
  const { texteDeconnexion, texteReponsesEnAttente } = TEXTES_DU_COMPTE;
  assert.deepEqual(m.dialogues.map((d) => d.texte), [texteDeconnexion, `${texteDeconnexion} ${texteReponsesEnAttente}`]);
});
