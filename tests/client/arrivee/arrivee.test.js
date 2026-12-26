// Tests 24 à 30 du lot 312 : module d'arrivée, branchement sur le démarrage du compte (verrou compris) et structure. Doublures et données fictives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerArrivee, demarrerArrivee } from '../../../client/arrivee/arrivee.js';
import { demarrerCompte, creerSecondTemps } from '../../../client/compte/demarrage.js';
import { creerSession } from '../../../client/compte/session.js';
import { lireSessionPartagee } from '../../../client/compte/regles.js';
import { disableUnlock, touchUnlock } from '../../../client/compte/unlock.js';
import { fichiersDe, lire, retirerCommentairesJs } from '../design/aides-css.js';
import { VERSION_CLIENT } from '../../../client/version.js';
import { createRequire } from 'node:module';
import { MOT_DE_PASSE, reponseDeConnexion, stockageEnMemoire } from '../compte/aide.js';

const { FICHIERS_DE_LA_COQUILLE } = createRequire(import.meta.url)('../../../client/coquille/sw/regles-sw.js');
const attendre = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 1)); };
const jamais = () => new Promise(() => {});

const VIDE = { consentementLe: null, versionNotice: null, classement: '', pseudo: '' };
const ACCORD = { consentementLe: '2027-01-01T00:00:00.000Z', versionNotice: 1, classement: '', pseudo: '' };
const FAIT = { ...ACCORD, classement: 'oui', pseudo: 'Pseudo A' };
const COPIE = { cle: 'arrivee', compte: 'compte-A', ...FAIT };
const profil = (arrivee) => ({ ok: true, idCompte: 'compte-A', droits: {}, arrivee });
const rejet = () => Promise.reject(Object.assign(new Error('reseau'), { code: 'reseau' }));

// Écrans en doublure : chaque affichage est noté avec ses actions.
function ecransFictifs() {
  const vus = [];
  const noter = (nom) => (o) => { vus.push({ nom, ...o }); };
  return {
    vus,
    noms: () => vus.map((v) => v.nom),
    dernier: () => vus.at(-1),
    afficherChargement: noter('chargement'),
    afficherNotice: noter('notice'),
    afficherRefus: noter('refus'),
    afficherClassement: noter('classement'),
    afficherErreur: noter('erreur'),
    retirer: noter('retrait'),
  };
}

function monter({ serveur, copie, ...autres } = {}) {
  const ecrans = ecransFictifs();
  const prefs = new Map(copie ? [['arrivee', copie]] : []);
  const appels = [];
  const compteurs = { rafraichi: 0, recharge: 0, deconnecte: 0 };
  const evenements = new EventTarget();
  const arrivee = creerArrivee({
    appelerServeur: (action, corps) => { appels.push({ action, ...corps }); return Promise.resolve().then(() => serveur(action, corps)); },
    compteCourant: () => 'compte-A',
    lirePreference: async (cle) => prefs.get(cle),
    ecrirePreference: async (ligne) => prefs.set(ligne.cle, ligne),
    evenements,
    recharger: () => { compteurs.recharge += 1; },
    deconnecter: () => { compteurs.deconnecte += 1; },
    rafraichirProfil: () => { compteurs.rafraichi += 1; },
    ecrans,
    ...autres,
  });
  const etat = { prete: false };
  const prete = () => arrivee.arriveePrete().then(() => { etat.prete = true; });
  return { arrivee, ecrans, prefs, appels, compteurs, evenements, etat, prete };
}

test('24. copie valable : prête sans attendre le serveur, relu en arrière-plan', async () => {
  const m = monter({ copie: COPIE, serveur: jamais });
  await m.arrivee.arriveePrete();
  assert.deepEqual(m.appels, [{ action: 'profil' }]);
  assert.deepEqual(m.ecrans.noms(), []);
});

