// Tests 1 à 13 du lot 209 : règles pures de la reprise. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { creerEnregistrement, decisionALOuverture, MODES_REPRENABLES, sortDeLEvenement, TEXTES_DE_LA_REPRISE, VERSIONS_D_ETAT_REPRENABLES } from '../../../client/reprise/regles.js';
import { etatApres, indexFictif, nouvelEtat, registre } from './aide.js';

const enregistrementDe = (etat, extra = {}) => ({ compte: 'local', partie: etat.partie, niveau: etat.niveau, versionContenu: indexFictif().versionContenu, enregistreLe: '2026-12-09T12:00:00.000Z', etat, ...extra });
const decider = (enregistrement, extra = {}) => decisionALOuverture({ enregistrement, compte: 'local', index: indexFictif(), registre: registre(), ...extra });

test('1. textes, versions et modes gelés', () => {
  assert.ok(Object.isFrozen(TEXTES_DE_LA_REPRISE));
  assert.deepEqual(TEXTES_DE_LA_REPRISE, {
    intercalaireTitre: 'Ta partie reprend',
    intercalaireTexte: '{titre} · question {r} sur {t}',
    intercalaireTexteSansTitre: 'Question {r} sur {t}',
    intercalaireBouton: 'Continuer',
  });
  assert.deepEqual([...VERSIONS_D_ETAT_REPRENABLES], [1]);
  assert.deepEqual([...MODES_REPRENABLES], ['campagne']);
  assert.ok(Object.isFrozen(VERSIONS_D_ETAT_REPRENABLES) && Object.isFrozen(MODES_REPRENABLES));
});

test('2. creerEnregistrement : forme, copie profonde non gelée, arguments inchangés', () => {
  const etat = etatApres(2);
  const gele = gelerEnProfondeur(structuredClone(etat));
  const args = Object.freeze({ compte: 'local', etat: gele, versionContenu: 13, enregistreLe: '2026-12-09T12:00:00.000Z' });
  const e = creerEnregistrement(args);
  assert.deepEqual(Object.keys(e), ['compte', 'partie', 'niveau', 'versionContenu', 'enregistreLe', 'etat']);
  assert.equal(e.partie, etat.partie);
  assert.equal(e.niveau, etat.niveau);
  assert.deepEqual(e.etat, etat);
  assert.notEqual(e.etat, gele);
  assert.ok(!Object.isFrozen(e.etat) && !Object.isFrozen(e.etat.reponses));
  e.etat.reponses.push({});
  assert.equal(gele.reponses.length, 2);
  assert.deepEqual(args.etat, etat);
});

test('3. modeTest vrai : tout est ignoré', () => {
  const termine = etatApres(3);
  for (const partieGardee of [null, termine.partie, 'autre']) {
    assert.equal(sortDeLEvenement({ nom: 'reponse-appliquee', detail: { etat: etatApres(1), modeTest: true }, partieGardee }), 'ignorer');
    assert.equal(sortDeLEvenement({ nom: 'reponse-appliquee', detail: { etat: termine, modeTest: true }, partieGardee }), 'ignorer');
    assert.equal(sortDeLEvenement({ nom: 'partie-fermee', detail: { partie: termine.partie, raison: 'quittee', modeTest: true }, partieGardee }), 'ignorer');
    assert.equal(sortDeLEvenement({ nom: 'partie-ouverte', detail: { partie: 'pzzzzzzzzz', niveau: 'NIV-0001', modeTest: true }, partieGardee }), 'ignorer');
  }
});

test('4. reponse-appliquee : garder, ignorer, effacer', () => {
  const sort = (detail, partieGardee = null) => sortDeLEvenement({ nom: 'reponse-appliquee', detail: { modeTest: false, ...detail }, partieGardee });
  const partielle = etatApres(1);
  const termine = etatApres(3);
  assert.equal(sort({ etat: partielle }), 'garder');
  assert.equal(sort({ etat: { ...partielle, mode: 'classé' } }), 'ignorer');
  assert.equal(sort({ etat: termine }, termine.partie), 'effacer');
  assert.equal(sort({ etat: termine }, 'pautre1234'), 'ignorer');
  assert.equal(sort({ etat: termine }, null), 'ignorer');
});

test('5. partie-fermee : effacer la partie gardée, quittée ou terminée', () => {
  const sort = (partie, raison, partieGardee) => sortDeLEvenement({ nom: 'partie-fermee', detail: { partie, raison, modeTest: false }, partieGardee });
  assert.equal(sort('pabcdefghi', 'quittee', 'pabcdefghi'), 'effacer');
  assert.equal(sort('pabcdefghi', 'terminee', 'pabcdefghi'), 'effacer');
  assert.equal(sort('pautre1234', 'quittee', 'pabcdefghi'), 'ignorer');
  assert.equal(sort('pabcdefghi', 'quittee', null), 'ignorer');
});

