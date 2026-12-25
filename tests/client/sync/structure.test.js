// Critères 2, 3 et 5 du lot 309 : modules sans accès direct au navigateur, migration, démarrage ; et le branchement des déclencheurs.
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { MIGRATIONS } from '../../../client/stockage/migrations.js';
import { validerMigrations } from '../../../client/stockage/regles.js';
import { creerEmetteur } from '../../../client/jeu/moteur/evenements.js';
import { fichiersDe, lire, retirerCommentairesJs } from '../design/aides-css.js';
import { evenement, fauxServeur } from './aide.js';
import { creerDepotMemoire } from './depot-memoire.js';

// Le module d'accueil, importé par le contenu, cherche la page : un document de pacotille suffit.
globalThis.document = globalThis.document ?? { getElementById: () => null, addEventListener() {}, createElement: () => ({}) };
const { demarrerSynchronisation, oublierLaSynchronisationPourLesTests } = await import('../../../client/sync/declencheurs.js');

afterEach(oublierLaSynchronisationPourLesTests);

test('S1. structure : modules purs, aucun autre stockage, démarrage en dernier', () => {
  for (const f of ['logique', 'synchroniseur']) {
    assert.ok(!/\bindexedDB\b|\bfetch\b|\bnavigator\b|\bDate\b|\bsetTimeout\b|\bdocument\b|\bwindow\b/.test(retirerCommentairesJs(lire(`client/sync/${f}.js`))), f);
  }
  for (const f of fichiersDe('client/sync')) assert.ok(!/localStorage|sessionStorage/.test(lire(f)), f);
  assert.match(lire('client/demarrage.js'), /DEMARRAGES_BRANCHES = \[[^\]]*, demarrerSynchronisation(, demarrerEtatDeLInterne(, demarrerSignalement)?)?\];/);
});

test('S2. migration 7 : magasins file et synchronisation', () => {
  assert.deepEqual(validerMigrations(MIGRATIONS), []);
  assert.equal(MIGRATIONS[6].lot, '309');
  assert.deepEqual(MIGRATIONS[6].etapes, [
    { etape: 'creerMagasin', magasin: 'file', cle: 'numero' },
    { etape: 'creerIndex', magasin: 'file', index: 'compte-numero', cle: ['compte', 'numero'], unique: false },
    { etape: 'creerMagasin', magasin: 'synchronisation', cle: 'cle' },
  ]);
});

async function appli(surcharge = {}) {
  const page = new EventTarget();
  page.visibilityState = 'visible';
  const a = {
    page, fenetre: new EventTarget(), emetteur: creerEmetteur(), jeu: new EventTarget(), serveur: fauxServeur(), depot: await creerDepotMemoire(), lignes: [], persistances: 0,
    compte: 'compte-A', navigateur: null,
  };
  a.navigateur = { onLine: true, storage: { persisted: async () => false, persist: async () => { a.persistances += 1; return true; } } };
  a.s = demarrerSynchronisation({
    session: {
      compteCourant: () => a.compte,
      sessionCourante: () => (a.compte ? { jeton: 'jeton', compte: { id: a.compte } } : null),
      evenements: new EventTarget(),
    },
    emetteur: a.emetteur, evenementsDuJeu: a.jeu, appelerServeur: (...x) => a.serveur.appeler(...x), depot: a.depot, origineDuContenu: () => 'serveur',
    versionContenuLocale: () => 37, demanderRechargementDuContenu: () => null, ajouterLigneProfil: (l) => a.lignes.push(l), definirReponsesEnAttente: (fn) => { a.attendent = fn; }, rafraichirProfil: () => {},
    navigateur: a.navigateur, page, fenetre: a.fenetre, ...surcharge,
  });
  a.laisserFaire = async () => { for (let i = 0; i < 20; i += 1) await new Promise((r) => setImmediate(r)); };
  await a.laisserFaire();
  return a;
}

test('S3. jeu fictif : rien n’est branché', async () => {
  const a = await appli({ origineDuContenu: () => 'fictif' });
  assert.equal(a.s, null);
  a.emetteur.emettreReponse(evenement());
  await a.laisserFaire();
  assert.deepEqual([a.lignes.length, a.serveur.appels.length, (await a.depot.lireFile('compte-A')).length], [0, 0, 0]);
});

