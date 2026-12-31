// Tests 11 à 28 et 32 du lot 309 : le synchroniseur sur un dépôt en mémoire et un faux serveur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evenement, monde } from './aide.js';
import { creerDepotMemoire } from './depot-memoire.js';

const attente = async (m) => (await m.s.etatDeLaFile()).enAttente;
const numeros = async (m, compte = 'compte-A') => (await m.depot.lireFile(compte)).map((e) => e.numero);

test('11. mode test : rien en file, rien en mémoire, aucun appel', async () => {
  const m = await monde();
  for (let i = 0; i < 5; i += 1) assert.deepEqual(await m.s.mettreEnFile(evenement({ modeTest: true })), { misEnFile: false, raison: 'mode_test' });
  assert.deepEqual(await m.s.etatDeLaFile(), { enAttente: 0, stockageEnPanne: false });
  assert.deepEqual(await m.s.synchroniser(), { etat: 'vide' });
  assert.equal(m.serveur.appels.length, 0);
  assert.equal((await m.s.mettreEnFile(evenement({ mode: 'duel' }))).raison, 'mode_hors_file');
  m.compte = null;
  assert.equal((await m.s.mettreEnFile(evenement())).raison, 'sans_compte');
});

test('12. numérotation, deux synchroniseurs sur le même dépôt', async () => {
  const m = await monde();
  await m.jouer(3);
  const file = await m.depot.lireFile('compte-A');
  assert.deepEqual(file.map((e) => e.numero), [1, 2, 3]);
  assert.deepEqual(file.map((e) => e.id), [1, 2, 3].map((n) => `${m.demarrage.installation}-00000${n}`));
  assert.ok(!('modeTest' in file[0]));
  const autre = await monde({ depot: m.depot });
  await Promise.all([m.jouer(5), autre.jouer(5)]);
  assert.deepEqual(await numeros(m), Array.from({ length: 13 }, (_, i) => i + 1));
});

test('13. envoi nominal : 250 réponses en trois paquets', async () => {
  const m = await monde();
  await m.jouer(250);
  assert.deepEqual(await m.s.synchroniser(), { etat: 'ok' });
  assert.deepEqual(m.serveur.appels.map((a) => a.corps.elements.length), [100, 100, 50]);
  assert.deepEqual([m.serveur.appels[0].action, m.serveur.appels[0].options], ['synchroniser', { delaiMaxMs: 45000 }]);
  assert.equal(await attente(m), 0);
  assert.ok(m.emis.includes('sync-terminee'));
});

test('14. renvoi après coupure : rien de perdu ni de doublé', async () => {
  const m = await monde();
  await m.jouer(4);
  m.serveur.apres = (n) => { if (n === 1) throw new Error('reseau'); };
  assert.deepEqual(await m.s.synchroniser(), { etat: 'echec' });
  assert.equal(await attente(m), 4);
  assert.deepEqual(m.plans.map((p) => p.secondes), [30]);
  assert.deepEqual(await m.plans[0].fn(), { etat: 'ok' });
  assert.equal(await attente(m), 0);
  assert.equal(new Set(m.serveur.nouveaux.map((e) => e.id)).size, 4);
  assert.equal(m.serveur.nouveaux.length, 4);
});

test("15. coupure avant l'arrivée au serveur", async () => {
  const m = await monde();
  await m.jouer(2);
  m.serveur.avant = (n) => { if (n === 1) throw new Error('reseau'); };
  await m.s.synchroniser();
  assert.deepEqual([await attente(m), m.serveur.nouveaux.length], [2, 0]);
  await m.s.synchroniser();
  assert.deepEqual([await attente(m), m.serveur.nouveaux.length], [0, 2]);
});

test('16. hors ligne', async () => {
  const m = await monde();
  await m.jouer(1);
  m.enLigne = false;
  assert.deepEqual(await m.s.synchroniser(), { etat: 'hors_ligne' });
  assert.equal(m.serveur.appels.length, 0);
});

