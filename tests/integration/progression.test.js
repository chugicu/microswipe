// Test 38 du lot 310 : restauration de bout en bout, du moteur du jeu au serveur et jusqu'à un second téléphone, tout en mémoire. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VERSION_CONTENU } from '../../client/donnees-fictives/lignes-fictives.js';
import { paquetInternesFictif } from '../../client/donnees-fictives/paquets-fictifs.js';
import { appliquerReponse, appliquerReTest } from '../../client/jeu/moteur/conduite.js';
import { preparerNiveau } from '../../client/jeu/moteur/niveau.js';
import { creerPartie, optionsDuNiveau, questionCourante } from '../../client/jeu/moteur/partie.js';
import { INDEX, laisserFaire, telephone } from '../client/etat/aide.js';
import { monde } from '../client/sync/aide.js';
import { onglet, serveurEnMemoire } from '../serveur/aide-progression.js';

const HEURE = '2027-01-12T14:03:20.000Z';

// Le serveur lit les mêmes mondes, niveaux et réglages que le paquet du téléphone.
function serveur() {
  const p = paquetInternesFictif();
  const s = serveurEnMemoire();
  const enOnglet = (lignes) => onglet([...new Set(lignes.flatMap(Object.keys)), 'Archivé le'], lignes);
  s.contenu = { mondes: enOnglet(p.mondes), niveaux: enOnglet(p.niveaux), reglages: enOnglet(Object.entries(p.reglages).map(([cle, Valeur]) => ({ 'Clé': cle, Valeur }))) };
  return s;
}

async function brancher(s, graine, coupures = new Set()) {
  let appels = 0;
  const sync = await monde({
    appelerServeur: async (action, corps) => {
      appels += 1;
      const reponse = s.synchroniser({ ...corps, action });
      if (coupures.has(appels)) throw new Error('reseau');
      return reponse;
    },
    octetsAleatoires: (n) => new Uint8Array(n).fill(graine),
    versionContenuLocale: () => VERSION_CONTENU,
    maintenant: () => HEURE,
  });
  const t = await telephone({ synchroniseur: sync.s, maintenant: () => HEURE });
  t.emetteur.abonnerAuxReponses((e) => { sync.s.mettreEnFile(e); });
  t.sync = sync;
  return t;
}

function jouer(t, idNiveau, idPartie, fausses) {
  const niveau = preparerNiveau(INDEX, idNiveau);
  let etat = creerPartie(niveau, optionsDuNiveau(INDEX, idPartie));
  const saisie = (reponse) => ({ reponse, temps: 1000, reponsesProposees: 2 });
  for (let i = 0; i < niveau.questions.length; i += 1) {
    const question = questionCourante(etat);
    const reponse = fausses.includes(i) ? question.leurres?.[0] ?? 'Réponse fausse' : question.attendu[0];
    etat = appliquerReponse(etat, saisie(reponse), t.emetteur).etat;
  }
  for (const i of fausses) appliquerReTest(etat, etat.questions[i].id, saisie(etat.questions[i].attendu[0]), t.emetteur);
}

test('38. un nouveau téléphone retrouve la progression et le bestiaire', async () => {
  const s = serveur();
  const un = await brancher(s, 3, new Set([2]));
  await un.sync.s.synchroniser({ memeSiVide: true });
  jouer(un, 'NIV-0001', 'paaaaaaaa1', [1]);
  await laisserFaire();
  assert.deepEqual(await un.sync.s.synchroniser(), { etat: 'echec' }); // reçu par le serveur, réponse perdue
  jouer(un, 'NIV-0002', 'paaaaaaaa2', []);
  await laisserFaire();
  assert.deepEqual(await un.sync.s.synchroniser(), { etat: 'ok' });
  await laisserFaire();

  const lignes = await un.lignes();
  assert.deepEqual(lignes.map((l) => [l.niveau, l.etoiles, l.tentatives]), [['NIV-0001', 1, 1], ['NIV-0002', 3, 1]]);
  assert.deepEqual(s.lignes().map((l) => [l.Niveau, l.Tentatives]), [['NIV-0001', '1'], ['NIV-0002', '1']]);
  assert.equal(s.etoiles(), '4');
  assert.equal(s.journal.length, 7);

  const deux = await brancher(s, 8);
  assert.deepEqual(await deux.lignes(), []);
  await deux.sync.s.synchroniser({ memeSiVide: true });
  await laisserFaire();
  assert.deepEqual(await deux.lignes(), lignes);
  const especes = await un.especes();
  assert.ok(especes.length > 0);
  assert.deepEqual((await deux.especes()).map((l) => l.espece), especes.map((l) => l.espece));
  assert.deepEqual(await deux.niveauxJoues(), ['NIV-0001', 'NIV-0002']);
  assert.deepEqual(await deux.niveauxJoues(), await un.niveauxJoues());
  for (const famille of ['Famille fictive 1', 'Famille fictive 2', 'Famille fictive 3']) assert.equal(deux.bestiaire.familleConnue(famille), un.bestiaire.familleConnue(famille));
  assert.equal(s.lignes()[0].Tentatives, '1');
});