test('S4. ouverture, hors ligne puis retour du réseau, ligne de Profil', async () => {
  const a = await appli();
  assert.deepEqual(a.serveur.appels.map((x) => x.corps.elements.length), [0]);
  assert.equal(a.lignes[0].ordre, 20);
  assert.equal(a.lignes[0].lire(), null);
  assert.equal(a.attendent(), false);
  a.navigateur.onLine = false;
  a.emetteur.emettreReponse(evenement());
  a.emetteur.emettreReponse(evenement());
  a.emetteur.emettreFinDePartie({ modeTest: false });
  await a.laisserFaire();
  assert.deepEqual(a.lignes[0].lire(), { icone: 'envoi', texte: "2 réponses en attente d'envoi" });
  assert.equal(a.attendent(), true);
  a.navigateur.onLine = true;
  a.fenetre.dispatchEvent(new Event('online'));
  await a.laisserFaire();
  assert.equal(a.lignes[0].lire(), null);
  assert.equal(a.serveur.nouveaux.length, 2);
});

test('S5. fin de partie : envoi et stockage persistant demandé une fois ; rien en mode test', async () => {
  const a = await appli();
  a.emetteur.emettreReponse(evenement({ modeTest: true }));
  a.emetteur.emettreFinDePartie({ modeTest: true });
  await a.laisserFaire();
  assert.deepEqual([a.serveur.appels.length, a.persistances], [1, 0]);
  for (let i = 0; i < 2; i += 1) {
    a.emetteur.emettreReponse(evenement());
    a.emetteur.emettreFinDePartie({ modeTest: false });
    await a.laisserFaire();
  }
  assert.deepEqual([a.serveur.nouveaux.length, a.persistances, await a.depot.lireMeta('persistant')], [2, 1, true]);
});

test('S6. session perdue en pleine partie : la réponse garde le compte de la page et ne part pas', async () => {
  const a = await appli();
  a.compte = null;
  a.emetteur.emettreReponse(evenement());
  a.emetteur.emettreFinDePartie({ modeTest: false });
  await a.laisserFaire();
  assert.deepEqual([(await a.depot.lireFile('compte-A')).length, a.serveur.appels.length], [1, 1]);
});

test('S7. arrière-plan : aucune minuterie, envoi au retour', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const a = await appli();
  a.serveur.avant = () => ({ ok: false, erreur: 'occupe' });
  a.emetteur.emettreReponse(evenement());
  a.emetteur.emettreFinDePartie({ modeTest: false });
  await a.laisserFaire();
  assert.equal(a.serveur.appels.length, 2);
  a.page.visibilityState = 'hidden';
  a.page.dispatchEvent(new Event('visibilitychange'));
  t.mock.timers.tick(600000);
  await a.laisserFaire();
  assert.equal(a.serveur.appels.length, 2);
  a.serveur.avant = null;
  a.page.visibilityState = 'visible';
  a.page.dispatchEvent(new Event('visibilitychange'));
  await a.laisserFaire();
  assert.deepEqual([a.serveur.appels.length, a.serveur.nouveaux.length], [3, 1]);
});

test('S8. stockage en panne : le message remplace le nombre, puis le nombre revient', async () => {
  const a = await appli();
  a.navigateur.onLine = false;
  const ajouter = a.depot.ajouterALaFile;
  a.depot.ajouterALaFile = async () => { throw new Error('panne'); };
  a.emetteur.emettreReponse(evenement());
  await a.laisserFaire();
  assert.equal(a.lignes[0].lire().texte, 'Stockage indisponible : tes réponses ne sont pas enregistrées sur ce téléphone.');
  assert.equal(a.attendent(), false);
  a.depot.ajouterALaFile = ajouter;
  a.emetteur.emettreReponse(evenement());
  await a.laisserFaire();
  assert.equal(a.lignes[0].lire().texte, "2 réponses en attente d'envoi");
});

test('S9. re-test : envoi à la fermeture de son écran ; rien pour une partie sans re-test ni en mode test', async () => {
  const a = await appli();
  const fermer = async () => { a.jeu.dispatchEvent(new Event('partie-fermee')); await a.laisserFaire(); };
  a.emetteur.emettreReponse(evenement());
  await fermer();
  a.emetteur.emettreReponse(evenement({ reTest: true, modeTest: true }));
  await fermer();
  assert.equal(a.serveur.nouveaux.length, 0);
  a.emetteur.emettreFinDePartie({ modeTest: false });
  await a.laisserFaire();
  a.emetteur.emettreReponse(evenement({ reTest: true }));
  await a.laisserFaire();
  assert.equal(a.serveur.nouveaux.length, 1);
  await fermer();
  assert.deepEqual(a.serveur.nouveaux.map((e) => e.reTest), [false, true]);
  const appels = a.serveur.appels.length;
  await fermer();
  assert.equal(a.serveur.appels.length, appels);
});