test('17. session invalide', async () => {
  const m = await monde();
  await m.jouer(2);
  m.serveur.avant = () => ({ ok: false, erreur: 'session_invalide' });
  assert.deepEqual(await m.s.synchroniser(), { etat: 'sans_session' });
  assert.deepEqual([await attente(m), m.sessionsInvalides, m.plans.length], [2, 1, 0]);
});

test('18. occupe quatre fois : délais croissants', async () => {
  const m = await monde();
  await m.jouer(1);
  m.serveur.avant = () => ({ ok: false, erreur: 'occupe' });
  await m.s.synchroniser();
  for (let i = 0; i < 3; i += 1) await m.plans[i].fn();
  assert.deepEqual(m.plans.map((p) => p.secondes), [30, 60, 120, 300]);
  assert.equal(await attente(m), 1);
});

test('19. ordre_invalide bloque jusqu’au prochain démarrage', async () => {
  const m = await monde();
  await m.jouer(1);
  m.serveur.avant = (n) => (n === 1 ? { ok: false, erreur: 'ordre_invalide' } : null);
  assert.deepEqual(await m.s.synchroniser(), { etat: 'bloque' });
  assert.equal((await m.depot.lireMeta('blocage')).erreur, 'ordre_invalide');
  assert.deepEqual(await m.s.synchroniser(), { etat: 'bloque' });
  assert.deepEqual([m.serveur.appels.length, m.plans.length], [1, 0]);
  await m.s.demarrer();
  assert.deepEqual(await m.s.synchroniser(), { etat: 'ok' });
  assert.equal(await attente(m), 0);
});

test('20. deux comptes : seules les réponses de la session partent', async () => {
  const m = await monde();
  await m.jouer(2);
  m.compte = 'compte-B';
  await m.jouer(3);
  m.session = 'compte-B';
  await m.s.synchroniser();
  assert.deepEqual([await numeros(m, 'compte-A'), await numeros(m, 'compte-B')], [[1, 2], []]);
  assert.deepEqual(m.serveur.nouveaux.map((e) => Number(e.id.slice(-6))), [3, 4, 5]);
  assert.equal(await attente(m), 0);
});

test('20 bis. la session change pendant la lecture de la file : rien ne part sous le nouveau compte', async () => {
  const m = await monde();
  await m.jouer(2);
  const lire = m.depot.lireTeteDeFile;
  m.depot.lireTeteDeFile = async (...a) => { const lus = await lire(...a); m.session = 'compte-B'; return lus; };
  assert.deepEqual(await m.s.synchroniser(), { etat: 'sans_session' });
  assert.deepEqual([m.serveur.appels.length, await attente(m)], [0, 2]);
});

test('21. refus : retiré et compté', async () => {
  const m = await monde();
  await m.jouer(2);
  m.serveur.motifDe = (e) => (e.id.endsWith('2') ? 'question_inconnue' : null);
  await m.s.synchroniser();
  assert.equal(await attente(m), 0);
  assert.deepEqual(await m.depot.lireMeta('refus'), { total: 1, derniers: [{ id: `${m.demarrage.installation}-000002`, motif: 'question_inconnue' }] });
});

test('22. un seul envoi à la fois', async () => {
  const m = await monde();
  await m.jouer(1);
  await Promise.all([m.s.synchroniser(), m.s.synchroniser()]);
  assert.equal(m.serveur.appels.length, 1);
});

test('22 bis. plus de 20 paquets : la suite une seconde plus tard ; rien de confirmé : renvoi espacé, pas de boucle', async () => {
  const m = await monde();
  await m.jouer(2001);
  assert.deepEqual(await m.s.synchroniser(), { etat: 'ok' });
  assert.deepEqual([m.serveur.appels.length, await attente(m), m.plans.map((p) => p.secondes)], [20, 1, [1]]);
  const muet = await monde();
  await muet.jouer(1);
  muet.serveur.avant = () => ({ ok: true, resultats: [], elo: null, versionContenu: 37 });
  assert.deepEqual(await muet.s.synchroniser(), { etat: 'echec' });
  assert.deepEqual([muet.serveur.appels.length, muet.plans[0].secondes, await attente(muet)], [1, 30, 1]);
});

