// Tests 1 à 16 du lot 315 (domaine obligatoire : filtre des questions non validées). Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';
import { codeDe, corriger, INSTANT, mondeDEcriture } from './aide-ecriture.js';
import { FORMES_PAR_MECANIQUE } from '../../client/jeu/moteur/constantes.js';

const S = chargerServeur();
const Q = 'Q-000001';
const QCU = { 'Mécanique': 'qcu', 'Énoncé': 'Énoncé fictif', 'Réponse propre': 'Réponse 1', Leurres: 'Leurre 1;Leurre 2', Explication: 'Explication fictive', 'Validé par': 'validateur-fictif', 'Date de validation': '2027-01-01' };
const monde = (surcharge = {}) => mondeDEcriture({ questions: { [Q]: { ...QCU, ...surcharge } } });
const ids = (paquet) => paquet.questions.map((q) => q.ID);
const trace = { date: INSTANT, auteur: 'compte-A', canal: 'mode test' };
const leurres = (m) => m.executer('actionCorrigerQuestion', corriger(Q, ['Leurres', m.question(Q).Leurres, 'Leurre 1; Leurre 3']));

test('1. en-tête de l’Historique, neuf textes, trois canaux', () => {
  assert.deepEqual(S.EN_TETE_HISTORIQUE, ['Date', 'Auteur', 'Canal', 'Onglet', 'Ligne', 'Colonne', 'Avant', 'Après', 'Motif']);
  const champs = { date: INSTANT, auteur: 'compte-A', onglet: 'Questions', ligne: Q, colonne: 'Énoncé', avant: 1, apres: 2, motif: 'm' };
  for (const canal of ['admin', 'mode test', 'import']) {
    assert.deepEqual(S.construireLigneDHistorique({ ...champs, canal }), [INSTANT, 'compte-A', canal, 'Questions', Q, 'Énoncé', '1', '2', 'm']);
  }
  assert.equal(codeDe(() => S.construireLigneDHistorique({ ...champs, canal: 'autre' })), 'erreur_interne');
});

test('2. demande de correction : nettoyage et refus', () => {
  const lire = (colonne, apres) => S.lireDemandeDeCorrection({ changements: [{ colonne, avant: '', apres }] })[0].apres;
  assert.equal(lire('Énoncé', '  A\r\nB  '), 'A B');
  assert.equal(lire('Réponse propre', 'A\nB'), 'A B');
  assert.equal(lire('Explication', ' A\r\nB '), 'A\nB');
  assert.equal(lire('Leurres', ' x ;; y '), 'x; y');
  const refus = (changements) => codeDe(() => S.lireDemandeDeCorrection({ changements }));
  const c = (colonne, apres = 'x') => ({ colonne, avant: '', apres });
  assert.equal(refus([c('Statut')]), 'message_invalide');
  assert.equal(refus([c('Énoncé'), c('Énoncé')]), 'message_invalide');
  assert.equal(refus([]), 'message_invalide');
  assert.equal(refus(['Énoncé', 'Explication', 'Réponse propre', 'Leurres', 'Énoncé'].map((n) => c(n))), 'message_invalide');
  assert.equal(refus([c('Énoncé', 'a'.repeat(1001))]), 'message_invalide');
});

test('3. énoncé ou explication : une cellule, une ligne d’historique, statut gardé', () => {
  for (const colonne of ['Énoncé', 'Explication']) {
    const m = monde();
    const reponse = m.executer('actionCorrigerQuestion', corriger(Q, [colonne, m.question(Q)[colonne], 'Nouveau texte']));
    assert.equal(reponse.ligne[colonne], 'Nouveau texte');
    assert.equal(reponse.ligne.Statut, 'Validé');
    assert.equal(reponse.ligne['Modifié par'], 'compte-A');
    assert.deepEqual(m.historique().map((l) => [l[5], l[8]]), [[colonne, 'correction en jeu']]);
    assert.equal(reponse.versionContenu, 2);
  }
});

test('4. leurres d’une question validée : statut compris ; « À corriger » et vide inchangés', () => {
  const m = monde();
  const reponse = leurres(m);
  assert.equal(reponse.ligne.Statut, 'À valider');
  assert.deepEqual([reponse.ligne['Validé par'], reponse.ligne['Date de validation']], ['validateur-fictif', '2027-01-01']);
  assert.deepEqual(m.historique().map((l) => [l[5], l[8]]), [['Leurres', 'correction en jeu'], ['Statut', 'leurres ou réponse propre modifiés']]);
  for (const statut of ['À corriger', '']) assert.equal(leurres(monde({ Statut: statut })).ligne.Statut, statut);
});

