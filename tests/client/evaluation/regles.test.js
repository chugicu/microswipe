// Tests des règles pures du pré-test et du post-test sur le téléphone (lot-313.md § 8.1, tests 26 à 30).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEXTES_DE_L_EVALUATION, creerDerouleDuTest, dateLisible, doitAttendre, indexDuTest, reponsesReprises, texteDeLErreur,
} from '../../../client/evaluation/regles.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { preparerNiveauPourLeJeu } from '../../../client/jeu/ecran/regles-ecran.js';
import { lire, retirerCommentairesJs } from '../design/aides-css.js';
import { paquet } from './aide.js';

test('26. textes gelés ; dates lisibles', () => {
  assert.ok(Object.isFrozen(TEXTES_DE_L_EVALUATION));
  assert.equal(TEXTES_DE_L_EVALUATION.titrePre, 'Avant de jouer : le pré-test');
  assert.equal(TEXTES_DE_L_EVALUATION.ligneProfil, 'Post-test : au plus tard le {date}');
  assert.equal(TEXTES_DE_L_EVALUATION.testChange, 'Le test a été mis à jour : il te reste {n} questions.');
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  mois.forEach((nom, i) => assert.equal(dateLisible(`2027-${String(i + 1).padStart(2, '0')}-20`), `20 ${nom}`));
  assert.equal(dateLisible('2027-10-01'), '1er octobre');
  assert.equal(texteDeLErreur({ code: 'reseau' }), 'horsLigne');
  assert.equal(texteDeLErreur('occupe'), 'erreurServeur');
});

test('27. doitAttendre', () => {
  assert.equal(doitAttendre(undefined, 'a'), true);
  assert.equal(doitAttendre({ compte: 'b', bloquant: false }, 'a'), true);
  assert.equal(doitAttendre({ compte: 'a', bloquant: true }, 'a'), true);
  assert.equal(doitAttendre({ compte: 'a', bloquant: false }, 'a'), false);
});

test('28. indexDuTest ne change pas l’index ; les questions suivent la liste', () => {
  const index = indexerPaquet(paquet());
  const avant = [index.niveauxParId.size, index.compositionParNiveau.size, JSON.stringify(index.compositionPrevue)];
  const ids = ['Q-000003', 'Q-000001', 'Q-000002'];
  const copie = indexDuTest(index, { ID: 'NIV-0900', Type: 'test', 'Simplifié': '', 'Réglages': '{"v":1,"qcu":{"choix":2}}' }, ids);
  assert.deepEqual([index.niveauxParId.size, index.compositionParNiveau.size, JSON.stringify(index.compositionPrevue)], avant);
  const prep = preparerNiveauPourLeJeu(copie, 'NIV-0900', new Map());
  assert.deepEqual(prep.niveauPrepare.questions.map((x) => x.id), ids);
});

test('29. reponsesReprises', () => {
  const garde = { compte: 'a', mode: 'pré-test', niveau: 'NIV-0900', reponses: [{ question: 'Q-1' }, { question: 'Q-2' }] };
  const cible = { compte: 'a', mode: 'pré-test', niveau: 'NIV-0900', ids: ['Q-1', 'Q-2'] };
  assert.equal(reponsesReprises(garde, cible).length, 2);
  for (const extra of [{ compte: 'b' }, { mode: 'post-test' }, { niveau: 'NIV-0901' }]) assert.deepEqual(reponsesReprises(garde, { ...cible, ...extra }), []);
  assert.deepEqual(reponsesReprises(garde, { ...cible, ids: ['Q-2'] }), [{ question: 'Q-2' }]);
  assert.deepEqual(reponsesReprises(undefined, cible), []);
});

test('30. creerDerouleDuTest : reprise à la troisième question, aucune correction', () => {
  const recues = [];
  const questions = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  const d = creerDerouleDuTest({ questions, reponses: [{ question: 'a' }, { question: 'b' }], partie: 'pabcdefgh1', niveau: 'NIV-0900', surReponse: (r) => recues.push(r) });
  assert.equal(d.rang(), 3);
  assert.equal(d.total(), 4);
  assert.equal(d.aRepondu(), false);
  const r = d.appliquer({ reponse: 'x', temps: 5, reponsesProposees: 2 });
  assert.equal(r.correction, null);
  assert.equal(r.fin, null);
  assert.equal(d.appliquer({ reponse: 'y', temps: 5, reponsesProposees: 2 }).fin.terminee, true);
  assert.equal(d.total(), 4);
  assert.deepEqual(recues.map((x) => x.question), ['c', 'd']);
  const code = retirerCommentairesJs(lire('client/evaluation/regles.js'));
  assert.ok(!/corriger|emetteurDuJeu|^import/m.test(code));
});