test('23. réponses ajoutées pendant un envoi', async () => {
  const m = await monde();
  await m.jouer(2);
  let pendant = null;
  m.serveur.apres = async (n) => {
    if (n !== 1) return;
    await m.jouer(2);
    pendant = await numeros(m);
  };
  await m.s.synchroniser();
  assert.deepEqual(pendant, [1, 2, 3, 4]);
  assert.deepEqual(m.serveur.appels.map((a) => a.corps.elements.length), [2, 2]);
  assert.equal(await attente(m), 0);
});

test('24. ELO : base, estimation, correction, elo nul', async () => {
  const m = await monde();
  assert.equal(await m.s.lireElo(), null);
  m.serveur.elo = { valeur: 1000, provisoire: true };
  await m.s.synchroniser({ memeSiVide: true });
  assert.deepEqual(await m.s.lireElo(), { valeur: 1000, provisoire: true, reponsesComptees: null, estime: false });
  m.s.definirEstimateur((base, reponses) => base + reponses.length);
  await m.jouer(3);
  assert.deepEqual(await m.s.lireElo(), { valeur: 1003, provisoire: true, reponsesComptees: null, estime: true });
  m.serveur.elo = { valeur: 1010, provisoire: false };
  await m.s.synchroniser();
  assert.deepEqual(await m.s.lireElo(), { valeur: 1010, provisoire: false, reponsesComptees: null, estime: false });
  m.serveur.elo = null;
  await m.s.synchroniser({ memeSiVide: true });
  assert.equal((await m.s.lireElo()).valeur, 1010);
});

test('25. version du contenu', async () => {
  const m = await monde();
  await m.s.synchroniser({ memeSiVide: true });
  assert.equal(m.rechargements, 0);
  m.serveur.versionContenu = 38;
  await m.s.synchroniser({ memeSiVide: true });
  assert.equal(m.rechargements, 1);
});

test('26. stockage en panne : gardé en mémoire, puis en file dans l’ordre joué', async () => {
  const m = await monde();
  const ajouter = m.depot.ajouterALaFile;
  let essais = 0;
  m.depot.ajouterALaFile = async (champs) => { essais += 1; if (essais <= 2) throw new Error('panne'); return ajouter(champs); };
  assert.deepEqual(await m.s.mettreEnFile(evenement({ reponseDonnee: 'Réponse A' })), { misEnFile: false, raison: 'stockage_indisponible' });
  assert.deepEqual(await m.s.etatDeLaFile(), { enAttente: 1, stockageEnPanne: true });
  assert.deepEqual(await m.s.mettreEnFile(evenement({ reponseDonnee: 'Réponse B' })), { misEnFile: true });
  assert.deepEqual(await m.s.etatDeLaFile(), { enAttente: 2, stockageEnPanne: false });
  assert.deepEqual((await m.depot.lireFile('compte-A')).map((e) => e.reponseDonnee), ['Réponse A', 'Réponse B']);
});

test('27. données effacées, second démarrage, installation perdue avec une file', async () => {
  const m = await monde();
  assert.equal(m.demarrage.nouvelle, true);
  await m.jouer(2);
  assert.deepEqual(await m.s.demarrer(), { installation: m.demarrage.installation, nouvelle: false });
  await m.depot.ecrireMeta('installation', null);
  const suite = await m.s.demarrer();
  assert.ok(suite.nouvelle && suite.installation !== m.demarrage.installation);
  await m.jouer(1);
  assert.deepEqual(await numeros(m), [1, 2, 3]);
  await m.s.synchroniser();
  assert.deepEqual(m.serveur.appels.map((a) => [a.corps.installation, a.corps.elements.length]), [[m.demarrage.installation, 2], [suite.installation, 1]]);
  const neuf = await monde({ depot: await creerDepotMemoire() });
  await neuf.jouer(1);
  assert.deepEqual(await numeros(neuf), [1]);
});