test('25. sans copie : profil complet → prête et copie écrite', async () => {
  const m = monter({ serveur: () => profil(FAIT) });
  await m.arrivee.arriveePrete();
  assert.deepEqual(m.ecrans.noms(), ['chargement', 'retrait']);
  assert.deepEqual(m.prefs.get('arrivee'), COPIE);
});

test('25 bis. sans accord : notice, classement, puis copie après les deux réponses', async () => {
  const reponses = { profil: profil(VIDE), consentir: { ok: true, arrivee: ACCORD }, reglerClassement: { ok: true, arrivee: FAIT } };
  const m = monter({ serveur: (a) => reponses[a] });
  m.prete();
  await attendre();
  assert.equal(m.ecrans.dernier().nom, 'notice');
  assert.equal(m.ecrans.dernier().changee, false);
  assert.deepEqual(await m.ecrans.dernier().surAccepter(), { ok: true });
  await attendre();
  assert.equal(m.ecrans.dernier().nom, 'classement');
  assert.equal(m.prefs.size, 0);
  assert.equal(m.etat.prete, false);
  await m.ecrans.dernier().surChoix('oui', 'Pseudo A');
  await attendre();
  assert.ok(m.etat.prete);
  assert.deepEqual(m.appels.slice(1), [{ action: 'consentir', version: 1 }, { action: 'reglerClassement', classement: 'oui', pseudo: 'Pseudo A' }]);
  assert.deepEqual(m.prefs.get('arrivee'), COPIE);
});

test('25 ter. accord seul manquant à une version plus ancienne : notice « changée », pas de classement', async () => {
  const m = monter({ serveur: (a) => (a === 'profil' ? profil({ ...FAIT, versionNotice: 0 }) : { ok: true, arrivee: FAIT }) });
  // La version en cours étant 1, l'ancien accord est simulé par une version 0.
  m.prete();
  await attendre();
  assert.equal(m.ecrans.dernier().changee, true);
  await m.ecrans.dernier().surAccepter();
  await attendre();
  assert.ok(m.etat.prete);
  assert.ok(!m.ecrans.noms().includes('classement'));
});

test('25 quater. réseau coupé : « horsLigne », « Réessayer » relance profil ; ok faux : « erreurServeur »', async () => {
  let n = 0;
  const m = monter({ serveur: () => { n += 1; if (n === 1) return rejet(); if (n === 2) return { ok: false, erreur: 'x' }; return profil(FAIT); } });
  m.prete();
  await attendre();
  assert.equal(m.ecrans.dernier().cle, 'horsLigne');
  m.ecrans.dernier().surReessayer();
  await attendre();
  assert.equal(m.ecrans.dernier().cle, 'erreurServeur');
  m.ecrans.dernier().surReessayer();
  await attendre();
  assert.ok(m.etat.prete);
  assert.equal(n, 3);
});

test('26. relecture : accord perdu → copie effacée sans écran ; pseudo changé → copie et Profil mis à jour', async () => {
  const m = monter({ copie: COPIE, serveur: () => profil(VIDE) });
  await m.arrivee.arriveePrete();
  await attendre();
  assert.deepEqual(m.prefs.get('arrivee'), { cle: 'arrivee' });
  assert.deepEqual(m.ecrans.noms(), []);
  const n = monter({ copie: COPIE, serveur: () => profil({ ...FAIT, pseudo: 'Pseudo B' }) });
  await n.arrivee.arriveePrete();
  await attendre();
  assert.equal(n.prefs.get('arrivee').pseudo, 'Pseudo B');
  assert.equal(n.compteurs.rafraichi, 1);
  const p = monter({ copie: COPIE, serveur: () => rejet() });
  await p.arrivee.arriveePrete();
  await attendre();
  assert.deepEqual(p.prefs.get('arrivee'), COPIE);
});

