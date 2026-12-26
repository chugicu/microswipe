// Test 17 du lot 315 : suggestions des admins dans l'onglet Signalements. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';
import { codeDe } from './aide-ecriture.js';

const S = chargerServeur();

function monde({ droit = true } = {}) {
  const etat = { enTete: [...S.EN_TETE_SIGNALEMENTS], lignes: [] };
  const interdit = () => { throw new Error('jamais touché'); };
  const dependances = {
    exigerDroit: () => { if (!droit) throw S.creerErreur('droit_refuse'); },
    lireReferences: () => new Map([['Q-000001', { fait: 'Faits_fictifs:FF-01', champ: 'Colonne A' }]]),
    sousVerrou: (fn) => fn(),
    lireEnTete: () => etat.enTete,
    lireSignalements: (compte) => ({
      ids: ['SIG-0007', ...etat.lignes.map((l) => l[0])],
      existants: etat.lignes.filter((l) => l[2] === compte).map((l) => ({ auteur: l[2], question: l[4], message: l[7], reponseProposee: l[8] })),
    }),
    ajouterSignalements: (lignes) => etat.lignes.push(...lignes),
    maintenant: () => '2027-01-12T10:00:00.000Z',
    exigerEcritureDeContenuPermise: interdit,
    augmenterVersionDuContenu: interdit,
    ajouterAHistorique: interdit,
  };
  const envoyer = (surcharge = {}) => S.traiterSuggestion({ question: 'Q-000001', message: ' Doute A ', reponseProposee: '', ...surcharge }, 'compte-A', dependances);
  return { etat, envoyer };
}

test('17. ligne de 13 textes à la suite des signalements, renvoi ignoré, refus', () => {
  const m = monde();
  assert.deepEqual(m.envoyer(), { ok: true, dejaFait: false, id: 'SIG-0008' });
  assert.deepEqual(m.etat.lignes[0], ['SIG-0008', '2027-01-12T10:00:00.000Z', 'compte-A', 'suggestion', 'Q-000001', 'Faits_fictifs:FF-01', 'Colonne A', 'Doute A', '', 'ouvert', '', '', '']);
  assert.deepEqual(m.envoyer(), { ok: true, dejaFait: true, id: '' });
  assert.equal(m.etat.lignes.length, 1);
  assert.equal(codeDe(() => m.envoyer({ question: 'Q-000099' })), 'question_introuvable');
  assert.equal(codeDe(() => m.envoyer({ message: '  ' })), 'message_invalide');
  m.etat.enTete = ['Autre'];
  assert.equal(codeDe(() => m.envoyer({ message: 'B' })), 'signalements_indisponibles');
  assert.equal(codeDe(() => monde({ droit: false }).envoyer()), 'droit_refuse');
});