test('28. memeSiVide', async () => {
  const m = await monde();
  assert.deepEqual(await m.s.synchroniser(), { etat: 'vide' });
  assert.equal(m.serveur.appels.length, 0);
  assert.deepEqual(await m.s.synchroniser({ memeSiVide: true }), { etat: 'ok' });
  assert.deepEqual(m.serveur.appels.map((a) => a.corps), [{ installation: m.demarrage.installation, elements: [], etatComplet: true }]);
});

test('32. nombre de réponses proposées : recopié sans contrôle', async () => {
  const m = await monde();
  await m.jouer(1, { reponsesProposees: 3 });
  await m.jouer(1, { reponsesProposees: 4, reTest: true });
  const { reponsesProposees, ...sans } = evenement();
  await m.s.mettreEnFile(sans);
  const file = await m.depot.lireFile('compte-A');
  assert.deepEqual(file.map((e) => e.reponsesProposees), [3, 4, undefined]);
  assert.ok(!('reponsesProposees' in file[2]));
  m.serveur.motifDe = (e) => ('reponsesProposees' in e ? null : 'champ_invalide');
  await m.s.synchroniser();
  const envoyes = m.serveur.appels[0].corps.elements;
  assert.deepEqual(envoyes.map((e) => e.reponsesProposees), [3, 4, undefined]);
  assert.ok(!('reponsesProposees' in envoyes[2]));
  assert.equal(await attente(m), 0);
  assert.equal((await m.depot.lireMeta('refus')).total, 1);
});

// --- Lot 310 : état complet de l'interne ---

const complets = (m) => m.serveur.appels.map((a) => a.corps.etatComplet);

test('37. etatComplet au premier message seulement ; détail de sync-terminee', async () => {
  const m = await monde();
  const details = [];
  m.s.evenements.addEventListener('sync-terminee', (e) => details.push(e.detail));
  await m.jouer(150);
  await m.s.synchroniser({ memeSiVide: true });
  await m.jouer(1);
  await m.s.synchroniser();
  assert.deepEqual(complets(m), [true, undefined, undefined]);
  assert.ok(!('etatComplet' in m.serveur.appels[1].corps));
  assert.deepEqual(details[0], { compte: 'compte-A', progression: null, rencontres: null });
  const appeler = m.serveur.appeler;
  m.serveur.appeler = async (...a) => ({ ...(await appeler(...a)), progression: [{ niveau: 'NIV-0001' }], rencontres: ['1:1'] });
  await m.s.synchroniser({ memeSiVide: true });
  assert.deepEqual(details.at(-1), { compte: 'compte-A', progression: [{ niveau: 'NIV-0001' }], rencontres: ['1:1'] });
});

test('37 bis. premier envoi en échec : l’état complet reste dû, même file vide, jusqu’à une réponse ok', async () => {
  const m = await monde();
  m.serveur.avant = (n) => { if (n === 1) throw new Error('reseau'); return n === 2 ? { ok: false, erreur: 'occupe' } : null; };
  assert.deepEqual(await m.s.synchroniser({ memeSiVide: true }), { etat: 'echec' });
  assert.deepEqual(await m.plans[0].fn(), { etat: 'echec' });
  assert.deepEqual(await m.plans[1].fn(), { etat: 'ok' });
  assert.deepEqual(complets(m), [true, true, true]);
  assert.deepEqual(await m.s.synchroniser(), { etat: 'vide' });
  m.enLigne = false;
  assert.deepEqual(await m.s.synchroniser({ memeSiVide: true }), { etat: 'hors_ligne' });
  m.enLigne = true;
  assert.deepEqual(await m.s.synchroniser(), { etat: 'ok' });
  assert.deepEqual(complets(m), [true, true, true, true]);
});