test('5. leurres récrits avec d’autres espaces : rien n’est écrit', () => {
  const m = monde();
  const reponse = m.executer('actionCorrigerQuestion', corriger(Q, ['Leurres', 'Leurre 1;Leurre 2', 'Leurre 1 ;  Leurre 2']));
  assert.equal(reponse.dejaFait, true);
  assert.deepEqual([m.version(), m.historique().length], [1, 0]);
});

test('6. refus des règles d’écriture', () => {
  const refus = (m, ...changements) => codeDe(() => m.executer('actionCorrigerQuestion', corriger(Q, ...changements)));
  assert.equal(refus(monde(), ['Énoncé', 'Autre', 'x']), 'question_modifiee');
  assert.equal(refus(monde({ 'Archivé le': '2027-01-02' }), ['Énoncé', 'Énoncé fictif', 'x']), 'question_archivee');
  assert.equal(codeDe(() => monde().executer('actionCorrigerQuestion', corriger('Q-999999', ['Énoncé', '', 'x']))), 'question_introuvable');
  assert.equal(refus(monde(), ['Réponse propre', 'Réponse 1', '']), 'reponse_propre_interdite');
  assert.equal(refus(monde({ 'Réponse propre': '' }), ['Réponse propre', '', 'x']), 'reponse_propre_interdite');
  assert.equal(refus(monde(), ['Leurres', 'Leurre 1;Leurre 2', 'Réponse 1']), 'leurre_egal_reponse');
  assert.equal(refus(monde({ 'Mécanique': 'qcm', 'Réponse propre': 'A;B' }), ['Leurres', 'Leurre 1;Leurre 2', 'B']), 'leurre_egal_reponse');
  assert.equal(refus(monde({ 'Réponse propre': 'A;B' }), ['Leurres', 'Leurre 1;Leurre 2', 'B']), null);
  assert.equal(refus(monde(), ['Leurres', 'Leurre 1;Leurre 2', 'x; x']), 'leurre_en_double');
  const enListe = Object.entries(FORMES_PAR_MECANIQUE).filter(([, forme]) => forme !== 'unique').map(([nom]) => nom);
  assert.deepEqual(S.MECANIQUES_A_REPONSE_EN_LISTE, enListe);
});

test('7. ordre exact des appels ; tout refus laisse tout en place', () => {
  const m = monde();
  m.etat.appels.length = 0;
  leurres(m);
  const attendu = ['exigerDroit', 'sousVerrou', 'exigerDroit', 'trouverLigne', 'creerOnglet', 'trouverLigne', 'ecrireLigne', 'ajouterLignes', 'ecrireLigneEntiere', 'forcerEcriture', 'trouverLigne'];
  assert.deepEqual(m.etat.appels, attendu);
  for (const preparer of [(x) => { x.etat.droit = false; }, (x) => { x.etat.proprietes.IMPORT_ETAT = 'en_application'; }]) {
    const x = monde();
    preparer(x);
    assert.ok(codeDe(() => leurres(x)));
    assert.deepEqual([x.version(), x.historique().length, x.question(Q).Statut], [1, 0, 'Validé']);
  }
});

test('8. coupure après la version ou l’historique : question intacte, le renvoi écrit', () => {
  for (const nom of ['ajouterLignes', 'ecrireLigneEntiere']) {
    const m = monde();
    const vrai = m.contexte[nom];
    m.contexte[nom] = () => { throw new Error('coupure'); };
    assert.throws(() => leurres(m));
    assert.deepEqual([m.question(Q).Leurres, m.question(Q).Statut], [QCU.Leurres, 'Validé']);
    m.contexte[nom] = vrai;
    assert.equal(leurres(m).ligne.Statut, 'À valider');
  }
  const m = monde();
  let cellules = null;
  const vrai = m.contexte.ecrireLigneEntiere;
  let appels = 0;
  m.contexte.ecrireLigneEntiere = (...a) => { appels += 1; cellules = a[3]; vrai(...a); };
  leurres(m);
  assert.deepEqual([appels, cellules.length], [1, m.etat.feuilles.Questions.enTete.length]);
});

test('9. renvoi après réussite : rien de plus', () => {
  const m = monde();
  const demande = corriger(Q, ['Énoncé', 'Énoncé fictif', '= essai']);
  m.executer('actionCorrigerQuestion', demande);
  assert.equal(m.question(Q)['Énoncé'], '= essai');
  const [version, lignes] = [m.version(), m.historique().length];
  assert.equal(m.executer('actionCorrigerQuestion', demande).dejaFait, true);
  assert.deepEqual([m.version(), m.historique().length], [version, lignes]);
});