test('27. échecs : ni copie ni fin ; pseudo pris ; déconnexion pendant l\'arrivée → un seul rechargement', async () => {
  let accord = { ok: false, erreur: 'comptes_indisponibles' };
  const m = monter({ serveur: (a) => ({ profil: profil(VIDE), consentir: accord, reglerClassement: { ok: false, erreur: 'pseudo_pris' } })[a] });
  m.prete();
  await attendre();
  assert.deepEqual(await m.ecrans.dernier().surAccepter(), { ok: false, cle: 'erreurServeur' });
  assert.equal(m.prefs.size, 0);
  accord = { ok: true, arrivee: ACCORD };
  await m.ecrans.dernier().surAccepter();
  await attendre();
  assert.deepEqual(await m.ecrans.dernier().surChoix('oui', 'Pseudo A'), { ok: false, cle: 'pseudoPris' });
  assert.equal(m.prefs.size, 0);
  assert.equal(m.etat.prete, false);
  m.evenements.dispatchEvent(new Event('deconnexion'));
  m.evenements.dispatchEvent(new Event('session-change'));
  assert.equal(m.compteurs.recharge, 1);
});

test('27 bis. « Me déconnecter » après un refus : déconnexion puis rechargement', async () => {
  const m = monter({ serveur: () => profil(VIDE) });
  m.prete();
  await attendre();
  m.ecrans.dernier().surRefuser();
  m.ecrans.dernier().surDeconnexion();
  assert.deepEqual([m.compteurs.deconnecte, m.compteurs.recharge], [1, 1]);
});

test('28. classementVisible', async () => {
  for (const [arrivee, attendu] of [[FAIT, true], [{ ...FAIT, classement: 'non' }, false], [{ ...FAIT, pseudo: '' }, false]]) {
    const m = monter({ serveur: () => profil(arrivee) });
    m.prete();
    await attendre();
    assert.equal(m.arrivee.classementVisible(), attendu);
  }
  assert.equal(typeof demarrerArrivee, 'function');
});

// Démarrage du compte réel avec une arrivée en doublure.
function monterLeCompte({ verrouActif = false, sansSession = false, reponse = () => ({ ok: true }) } = {}) {
  const valeurs = sansSession ? {} : { 'cr:session': JSON.stringify({ token: 'j'.repeat(45), user: { id: 'compte-A', username: 'prenom.a' } }) };
  if (verrouActif) Object.assign(valeurs, { 'cr:unlock': JSON.stringify({ uid: 'compte-A', id: 'AQID' }), 'cr:unlockAt': String(Date.now() - 10 * 60 * 1000) });
  const stockage = stockageEnMemoire(valeurs);
  globalThis.localStorage = stockage;
  const session = creerSession({
    appelerCarnetRea: async (r) => (r.a === 'login' ? reponseDeConnexion() : reponse(r)),
    lire: () => lireSessionPartagee(stockage.getItem('cr:session')),
    ecrire: (jeton, utilisateur) => stockage.setItem('cr:session', JSON.stringify({ token: jeton, user: utilisateur })),
    effacer: () => stockage.removeItem('cr:session'), ecouter: () => () => {}, touchUnlock, disableUnlock,
  });
  const journal = [];
  const dialogues = [];
  const prefs = new Map();
  const etat = { recharge: 0, fini: null, recu: null };
  const ecrans = { afficherConnexion(o) { this.connexion = o; journal.push('connexion'); }, afficherProvisoire() {}, afficherVerrou() { journal.push('verrou'); }, afficher() {}, retirer() {} };
  const compte = demarrerCompte({
    secondTemps: creerSecondTemps({ demarrages: [() => journal.push('jeu')], lancer: (f) => f(), effacerLesLignesLocales: () => {}, brancherLesDroits: () => {}, suite: () => {} }),
    arrivee: (recu) => {
      etat.recu = recu;
      return {
        arriveePrete: async () => {
          await recu.attendreLibre();
          journal.push('écran d\'arrivée');
          await new Promise((fini) => { etat.fini = fini; });
        },
        ajouterLignes: () => journal.push('lignes'),
      };
    },
    session, ecrans, accueilTermine: Promise.resolve(), appelerCarnetRea: async () => ({ ok: true }),
    preferences: { lire: async (cle) => prefs.get(cle), ecrire: async (l) => prefs.set(l.cle, l) },
    partieEnCours: () => false, recharger: () => { etat.recharge += 1; }, pauseDuVerrou: { definir: () => {} },
    ouvrirDialogue: (o) => dialogues.push(o), annoncer: () => {}, ajouterLigneProfil: () => {}, rafraichirProfil: () => {}, cible: null, fenetre: null,
  });
  compte.verrou.proposer = async () => { journal.push('proposition'); };
  return { session, ecrans, journal, dialogues, prefs, etat, verrou: compte.verrou };
}