test('37 ter. demandé pendant un envoi en cours : porté par le message suivant', async () => {
  const m = await monde();
  await m.jouer(1);
  m.serveur.apres = (n) => { if (n === 1) m.s.synchroniser({ memeSiVide: true }); };
  await m.s.synchroniser();
  assert.deepEqual(m.serveur.appels.map((a) => [a.corps.elements.length, a.corps.etatComplet]), [[1, undefined], [0, true]]);
  assert.deepEqual(await m.s.synchroniser(), { etat: 'vide' });
});

// --- Lot 311 : signalements dans la même file ---

const SIGNALEMENT = { question: 'Q-000001', message: 'Message A', reponseProposee: '' };

test('311-18. mettreSignalementEnFile : enregistrement, numérotation commune, sans compte, stockage en panne', async () => {
  const m = await monde();
  await m.jouer(1);
  assert.deepEqual(await m.s.mettreSignalementEnFile(SIGNALEMENT), { misEnFile: true });
  await m.jouer(1);
  const file = await m.depot.lireFile('compte-A');
  assert.deepEqual(file.map((e) => [e.numero, e.type]), [[1, 'reponse'], [2, 'signalement'], [3, 'reponse']]);
  assert.deepEqual(file[1], { ...SIGNALEMENT, compte: 'compte-A', type: 'signalement', numero: 2, id: `${m.demarrage.installation}-000002` });
  assert.equal(m.emis.filter((nom) => nom === 'file-changee').length, 3);
  m.compte = null;
  assert.deepEqual(await m.s.mettreSignalementEnFile(SIGNALEMENT), { misEnFile: false, raison: 'sans_compte' });
  assert.equal((await m.depot.lireFile('compte-A')).length, 3);

  const panne = await monde();
  const ajouter = panne.depot.ajouterALaFile;
  let essais = 0;
  panne.depot.ajouterALaFile = async (champs) => { essais += 1; if (essais <= 4) throw new Error('panne'); return ajouter(champs); };
  await panne.jouer(1);
  assert.deepEqual(await panne.s.mettreSignalementEnFile(SIGNALEMENT), { misEnFile: false, raison: 'stockage_indisponible' });
  assert.equal(await attente(panne), 1); // en mémoire non plus, un signalement ne se compte pas
  await panne.jouer(1);
  assert.deepEqual((await panne.depot.lireFile('compte-A')).map((e) => e.type), ['reponse', 'signalement', 'reponse']);
});

test('311-19. seules les réponses comptent : file et ELO estimé', async () => {
  const m = await monde();
  m.serveur.elo = { valeur: 1000, provisoire: false };
  await m.s.synchroniser({ memeSiVide: true });
  m.s.definirEstimateur((base, reponses) => base + reponses.length);
  await m.s.mettreSignalementEnFile(SIGNALEMENT);
  assert.deepEqual([await attente(m), await m.s.lireElo()], [0, { valeur: 1000, provisoire: false, reponsesComptees: null, estime: false }]);
  await m.jouer(2);
  assert.deepEqual([await attente(m), await m.s.lireElo()], [2, { valeur: 1002, provisoire: false, reponsesComptees: null, estime: true }]);
  await m.s.synchroniser();
  assert.deepEqual(m.serveur.nouveaux.map((e) => e.type), ['signalement', 'reponse', 'reponse']);
});

test('311-19 bis. plus de 20 paquets et un signalement en dernier : la suite est quand même planifiée', async () => {
  const m = await monde();
  await m.jouer(2000);
  await m.s.mettreSignalementEnFile(SIGNALEMENT);
  await m.s.synchroniser();
  assert.deepEqual(m.plans.map((p) => p.secondes), [1]);
  await m.plans[0].fn();
  assert.equal((await m.depot.lireFile('compte-A')).length, 0);
});