test('10. relecture différente : erreur, journal sans aucune valeur', () => {
  const m = monde();
  m.contexte.ecrireLigneEntiere = () => {};
  assert.equal(codeDe(() => leurres(m)), 'relecture_differente');
  assert.equal(m.etat.erreurs.length, 1);
  assert.ok(m.etat.erreurs[0].includes(Q) && m.etat.erreurs[0].includes('Leurres'));
  assert.ok(!/Leurre \d|Réponse 1|fictif/.test(m.etat.erreurs[0]));
});

test('11. filtre : leurre changé, absente de « internes », présente dans « admin » avec son motif', () => {
  const m = monde();
  assert.ok(ids(m.paquet('internes')).includes(Q));
  leurres(m);
  assert.ok(!ids(m.paquet('internes')).includes(Q));
  const admin = m.paquet('admin');
  assert.ok(ids(admin).includes(Q));
  assert.ok(admin.etatDesQuestions[Q].motifs.includes('question_non_validee'));
});

test('12. filtre : énoncé changé, toujours servie, sans colonne réservée', () => {
  const m = monde();
  m.executer('actionCorrigerQuestion', corriger(Q, ['Énoncé', 'Énoncé fictif', 'Autre énoncé']));
  const ligne = m.paquet('internes').questions.find((q) => q.ID === Q);
  assert.equal(ligne['Énoncé'], 'Autre énoncé');
  for (const colonne of S.COLONNES_RESERVEES) assert.ok(!(colonne in ligne), colonne);
});

test('13. filtre : archivée puis rétablie', () => {
  const m = monde();
  const depart = ids(m.paquet('admin'));
  const { ligne } = m.executer('actionArchiverQuestion', { question: Q });
  assert.equal(ligne['Archivé le'], INSTANT);
  assert.ok(!ids(m.paquet('internes')).includes(Q) && !ids(m.paquet('admin')).includes(Q));
  assert.equal(m.executer('actionArchiverQuestion', { question: Q }).dejaFait, true);
  m.executer('actionRetablirQuestion', { question: Q, archiveLe: INSTANT });
  assert.deepEqual(ids(m.paquet('admin')), depart);
  assert.equal(m.question(Q).Statut, 'Validé');
});

test('14. filtre : aucune suite d’écritures ne fait entrer une question non validée', () => {
  const m = monde({ Statut: 'À valider' });
  const absente = () => assert.ok(!ids(m.paquet('internes')).includes(Q));
  leurres(m); absente();
  m.executer('actionArchiverQuestion', { question: Q }); absente();
  m.executer('actionRetablirQuestion', { question: Q, archiveLe: INSTANT }); absente();
  m.executer('actionCorrigerQuestion', corriger(Q, ['Réponse propre', 'Réponse 1', 'Réponse 2'])); absente();
  m.executer('actionCorrigerQuestion', corriger(Q, ['Énoncé', 'Énoncé fictif', 'x'])); absente();
});

test('15. rétablir avec une autre date : question_modifiee', () => {
  assert.equal(codeDe(() => S.planDeRetablissement({ ID: Q, 'Archivé le': INSTANT }, '2027-01-01', trace)), 'question_modifiee');
  assert.equal(S.planDeRetablissement({ ID: Q, 'Archivé le': '' }, INSTANT, trace).ecriture, null);
});

test('16. pièces communes', () => {
  const m = monde();
  const c = m.contexte;
  assert.equal(codeDe(() => c.exigerEcritureDeContenuPermise()), 'erreur_interne');
  assert.equal(codeDe(() => c.augmenterVersionDuContenu('contenu', INSTANT, 'compte-A')), 'erreur_interne');
  m.etat.tenu.tenu = true;
  for (const [valeur, attendu] of [[undefined, null], ['preparee', null], ['en_application', 'import_en_cours']]) {
    m.etat.proprietes.IMPORT_ETAT = valeur;
    assert.equal(codeDe(() => c.exigerEcritureDeContenuPermise()), attendu);
  }
  m.etat.feuilles.Reglages.lignes[0][1] = '41';
  assert.equal(c.augmenterVersionDuContenu('contenu', INSTANT, 'compte-A'), 42);
  c.assurerOngletHistorique('contenu');
  assert.deepEqual(m.etat.feuilles.Historique.enTete, S.EN_TETE_HISTORIQUE);
  m.etat.feuilles.Historique.enTete = ['Autre'];
  assert.equal(codeDe(() => c.assurerOngletHistorique('contenu')), 'historique_inattendu');
});
