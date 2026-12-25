// Tests 29 à 31 du lot 309 : le synchroniseur du téléphone contre `traiterSynchronisation` du serveur, journal et Suivi en mémoire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evenement, monde } from '../client/sync/aide.js';
import { chargerServeur } from '../serveur/charger-serveur.js';

const { EN_TETE_REPONSES, traiterSynchronisation } = chargerServeur();
const COLONNE = Object.fromEntries(EN_TETE_REPONSES.map((nom, rang) => [nom, rang]));

function serveurReel() {
  const etat = { journal: [], suivi: {}, appels: 0, coupures: new Set() };
  const dependances = {
    verifierSession: () => 'compte-A',
    maintenant: () => '2027-01-12T14:03:22.000Z',
    lireVersionContenu: () => 37,
    lireQuestionsConnues: () => new Set(['Q-000001', 'Q-000002', 'Q-000003', 'Q-000004', 'Q-000005']),
    sousVerrou: (fn) => fn(),
    lireSuivi: (compte) => etat.suivi[compte] ?? [],
    ecrireSuivi: (compte, _, morceaux) => { etat.suivi[compte] = morceaux; },
    ajouterAuJournal: (_, lignes) => etat.journal.push(...lignes),
    lireEloOfficiel: () => null,
    lireEtatDeLInterne: () => ({ progression: [], rencontres: [] }),
    listerTraitementsDerives: () => [],
    journaliserErreur: (contexte, erreur) => { throw erreur; },
  };
  etat.appeler = async (action, corps) => {
    etat.appels += 1;
    // Aller et retour en JSON, comme sur le réseau.
    const reponse = traiterSynchronisation(JSON.parse(JSON.stringify({ ...corps, action, session: 'jeton' })), dependances);
    if (etat.coupures.has(etat.appels)) throw new Error('reseau');
    return JSON.parse(JSON.stringify(reponse));
  };
  return etat;
}

const branche = (serveur) => monde({ appelerServeur: serveur.appeler });
const enAttente = async (m) => (await m.s.etatDeLaFile()).enAttente;

test('29. 120 réponses, coupure après l’écriture du premier paquet', async () => {
  const serveur = serveurReel();
  serveur.coupures.add(1);
  const m = await branche(serveur);
  for (let i = 0; i < 120; i += 1) await m.s.mettreEnFile(evenement({ question: `Q-00000${(i % 5) + 1}`, reponsesProposees: 2 + (i % 4) }));
  assert.deepEqual(await m.s.synchroniser(), { etat: 'echec' });
  assert.deepEqual(await m.plans[0].fn(), { etat: 'ok' });
  assert.equal(serveur.journal.length, 120);
  assert.equal(new Set(serveur.journal.map((l) => l[COLONNE.ID])).size, 120);
  assert.equal(await enAttente(m), 0);
  serveur.journal.forEach((ligne, i) => {
    assert.equal(ligne.length, 16);
    assert.equal(ligne[COLONNE['Réponses proposées']], 2 + (i % 4));
  });
});

test('30. réponses du mode test au milieu : absentes du journal', async () => {
  const serveur = serveurReel();
  const m = await branche(serveur);
  await m.jouer(3);
  await m.jouer(2, { modeTest: true });
  await m.jouer(2);
  await m.s.synchroniser();
  assert.equal(serveur.journal.length, 5);
  assert.ok(serveur.journal.every((l) => l[COLONNE.Mode] !== 'test'));
});

test('31. deux téléphones du même compte, envois alternés', async () => {
  const serveur = serveurReel();
  const un = await branche(serveur);
  const deux = await monde({ appelerServeur: serveur.appeler, octetsAleatoires: (n) => new Uint8Array(n).fill(9) });
  assert.notEqual(un.demarrage.installation, deux.demarrage.installation);
  for (let tour = 0; tour < 3; tour += 1) {
    await un.jouer(4);
    await deux.jouer(3);
    serveur.coupures.add(serveur.appels + 1);
    await un.s.synchroniser();
    await deux.s.synchroniser();
    await un.s.synchroniser();
  }
  assert.equal(serveur.journal.length, 21);
  assert.equal(new Set(serveur.journal.map((l) => l[COLONNE.ID])).size, 21);
  assert.deepEqual([await enAttente(un), await enAttente(deux)], [0, 0]);
});
