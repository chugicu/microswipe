// Tests du QCM à une ou plusieurs bonnes réponses : forme `ensemble` du moteur, réglages, vérification, tirage, saisie, états. Données fictives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { corriger, preparerQuestion } from '../../../../client/jeu/moteur/reponses.js';
import { FORMES_PAR_MECANIQUE } from '../../../../client/jeu/moteur/constantes.js';
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { paquetInternesFictif } from '../../../../client/donnees-fictives/paquets-fictifs.js';
import { gelerEnProfondeur } from '../../../../client/contenu/regles.js';
import { etatsApresCorrection, lireReglagesDuQcm, saisieDuQcm, tirerLesChoix, verifierQuestionDuQcm } from '../../../../client/jeu/qcm/regles-qcm.js';

const reglages = (choix, aspect) => JSON.stringify({ v: 1, qcm: aspect ? { choix, aspect } : { choix } });
const suite = (...valeurs) => { let i = 0; return () => valeurs[i++ % valeurs.length]; };

test('QCM 1. la forme est « ensemble », le QCU reste « unique »', () => {
  assert.equal(FORMES_PAR_MECANIQUE.qcm, 'ensemble');
  assert.equal(FORMES_PAR_MECANIQUE.qcu, 'unique');
});

test('QCM 2. preparerQuestion : bonnes réponses = liste de Réponse propre', () => {
  const index = indexerPaquet(gelerEnProfondeur(paquetInternesFictif()));
  const base = index.questionsParId.get('Q-000019');
  const ok = preparerQuestion(base, { lisible: true, correspondances: {} }, index);
  assert.equal(ok.jouable, true);
  assert.deepEqual(ok.question.attendu, ['Réponse propre E', 'Réponse propre F']);
  assert.equal(ok.question.forme, 'ensemble');
  assert.equal(preparerQuestion({ ...base, 'Réponse propre': '' }, { lisible: true, correspondances: {} }, index).motif, 'reponse_indeterminee');
  assert.equal(preparerQuestion({ ...base, 'Réponse propre': 'A;A' }, { lisible: true, correspondances: {} }, index).motif, 'reponse_propre_illisible');
});

test('QCM 3. corriger : tout ou rien, sans ordre', () => {
  const q = { forme: 'ensemble', faits: [{}], attendu: ['A', 'B'], leurres: [] };
  assert.equal(corriger(q, ['B', 'A']).resultat, 1);
  assert.equal(corriger(q, ['A']).resultat, 0);
  assert.equal(corriger(q, ['A', 'B', 'C']).resultat, 0);
  assert.equal(corriger(q, ['A', 'C']).resultat, 0);
  assert.equal(corriger(q, ['A', 'B']).reponseDonnee, '["A","B"]');
  assert.throws(() => corriger(q, 'A'), { message: /reponse_mal_formee/ });
  assert.throws(() => corriger(q, []), { message: /reponse_mal_formee/ });
});

test('QCM 4. lireReglagesDuQcm', () => {
  assert.deepEqual({ ...lireReglagesDuQcm(reglages(4)) }, { lisible: true, choix: 4, aspect: 'ardoises' });
  assert.equal(lireReglagesDuQcm(reglages(3, 'cartes')).aspect, 'cartes');
  for (const mauvais of [reglages(1), reglages(6), reglages(3, 'rond'), JSON.stringify({ v: 1, qcu: { choix: 3 } }), '', 'x']) {
    assert.equal(lireReglagesDuQcm(mauvais).lisible, false);
  }
});

test('QCM 5. verifierQuestionDuQcm : motifs', () => {
  const ligne = { 'Énoncé': 'E' };
  const question = (attendu, leurres) => ({ attendu, leurres });
  const niveau = (c) => ({ 'Réglages': reglages(c) });
  assert.equal(verifierQuestionDuQcm({ question: question(['A', 'B'], ['x', 'y']), ligne, niveau: niveau(4) }), null);
  assert.equal(verifierQuestionDuQcm({ question: question(['A'], ['x']), ligne, niveau: { 'Réglages': '' } }), 'reglages_du_qcm_illisibles');
  assert.equal(verifierQuestionDuQcm({ question: question(['A'], ['x']), ligne: { 'Énoncé': ' ' }, niveau: niveau(2) }), 'enonce_vide');
  assert.equal(verifierQuestionDuQcm({ question: question(['A', 'B', 'C'], ['x']), ligne, niveau: niveau(3) }), 'bonnes_reponses_incompatibles');
  assert.equal(verifierQuestionDuQcm({ question: question(['A', 'B'], ['x']), ligne, niveau: niveau(4) }), 'leurres_insuffisants');
});

test('QCM 6. tirerLesChoix : toutes les bonnes réponses, leurres complétés', () => {
  const question = { attendu: ['A', 'B'], leurres: ['x', 'y', 'z'] };
  const choix = tirerLesChoix({ question, choix: 4, aleatoire: suite(0.1, 0.9, 0.5) });
  assert.equal(choix.length, 4);
  assert.deepEqual(choix.filter((c) => c.juste).map((c) => c.texte).sort(), ['A', 'B']);
  assert.throws(() => tirerLesChoix({ question: { attendu: ['A', 'B'], leurres: ['x'] }, choix: 4, aleatoire: Math.random }), { message: /leurres_insuffisants/ });
});

test('QCM 7. saisie et états de correction', () => {
  const choix = [{ texte: 'A', juste: true }, { texte: 'x', juste: false }, { texte: 'B', juste: true }, { texte: 'y', juste: false }];
  assert.deepEqual(saisieDuQcm({ coches: [choix[0], choix[1]], nombreDeChoix: 4, temps: 0 }), { reponse: ['A', 'x'], temps: 0, reponsesProposees: 4 });
  assert.deepEqual(etatsApresCorrection({ choix, rangsCoches: [0, 1] }), ['juste', 'faux', 'juste', 'ecarte']);
});