test('6. partie-ouverte : une autre partie efface ; le reste est ignoré', () => {
  const sort = (nom, partie, partieGardee) => sortDeLEvenement({ nom, detail: { partie, niveau: 'NIV-0001', modeTest: false }, partieGardee });
  assert.equal(sort('partie-ouverte', 'pautre1234', 'pabcdefghi'), 'effacer');
  assert.equal(sort('partie-ouverte', 'pabcdefghi', 'pabcdefghi'), 'ignorer');
  assert.equal(sort('partie-ouverte', 'pabcdefghi', null), 'ignorer');
  assert.equal(sort('question-affichee', 'pautre1234', 'pabcdefghi'), 'ignorer');
  assert.equal(sort('correction', 'pautre1234', 'pabcdefghi'), 'ignorer');
});

test('7. decisionALOuverture : enregistrement nul ou autre compte → rien', () => {
  assert.deepEqual(decider(null), { action: 'rien' });
  assert.deepEqual(decider(enregistrementDe(etatApres(1), { compte: 'autre' })), { action: 'rien' });
});

test('8. contrôle 3 : état illisible', () => {
  const e = etatApres(1);
  for (const etat of [undefined, null, { ...e, v: 2 }, { ...e, questions: 'x' }, { ...e, reponses: {} }, { ...e, reponses: new Array(e.questions.length + 1).fill({}) }]) {
    assert.deepEqual(decider(enregistrementDe(e, { etat })), { action: 'effacer', motif: 'etat_illisible' });
  }
});

test('9. contrôles 4 à 6 : mode test, mode non repris, partie terminée', () => {
  const e = etatApres(1);
  assert.equal(decider(enregistrementDe({ ...e, modeTest: true })).motif, 'mode_test');
  assert.equal(decider(enregistrementDe({ ...e, mode: 'sprint' })).motif, 'mode_non_repris');
  assert.equal(decider(enregistrementDe(etatApres(3))).motif, 'partie_terminee');
});

test('10. contrôles 7 à 9 : contenu changé, niveau absent, mécanique sans écran', () => {
  const e = etatApres(1);
  assert.equal(decider(enregistrementDe(e, { versionContenu: 999 })).motif, 'contenu_change');
  assert.equal(decider(enregistrementDe({ ...e, niveau: 'NIV-9999' })).motif, 'niveau_absent');
  const sansSwipe = new Map([...registre()].filter(([nom]) => nom !== 'swipe'));
  assert.equal(decider(enregistrementDe(e), { registre: sansSwipe }).motif, 'mecanique_sans_ecran');
  // Une mécanique absente sur une question déjà répondue ne compte pas.
  const mixte = { ...e, questions: e.questions.map((q, i) => (i === 0 ? q : { ...q, mecanique: 'qcu' })) };
  const sansSwipeSeul = new Map([...registre()].filter(([nom]) => nom !== 'swipe'));
  assert.equal(decider(enregistrementDe(mixte), { registre: sansSwipeSeul }).action, 'reprendre');
});

test('11. reprendre : contexte, intercalaire, copie de l’état', () => {
  const e = etatApres(2);
  const enregistrement = enregistrementDe(e);
  const index = indexFictif();
  const ligne = index.niveauxParId.get('NIV-0001');
  const d = decider(enregistrement);
  assert.equal(d.action, 'reprendre');
  assert.deepEqual(d.contexte, { niveau: 'NIV-0001', monde: String(ligne.Monde), type: e.type, titre: String(ligne.Titre) });
  assert.deepEqual(d.intercalaire, { titre: 'Ta partie reprend', texte: `${ligne.Titre} · question 3 sur ${e.questions.length}`, bouton: 'Continuer' });
  assert.deepEqual(d.etat, e);
  assert.notEqual(d.etat, enregistrement.etat);
  const sansTitre = decider(enregistrement, { index: indexFictif((p) => { p.niveaux.find((n) => n.ID === 'NIV-0001').Titre = ''; }) });
  assert.equal(sansTitre.intercalaire.texte, `Question 3 sur ${e.questions.length}`);
});

test('12. boss : même série, même seuil, aucun re-test', () => {
  const tirer = (valeur) => nouvelEtat({ options: { tirage: { nombre: 2, aleatoire: () => valeur }, reTestAutorise: false, seuilDeReussite: 25 } });
  const a = tirer(0);
  const b = tirer(0.99);
  assert.notDeepEqual(a.questions.map((q) => q.id), b.questions.map((q) => q.id));
  for (const etat of [a, b]) {
    const d = decider(enregistrementDe(etat));
    assert.equal(d.action, 'reprendre');
    assert.deepEqual(d.etat.questions.map((q) => q.id), etat.questions.map((q) => q.id));
    assert.equal(d.etat.seuilDeReussite, 25);
    assert.equal(d.etat.reTestAutorise, false);
  }
});

test('13. decisionALOuverture ne modifie aucun argument', () => {
  const enregistrement = gelerEnProfondeur(enregistrementDe(etatApres(2)));
  const index = indexFictif();
  const reg = registre();
  const avant = structuredClone(enregistrement);
  const args = Object.freeze({ enregistrement, compte: 'local', index, registre: reg });
  decisionALOuverture(args);
  decisionALOuverture({ ...args, enregistrement: { ...enregistrement, versionContenu: 1 } });
  assert.deepEqual(enregistrement, avant);
});
