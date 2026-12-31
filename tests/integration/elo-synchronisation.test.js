// Tests 16 à 21 du lot 402 : l'ELO officiel au fil d'une vraie synchronisation, journal et onglets en mémoire. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { brancherLaSynchronisation, element, etatEnOnglets, mondeElo, ongletsEnEtat, reponsesDuJournal, S } from '../serveur/aide-elo.js';
import { generateur, QUESTIONS_ELO_DE_TEST, REGLAGES_ELO_DE_TEST } from '../serveur/elo-donnees-de-test.js';

const nouveau = (options) => brancherLaSynchronisation(mondeElo(options));
const rejeu = (s) => etatEnOnglets(S.rejouerReponsesElo(reponsesDuJournal(s.journal), S.indexerQuestionsElo(QUESTIONS_ELO_DE_TEST), REGLAGES_ELO_DE_TEST).etat);
const egalAuRejeu = (s) => assert.deepEqual(ongletsEnEtat(s), rejeu(s));
const suiteS = () => [1, 1, 0, 1, 1, 1].map((resultat, i) => element(i + 1, { question: S.idDeQuestion(i + 1), resultat }));

const tirer = generateur(11);
function paquet(de, nombre, installation) {
  const modes = ['classé', 'campagne', 'entraînement', 'sprint'];
  return Array.from({ length: nombre }, (_, i) => {
    const mode = modes[tirer(modes.length)];
    return element(de + i, {
      mode, question: S.idDeQuestion(1 + tirer(12)), resultat: [0, 1, 0.5][tirer(3)], reTest: mode === 'campagne' && tirer(5) === 0, reponsesProposees: 2 + tirer(3),
    }, installation);
  });
}

test('16. le fil de l’eau est égal au rejeu du journal', () => {
  const s = nouveau();
  const envois = [['compte-A', 1, 'aaaaaaaaa1'], ['compte-B', 1, 'bbbbbbbbb1'], ['compte-A', 1, 'aaaaaaaaa2'], ['compte-B', 21, 'bbbbbbbbb1'], ['compte-A', 21, 'aaaaaaaaa1'], ['compte-B', 41, 'bbbbbbbbb1']];
  for (const [compte, de, installation] of envois) {
    const reponse = s.synchroniser(paquet(de, 20, installation), compte);
    assert.equal(reponse.ok, true);
    assert.ok(reponse.resultats.every((r) => r.statut === 'accepte'), JSON.stringify(reponse.resultats[0]));
  }
  assert.equal(s.journal.length, 120);
  assert.deepEqual(s.erreurs, []);
  for (const compte of ['compte-A', 'compte-B']) assert.equal(s.scores(compte).Provisoire, 'non');
  assert.ok(Object.keys(rejeu(s).questions).length > 0);
  egalAuRejeu(s);
});

test('17. doublons : la seconde fois ne change rien', () => {
  const s = nouveau();
  s.synchroniser(suiteS());
  const avant = JSON.stringify([s.onglets, s.vues()]);
  assert.ok(s.synchroniser(suiteS()).resultats.every((r) => r.statut === 'deja_recu'));
  assert.equal(JSON.stringify([s.onglets, s.vues()]), avant);
});

test('18. renvoi après coupure', () => {
  const s = nouveau();
  s.synchroniser(suiteS());
  s.synchroniser([...suiteS(), ...paquet(7, 5, 'k3f9x2ab7q')]);
  assert.equal(s.journal.length, 11);
  egalAuRejeu(s);
});

test('19. mode test refusé avant le traitement', () => {
  const s = nouveau();
  s.synchroniser([1, 2, 3, 4, 5].map((n) => element(n, { question: S.idDeQuestion(n), mode: n === 2 || n === 4 ? 'test' : 'campagne' })));
  assert.deepEqual(s.recus.map((r) => r.length), [3]);
  egalAuRejeu(s);
});

test('20. traitement en erreur : la synchronisation reste réussie', () => {
  const s = nouveau();
  s.synchroniser([element(1)]);
  s.note = null;
  s.dependances.ecrireScores = () => { throw new Error('boum'); };
  assert.equal(s.synchroniser([element(2, { question: 'Q-000002' })]).ok, true);
  assert.equal(s.journal.length, 2);
  assert.deepEqual(s.vues(), [1]);
  assert.equal(S.lireEtatSuivi(s.suivi['compte-A']).installations.k3f9x2ab7q, 2);
  assert.equal(s.note.raison, 'ecriture_interrompue');
});

test('21. réponse du serveur', () => {
  assert.deepEqual(nouveau().synchroniser(suiteS()).elo, { valeur: 1014.33, provisoire: false, reponsesComptees: 6 });
  const s = nouveau({ reglages: { ...REGLAGES_ELO_DE_TEST, 'elo.paliers': '' } });
  const reponse = s.synchroniser(suiteS());
  assert.deepEqual([reponse.ok, reponse.elo, s.journal.length], [true, null, 6]);
});