test('29. le second temps et la proposition du verrou attendent l\'arrivée', async () => {
  const m = monterLeCompte({ sansSession: true });
  await attendre();
  await m.ecrans.connexion.surConnexion('prenom.a', MOT_DE_PASSE);
  await attendre();
  assert.deepEqual(m.journal, ['connexion', 'écran d\'arrivée']);
  m.etat.fini();
  await attendre();
  assert.deepEqual(m.journal.slice(2), ['jeu', 'lignes', 'proposition']);
});

test('29 bis. verrou affiché : aucun écran d\'arrivée avant le déverrouillage', async () => {
  const m = monterLeCompte({ verrouActif: true });
  await attendre();
  assert.ok(m.verrou.verrouAffiche());
  assert.deepEqual(m.journal, ['verrou']);
  Object.defineProperty(globalThis, 'navigator', { value: { credentials: { get: async () => ({}) } }, configurable: true });
  globalThis.location = { hostname: 'essai.invalid' };
  await m.verrou.tenter();
  await attendre();
  assert.ok(!m.verrou.verrouAffiche());
  assert.deepEqual(m.journal, ['verrou', 'écran d\'arrivée']);
});

test('27 ter. pendant l\'arrivée, deconnexion et session-change rechargent seulement, une fois ; session perdue : message gardé', async () => {
  const m = monterLeCompte();
  await attendre();
  assert.deepEqual(m.journal, ['écran d\'arrivée']);
  m.session.perdreLaSession();
  m.session.evenements.dispatchEvent(new Event('session-change'));
  await attendre();
  assert.equal(m.etat.recharge, 1);
  assert.ok(!m.journal.includes('connexion'));
  assert.deepEqual(m.prefs.get('session-expiree'), { cle: 'session-expiree', actif: true });
});

test('30. structure', () => {
  const sans = (f) => retirerCommentairesJs(lire(f));
  const fichiers = fichiersDe('client/arrivee');
  assert.ok(!/\b(document|window|navigator|Date|localStorage)\b/.test(sans('client/arrivee/regles.js')));
  for (const f of fichiers) {
    assert.ok(FICHIERS_DE_LA_COQUILLE.includes(f), `absent de la coquille : ${f}`);
    assert.ok(!/\bfetch\(/.test(lire(f)), f);
    for (const appel of sans(f).matchAll(/console\.[a-z]+\(([^)]*)\)/g)) assert.ok(!/pseudo/i.test(appel[1]), appel[0]);
  }
  const logique = sans('serveur/logique/arrivee-regles.js');
  assert.ok(!/SpreadsheetApp|DriveApp|PropertiesService|CacheService|LockService|\bDate\b/.test(logique));
  const noms = [...logique.matchAll(/^(?:const|function) (\w+)/gm)].map((m) => m[1]);
  for (const nom of noms) {
    const fois = fichiersDe('serveur').filter((f) => f.endsWith('.js')).reduce((n, f) => n + [...lire(f).matchAll(new RegExp(`^(?:const|let|function) ${nom}\\b`, 'gm'))].length, 0);
    assert.equal(fois, 1, nom);
  }
  assert.match(lire('client/demarrage.js'), /demarrerCompte\(\{ secondTemps, arrivee: demarrerArrivee \}\)/);
  assert.match(lire('sw.js'), new RegExp(`VERSION_DE_LA_COQUILLE = ${VERSION_CLIENT};`));
});
