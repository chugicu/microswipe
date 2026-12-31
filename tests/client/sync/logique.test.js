// Tests 1 à 10 du lot 309 : fonctions pures de la synchronisation côté téléphone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES_MIS_EN_FILE } from '../../../client/sync/constantes.js';
import {
  calculerEstimation, choisirPaquet, decisionApresErreur, delaiDeRenvoi, filtrerEvenement, formaterId, genererInstallation, interpreterReponse,
  texteFileEnAttente, versElement,
} from '../../../client/sync/logique.js';
import { evenement } from './aide.js';

const enregistrement = (numero, installation = 'k3f9x2ab7q') => {
  const { modeTest, ...champs } = evenement();
  return { ...champs, numero, id: formaterId(installation, numero), compte: 'compte-A', type: 'reponse', dateTelephone: '2027-01-12T14:03:20.000Z', versionContenu: 37 };
};
const serie = (de, a, installation) => Array.from({ length: a - de + 1 }, (_, i) => enregistrement(de + i, installation));

test('1. genererInstallation', () => {
  for (const octets of [new Uint8Array(10), new Uint8Array(10).fill(255), Uint8Array.from([3, 250, 17, 99, 128, 200, 36, 35, 71, 5])]) {
    assert.match(genererInstallation(octets), /^[a-z][a-z0-9]{9}$/);
  }
});

test('2. formaterId', () => {
  assert.deepEqual([1, 123, 999999, 1234567].map((n) => formaterId('k3f9x2ab7q', n)),
    ['k3f9x2ab7q-000001', 'k3f9x2ab7q-000123', 'k3f9x2ab7q-999999', 'k3f9x2ab7q-1234567']);
});

test('3. filtrerEvenement', () => {
  assert.equal(filtrerEvenement(evenement({ modeTest: true })), 'mode_test');
  assert.equal(filtrerEvenement(evenement({ modeTest: true, mode: 'duel' })), 'mode_test');
  for (const mode of MODES_MIS_EN_FILE) assert.equal(filtrerEvenement(evenement({ mode })), null, mode);
  for (const mode of ['pré-test', 'post-test', 'duel']) assert.equal(filtrerEvenement(evenement({ mode })), 'mode_hors_file', mode);
});

test('4. versElement', () => {
  assert.deepEqual(Object.keys(versElement(enregistrement(1))).sort(), [
    'type', 'id', 'question', 'mode', 'niveau', 'partie', 'questionsDeLaPartie', 'resultat', 'reponseDonnee', 'temps', 'certitude',
    'reTest', 'dateTelephone', 'versionContenu', 'reponsesProposees',
  ].sort());
});

test('5. choisirPaquet', () => {
  const plein = choisirPaquet(serie(1, 250));
  assert.equal(plein.elements.length, 100);
  assert.deepEqual([plein.numeros[0], plein.numeros[99], plein.installation], [1, 100, 'k3f9x2ab7q']);
  const mixte = choisirPaquet([...serie(1, 3), ...serie(4, 6, 'autreinst1')]);
  assert.deepEqual([mixte.installation, mixte.numeros], ['k3f9x2ab7q', [1, 2, 3]]);
  assert.deepEqual(choisirPaquet([]).elements, []);
});

test('6. interpreterReponse', () => {
  const paquet = choisirPaquet(serie(1, 4));
  const lu = interpreterReponse(paquet, {
    ok: true, elo: null, versionContenu: 38,
    resultats: [
      { id: 'k3f9x2ab7q-000001', statut: 'accepte' }, { id: 'k3f9x2ab7q-000002', statut: 'deja_recu' },
      { id: 'k3f9x2ab7q-000003', statut: 'refuse', motif: 'question_inconnue' },
    ],
  });
  assert.deepEqual(lu, { numerosASupprimer: [1, 2, 3], refus: [{ id: 'k3f9x2ab7q-000003', motif: 'question_inconnue' }], elo: null, versionContenu: 38, progression: null, rencontres: null });
  assert.deepEqual(interpreterReponse(paquet, { ok: true }).numerosASupprimer, []);
  // Lot 310, test 37.
  const avecEtat = interpreterReponse(paquet, { ok: true, progression: [{ niveau: 'NIV-0001' }], rencontres: ['1:1'] });
  assert.deepEqual([avecEtat.progression, avecEtat.rencontres], [[{ niveau: 'NIV-0001' }], ['1:1']]);
  const mauvais = interpreterReponse(paquet, { ok: true, progression: {}, rencontres: '1:1' });
  assert.deepEqual([mauvais.progression, mauvais.rencontres], [null, null]);
});

test('7. decisionApresErreur', () => {
  assert.equal(decisionApresErreur('session_invalide'), 'session');
  for (const code of ['message_invalide', 'ordre_invalide', 'paquet_trop_grand']) assert.equal(decisionApresErreur(code), 'bloquer');
  for (const code of ['occupe', 'suivi_illisible', 'journal_introuvable', 'ecriture_impossible', 'inconnu']) assert.equal(decisionApresErreur(code), 'renvoyer');
});

test('8. delaiDeRenvoi', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 50].map(delaiDeRenvoi), [30, 60, 120, 300, 300, 300]);
});

test('9. calculerEstimation', () => {
  const plusUn = (base, reponses) => base + reponses.length;
  assert.equal(calculerEstimation(null, [{}], plusUn), null);
  assert.deepEqual(calculerEstimation({ valeur: 1000, provisoire: true }, [], plusUn), { valeur: 1000, provisoire: true, reponsesComptees: null, estime: false });
  assert.deepEqual(calculerEstimation({ valeur: 1000, provisoire: false }, [{}, {}], plusUn), { valeur: 1002, provisoire: false, reponsesComptees: null, estime: true });
});

test('10. texteFileEnAttente', () => {
  assert.deepEqual([0, 1, 2].map(texteFileEnAttente), ['', "1 réponse en attente d'envoi", "2 réponses en attente d'envoi"]);
});

// --- Lot 311 ---

const signalement = (numero) => ({ numero, id: formaterId('k3f9x2ab7q', numero), compte: 'compte-A', type: 'signalement', question: 'Q-000001', message: 'Message A', reponseProposee: '' });

test('311-20. versElement et choisirPaquet avec un signalement', () => {
  assert.deepEqual(versElement(signalement(2)), { type: 'signalement', id: 'k3f9x2ab7q-000002', question: 'Q-000001', message: 'Message A', reponseProposee: '' });
  assert.deepEqual(choisirPaquet([enregistrement(1), signalement(2), enregistrement(3)]).elements.map((e) => e.type), ['reponse', 'signalement', 'reponse']);
});

test('311-21. interpreterReponse : un signalement confirmé ou refusé quitte la file', () => {
  const paquet = choisirPaquet([signalement(1), signalement(2), signalement(3), signalement(4)]);
  const lu = interpreterReponse(paquet, { ok: true, resultats: ['accepte', 'deja_recu', 'refuse'].map((statut, i) => ({ id: paquet.elements[i].id, statut, ...(statut === 'refuse' ? { motif: 'signalements_indisponibles' } : {}) })) });
  assert.deepEqual([lu.numerosASupprimer, lu.refus], [[1, 2, 3], [{ id: 'k3f9x2ab7q-000003', motif: 'signalements_indisponibles' }]]);
});
