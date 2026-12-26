// Tests 18 à 24 du lot 315 : règles pures des outils. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  champsDeLaQuestion, changementsDepuis, DELAI_DES_OUTILS_MS, effetSurLesInternes, indexModifie, LONGUEURS_DES_CHAMPS, motifsParNiveau,
  nouveauxMotifs, phrasesDuDialogue, TEXTES_DES_OUTILS as T, texteDeLErreur,
} from '../../../../client/mode-test/outils/regles-outils.js';
import { chargerServeur } from '../../../serveur/charger-serveur.js';
import { corriger, indexDe, Q, serveurFictif } from './aide.js';

const S = chargerServeur();
// Une valeur gelée se compare par son contenu.
const vue = (index) => JSON.parse(JSON.stringify({
  questions: [...index.questionsParId], composition: [...index.compositionParNiveau].filter(([, l]) => l.length > 0).sort(), etat: index.etatDesQuestions,
}));

test('18. indexModifie donne l’index du paquet reconstruit', () => {
  const serveur = serveurFictif();
  const base = indexDe(serveur.paquet('admin'));
  const avant = vue(base);
  assert.equal(indexModifie(base, new Map()), base);
  const modifications = new Map();
  const comparer = (id, reponse, archivee = false) => {
    modifications.set(id, { ligne: reponse.ligne, archivee });
    assert.deepEqual(vue(indexModifie(base, modifications)), vue(indexDe(serveur.paquet('admin'))));
  };
  comparer(Q, serveur.executer('actionCorrigerQuestion', corriger(Q, ['Leurres', 'Leurre 1;Leurre 2', 'Leurre 3'])));
  comparer('Q-000004', serveur.executer('actionArchiverQuestion', { question: 'Q-000004' }), true);
  comparer('Q-000004', serveur.executer('actionRetablirQuestion', { question: 'Q-000004', archiveLe: serveur.etat.instant }));
  comparer(Q, serveur.executer('actionArchiverQuestion', { question: Q }), true);
  assert.deepEqual(vue(base), avant);
});

const niveau = (ID, Monde, Type) => ({ ID, Monde, Type, Titre: `Titre ${ID}` });
function indexDEffet({ questionsDuBoss = '2' } = {}) {
  const compo = (Niveau, ...qs) => qs.map((Question) => ({ Niveau, Question }));
  return indexDe({
    mondes: [{ ID: 'M1', Visible: 'oui', 'Étoiles pour le boss': '1', 'Seuil du boss': '50', 'Questions du boss': questionsDuBoss }, { ID: 'M2', Visible: 'non' }],
    niveaux: [niveau('N1', 'M1', 'normal'), niveau('B1', 'M1', 'boss'), niveau('N2', 'M2', 'normal')],
    composition: [...compo('N1', 'A'), ...compo('B1', 'A', 'B'), ...compo('N2', 'A')],
    questions: [{ ID: 'A' }, { ID: 'B' }, { ID: 'C' }],
    etatDesQuestions: { A: { servie: true }, B: { servie: true }, C: { servie: false } },
  });
}

test('19. effet sur les internes', () => {
  assert.deepEqual(effetSurLesInternes(indexDEffet(), 'C'), { servie: false, niveauxVides: [], bossFermes: [] });
  assert.deepEqual(effetSurLesInternes(indexDEffet(), 'A'), { servie: true, niveauxVides: ['N1'], bossFermes: [{ niveau: 'B1', reste: 1, demandees: 2 }] });
  assert.deepEqual(effetSurLesInternes(indexDEffet({ questionsDuBoss: '1' }), 'A').bossFermes, []);
  assert.deepEqual(effetSurLesInternes(indexDEffet({ questionsDuBoss: '5' }), 'A').bossFermes, []);
  assert.deepEqual(effetSurLesInternes(indexDEffet({ questionsDuBoss: 'x' }), 'B'), { servie: true, niveauxVides: [], bossFermes: [] });
});

test('20. motifs par niveau et nouveaux motifs', () => {
  const serveur = serveurFictif();
  const base = indexDe(serveur.paquet('admin'));
  const registre = new Map([['qcu', ({ question }) => (question.leurres.length < 2 ? 'leurres_insuffisants' : null)]]);
  const avant = motifsParNiveau(base, Q, registre);
  assert.ok(avant.size >= 1 && [...avant.values()].includes(null));
  const ligne = { ...base.questionsParId.get(Q), Leurres: 'Leurre 1' };
  const apres = motifsParNiveau(indexModifie(base, new Map([[Q, { ligne, archivee: false }]])), Q, registre);
  const nouveaux = nouveauxMotifs(avant, apres);
  assert.deepEqual(nouveaux.map((n) => n.motif), [...avant.values()].filter((m) => m === null).map(() => 'leurres_insuffisants'));
  assert.deepEqual(nouveauxMotifs(apres, apres), []);
});

const ligneDe = (mecanique, propre, leurres) => ({ 'Mécanique': mecanique, 'Énoncé': 'E', Explication: '', 'Réponse propre': propre, Leurres: leurres });

