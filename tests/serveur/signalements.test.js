// Tests 1 à 6 du lot 311 : fonctions pures des signalements et leur place dans la synchronisation. Données fictives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MESSAGE_SIGNALEMENT_MAX, REPONSE_PROPOSEE_MAX } from '../../client/signalement/regles.js';
import { chargerServeur } from './charger-serveur.js';
import { INSTALLATION, QUESTIONS, reponse, signalement, RECU_LE, REFERENCES, mondeDesSignalements, message } from './aide-signalements.js';

const S = chargerServeur();

test('1. constantes', () => {
  assert.deepEqual(S.EN_TETE_SIGNALEMENTS, [
    'ID', 'Date', 'Auteur', 'Type', 'Question', 'Fait', 'Champ', 'Message', 'Réponse proposée', 'État', 'Traité par', 'Traité le', 'Décision',
  ]);
  assert.deepEqual([S.PREFIXE_SIGNALEMENT, S.CHIFFRES_SIGNALEMENT, S.TYPE_SIGNALEMENT_INTERNE, S.ETAT_SIGNALEMENT_OUVERT], ['SIG-', 4, 'signalement', 'ouvert']);
  assert.deepEqual([S.LONGUEUR_MAX_MESSAGE, S.LONGUEUR_MAX_REPONSE_PROPOSEE], [1000, 300]);
  assert.deepEqual([S.LONGUEUR_MAX_MESSAGE, S.LONGUEUR_MAX_REPONSE_PROPOSEE], [MESSAGE_SIGNALEMENT_MAX, REPONSE_PROPOSEE_MAX]);
});

test('2. validerSignalement', () => {
  const valider = (surcharge) => S.validerSignalement(signalement(1, surcharge), QUESTIONS);
  const sans = (champ) => { const e = signalement(1); delete e[champ]; return S.validerSignalement(e, QUESTIONS); };
  assert.equal(valider({}), null);
  for (const question of ['Q-1', 'Q-999999', 12, undefined]) assert.deepEqual(valider({ question }), { motif: 'question_inconnue' });
  const surMessage = { motif: 'champ_invalide', champ: 'message' };
  for (const texte of [12, null, '', '  \n ', 'a'.repeat(1001)]) assert.deepEqual(valider({ message: texte }), surMessage);
  assert.deepEqual(sans('message'), surMessage);
  assert.equal(valider({ message: `  ${'a'.repeat(1000)}\n` }), null);
  const surReponse = { motif: 'champ_invalide', champ: 'reponseProposee' };
  assert.deepEqual(sans('reponseProposee'), surReponse);
  for (const texte of [null, 'a'.repeat(301)]) assert.deepEqual(valider({ reponseProposee: texte }), surReponse);
  assert.equal(valider({ reponseProposee: '' }), null);
  assert.deepEqual(valider({ message: '', reponseProposee: null }), surMessage);
  assert.equal(valider({ enTrop: 1 }), null);
});

test('3. nettoyerTexteSignale', () => {
  assert.equal(S.nettoyerTexteSignale(' \r\n Ligne 1\r\nLigne 2\rLigne 3\n\n '), 'Ligne 1\nLigne 2\nLigne 3');
  assert.equal(S.nettoyerTexteSignale('A\n\nB'), 'A\n\nB');
});

test('4. classerElements : paquet mêlé', () => {
  const r = S.classerElements([signalement(1), reponse(2), signalement(3), signalement(4, { message: '' }), { ...reponse(5), type: 'autre' }], 1, QUESTIONS);
  assert.deepEqual(r.map(({ statut, motif, champ }) => [statut, motif, champ]), [
    ['deja_recu', undefined, undefined], ['accepte', undefined, undefined], ['accepte', undefined, undefined], ['refuse', 'champ_invalide', 'message'], ['refuse', 'type_inconnu', undefined],
  ]);
});

const construire = (elements, { ids = [], existants = [] } = {}) => S.construireSignalements({
  elements, resultats: S.classerElements(elements, 0, QUESTIONS), idCompte: 'compte-A', recuLe: RECU_LE, references: REFERENCES, idsExistants: ids, existants,
});

test('5. construireSignalements et lignesProtegees', () => {
  const elements = [reponse(1), signalement(2, { idCompte: 'compte-Z', message: '  Message A\r\nsuite ', reponseProposee: ' Réponse A ' }), signalement(3, { question: 'Q-000002', message: 'Message B' })];
  const copie = structuredClone(elements);
  const { lignes, ignores } = construire(elements);
  assert.deepEqual(lignes, [
    ['SIG-0001', RECU_LE, 'compte-A', 'signalement', 'Q-000001', 'Faits_fictifs:FF-01', 'Colonne A', 'Message A\nsuite', 'Réponse A', 'ouvert', '', '', ''],
    ['SIG-0002', RECU_LE, 'compte-A', 'signalement', 'Q-000002', 'Faits_fictifs:FF-02', 'Colonne A', 'Message B', '', 'ouvert', '', '', ''],
  ]);
  assert.equal(ignores, 0);
  assert.deepEqual(elements, copie);
  assert.equal(construire([signalement(1)], { ids: ['SIG-0041', 'SIG-x', ''] }).lignes[0][0], 'SIG-0042');
  assert.equal(construire([signalement(1)], { ids: ['SIG-12344'] }).lignes[0][0], 'SIG-12345');

  const existant = { auteur: 'compte-A', question: 'Q-000001', message: 'Message A', reponseProposee: '', etat: 'refusé' };
  assert.deepEqual(construire([signalement(1, { message: ' Message A ' })], { existants: [existant] }), { lignes: [], ignores: 1 });
  assert.equal(construire([signalement(1)], { existants: [{ ...existant, auteur: 'compte-B' }] }).lignes.length, 1);
  const double = construire([signalement(1), signalement(2), signalement(3, { reponseProposee: 'Réponse A' })]);
  assert.deepEqual([double.lignes.map((l) => l[0]), double.ignores], [['SIG-0001', 'SIG-0002'], 1]);

  // Les quatre débuts de formule, dans les deux colonnes écrites par l'interne et seulement là.
  for (const c of ['=', '+', '-', '@']) {
    const [ligne] = construire([signalement(1, { message: `${c}x`, reponseProposee: `${c}y` })]).lignes;
    const [protegee] = S.lignesProtegees([ligne]);
    assert.deepEqual([protegee[7], protegee[8]], [`'${c}x`, `'${c}y`]);
    assert.equal(ligne[7], `${c}x`);
    assert.deepEqual(protegee.filter((_, i) => i !== 7 && i !== 8), ligne.filter((_, i) => i !== 7 && i !== 8));
  }
  assert.deepEqual(S.lignesProtegees(lignes), lignes);
});

test('6. journal et traitements dérivés : les réponses seulement', () => {
  const elements = [reponse(1), signalement(2), reponse(3)];
  const lignes = S.construireLignes(elements, S.classerElements(elements, 0, QUESTIONS), 'compte-A', RECU_LE);
  assert.deepEqual(lignes.map((l) => [l.length, l[0]]), [[16, `${INSTALLATION}-000001`], [16, `${INSTALLATION}-000003`]]);
  const recues = [];
  const m = mondeDesSignalements({ listerTraitementsDerives: () => [{ nom: 'essai', appliquer: ({ reponses, etatSuivi }) => { recues.push(...reponses); return etatSuivi; } }] });
  m.traiter(message(elements));
  assert.deepEqual(recues.map((e) => [e.type, e.id]), [['reponse', `${INSTALLATION}-000001`], ['reponse', `${INSTALLATION}-000003`]]);
});
