// Tests 4 et 5 du lot 204 : contenu de la carte et vérification d'une question du swipe. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { preparerNiveau } from '../../../../client/jeu/moteur/niveau.js';
import { contenuDeLaCarte, lireReglagesDuSwipe, verifierQuestionDuSwipe } from '../../../../client/jeu/swipe/regles-swipe.js';
import { direction, indexDe, paquetDuSwipe, reglagesSwipe, SWIPE_12 } from './aides-swipe.js';

const index = indexDe(paquetDuSwipe({ 'NIV-0001': reglagesSwipe(SWIPE_12) }));
const q1 = preparerNiveau(index, 'NIV-0001').questions[0]; // Q-000001, fait FF-01

// Question préparée sur deux onglets (forme utile à la carte seulement).
const deuxOnglets = {
  id: 'Q-000099', mecanique: 'swipe', forme: 'unique', attendu: ['Réponse 1'], leurres: [],
  faits: [{ onglet: 'Faits_fictifs', identifiant: 'FF-01', champ: 'Colonne A' }, { onglet: 'Autres_faits_fictifs', identifiant: 'AF-01', champ: 'Colonne C' }],
};

const reglagesAvecCarte = (carte) => lireReglagesDuSwipe(reglagesSwipe({ ...SWIPE_12, carte, dessin: 'oui' }));

test('4. contenuDeLaCarte : l’énoncé rempli l’emporte sur la liste `carte`', () => {
  const c = contenuDeLaCarte({ ligne: { 'Énoncé': ' Énoncé fictif X ' }, question: q1, reglagesSwipe: reglagesAvecCarte(['Faits_fictifs:Colonne B']), index });
  assert.deepEqual(c, { lignes: ['Énoncé fictif X'], colonnes: ['Questions:Énoncé'], dessin: true });
});

test('4. contenuDeLaCarte : colonnes des faits, dans l’ordre de `carte`', () => {
  const sans = { 'Énoncé': '' };
  assert.deepEqual(
    contenuDeLaCarte({ ligne: sans, question: q1, reglagesSwipe: reglagesAvecCarte(['Faits_fictifs:Colonne B']), index }),
    { lignes: ['Valeur B1'], colonnes: ['Faits_fictifs:Colonne B'], dessin: true },
  );
  assert.deepEqual(
    contenuDeLaCarte({ ligne: sans, question: deuxOnglets, reglagesSwipe: reglagesAvecCarte(['Autres_faits_fictifs:Colonne C', 'Faits_fictifs:Colonne A']), index }).lignes,
    ['Valeur C1', 'Valeur A1'],
  );
  // Une entrée dont l'onglet n'est celui d'aucun fait de la question est ignorée.
  assert.deepEqual(
    contenuDeLaCarte({ ligne: sans, question: q1, reglagesSwipe: reglagesAvecCarte(['Autres_faits_fictifs:Colonne C', 'Faits_fictifs:Colonne A']), index }).lignes,
    ['Valeur A1'],
  );
});

test('4. contenuDeLaCarte : colonne absente ou vide, rien à montrer', () => {
  const sans = { 'Énoncé': '' };
  assert.deepEqual(contenuDeLaCarte({ ligne: sans, question: q1, reglagesSwipe: reglagesAvecCarte(['Faits_fictifs:Colonne Z']), index }), { motif: 'carte_illisible' });
  assert.deepEqual(contenuDeLaCarte({ ligne: sans, question: deuxOnglets, reglagesSwipe: reglagesAvecCarte(['Autres_faits_fictifs:Colonne D']), index }), { motif: 'carte_illisible' });
  assert.deepEqual(contenuDeLaCarte({ ligne: sans, question: q1, reglagesSwipe: reglagesAvecCarte([]), index }), { motif: 'carte_vide' });
  assert.deepEqual(contenuDeLaCarte({ ligne: {}, question: q1, reglagesSwipe: reglagesAvecCarte(['Autres_faits_fictifs:Colonne C']), index }), { motif: 'carte_vide' });
});

test('5. verifierQuestionDuSwipe : ordre des motifs', () => {
  const ligne = { 'Énoncé': '' };
  const niveau = (texteReglages) => ({ 'Réglages': texteReglages });
  // réglages illisibles avant tout
  assert.equal(verifierQuestionDuSwipe({ question: q1, ligne, niveau: niveau(''), index }), 'reglages_du_swipe_illisibles');
  // réponse hors directions avant la carte (la carte serait vide)
  const horsDirections = reglagesSwipe({ directions: [direction('gauche', 'Réponse 3'), direction('droite', 'Réponse 2')] });
  assert.equal(verifierQuestionDuSwipe({ question: q1, ligne, niveau: niveau(horsDirections), index }), 'reponse_hors_directions');
  assert.equal(verifierQuestionDuSwipe({ question: q1, ligne, niveau: niveau(reglagesSwipe(SWIPE_12)), index }), 'carte_vide');
  assert.equal(verifierQuestionDuSwipe({ question: q1, ligne, niveau: niveau(reglagesSwipe({ ...SWIPE_12, carte: ['Faits_fictifs:Colonne Z'] })), index }), 'carte_illisible');
  assert.equal(verifierQuestionDuSwipe({ question: q1, ligne: { 'Énoncé': 'Énoncé fictif 1' }, niveau: niveau(reglagesSwipe(SWIPE_12)), index }), null);
});

test('5. verifierQuestionDuSwipe : comparaison exacte de l’attendu, comme le moteur', () => {
  const q18 = preparerNiveau(index, 'NIV-0002').questions.find((q) => q.id === 'Q-000018'); // attendu « oui »
  assert.deepEqual(q18.attendu, ['oui']);
  const ouiNon = reglagesSwipe({ directions: [direction('gauche', 'Non'), direction('droite', 'Oui')] });
  assert.equal(verifierQuestionDuSwipe({ question: q18, ligne: { 'Énoncé': 'Énoncé fictif' }, niveau: { 'Réglages': ouiNon }, index }), 'reponse_hors_directions');
});