test('21. champs montrés selon la mécanique', () => {
  const resume = (ligne) => {
    const { champs, noteReponse } = champsDeLaQuestion(ligne);
    return [champs.map((c) => c.cle), noteReponse];
  };
  assert.deepEqual(resume(ligneDe('swipe', '', '')), [['champEnonce', 'champExplication'], true]);
  assert.deepEqual(resume(ligneDe('qcu', 'R', 'L')), [['champEnonce', 'champExplication', 'champReponse', 'champLeurres'], false]);
  assert.deepEqual(resume(ligneDe('qcm', 'A;B', '')), [['champEnonce', 'champExplication', 'champReponses', 'champLeurres'], false]);
  assert.deepEqual(resume(ligneDe('tri', 'A;B', 'L'))[0][2], 'champReponsesOrdre');
  assert.equal(champsDeLaQuestion(ligneDe('qcm', 'A;B', '')).champs[2].texte, 'A\nB');
});

test('22. changements depuis la saisie', () => {
  const qcm = ligneDe('qcm', 'A;B', 'L1;L2');
  const depuis = (saisie, ligne = qcm) => changementsDepuis(ligne, saisie);
  assert.deepEqual(depuis({ 'Énoncé': 'E', Leurres: 'L1\n\nL2\n' }), { changements: [], erreurs: {} });
  assert.deepEqual(depuis({ 'Énoncé': 'F\nG' }).changements, [{ colonne: 'Énoncé', avant: 'E', apres: 'F G' }]);
  assert.deepEqual(depuis({ Leurres: 'L2\nL1' }).changements, [{ colonne: 'Leurres', avant: 'L1;L2', apres: 'L2; L1' }]);
  assert.deepEqual(depuis({ Leurres: 'a;b' }).erreurs, { Leurres: 'erreurPointVirgule' });
  assert.deepEqual(depuis({ 'Réponse propre': 'a;b' }, ligneDe('qcu', 'R', '')).erreurs, {});
  assert.deepEqual(depuis({ Leurres: 'x\nx' }).erreurs, { Leurres: 'erreurDouble' });
  assert.deepEqual(depuis({ Leurres: 'B' }).erreurs, { Leurres: 'erreurEgale' });
  assert.deepEqual(depuis({ 'Réponse propre': 'L1', Leurres: 'L1\nL2' }).erreurs, { 'Réponse propre': 'erreurEgale' });
  assert.deepEqual(depuis({ 'Réponse propre': '' }).erreurs, { 'Réponse propre': 'erreurVide' });
});

test('23. phrases du dialogue et textes d’erreur', () => {
  const index = indexDEffet();
  const effet = effetSurLesInternes(index, 'A');
  const phrases = phrasesDuDialogue({ action: 'corriger', effet, motifs: [{ niveau: 'N1', motif: 'enonce_vide' }], index });
  assert.equal(phrases, "Elle sort du jeu des internes jusqu'à validation. Le niveau « Titre N1 » n'aura plus aucune question. Le boss « Titre B1 » fermera : il lui restera 1 question sur les 2 demandées. Elle ne sera plus posée dans « Titre N1 » (enonce_vide).");
  const boss = (reste) => phrasesDuDialogue({ action: 'archiver', effet: { servie: true, niveauxVides: [], bossFermes: [{ niveau: 'B1', reste, demandees: 9 }] }, index });
  assert.match(boss(0), /il ne lui restera aucune question\./);
  assert.match(boss(3), /il lui restera 3 questions sur les 9 demandées\./);
  assert.equal(phrasesDuDialogue({ action: 'corriger', effet: null, index }), '');
  assert.equal(phrasesDuDialogue({ action: 'archiver', effet: { servie: false }, index }), T.retablirPossible);
  for (const code of ['reseau', 'delai', 'reponse_illisible']) assert.equal(texteDeLErreur({ code }), T.erreurReseau);
  assert.equal(texteDeLErreur('occupe'), T.erreurOccupe);
  assert.equal(texteDeLErreur('import_en_cours'), T.erreurImport);
  assert.equal(texteDeLErreur('question_modifiee'), T.erreurModifiee);
  assert.equal(texteDeLErreur('droit_refuse'), T.erreurDroit);
  assert.equal(texteDeLErreur('relecture_differente'), T.erreurRelecture);
  assert.equal(texteDeLErreur('historique_inattendu'), "L'enregistrement a échoué (historique_inattendu).");
});

test('24. textes gelés, annonces courtes, longueurs égales à celles du serveur', () => {
  assert.ok(Object.isFrozen(T));
  for (const cle of ['enregistre', 'questionArchivee', 'questionRetablie', 'suggestionEnvoyee']) assert.ok(T[cle].length <= 32, cle);
  assert.deepEqual(LONGUEURS_DES_CHAMPS, S.COLONNES_CORRIGEABLES);
  assert.equal(DELAI_DES_OUTILS_MS, 60000);
});
