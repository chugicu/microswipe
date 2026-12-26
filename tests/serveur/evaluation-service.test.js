// Tests des actions `lireEvaluation` et `rendreEvaluation` (lot-313.md § 8.1, tests 11 à 25), données fictives et doublures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { S, monde, messageDeRendu, niveauDeTest, composition, PAQUET } from './aide-evaluation.js';

const {
  traiterLectureDEvaluation, traiterRenduDEvaluation, traiterSynchronisation, codeDeLErreur, lireEtatSuivi,
  creerErreur, EN_TETE_REPONSES,
} = S;
const { creerTraitementProgression } = createRequire(import.meta.url)('../../serveur/progression.js');

const code = (fn) => { try { fn(); } catch (e) { return codeDeLErreur(e); } return null; };
const lire = (m) => traiterLectureDEvaluation({ action: 'lireEvaluation' }, 'compte-A', m.dependances);
const rendre = (m, message) => traiterRenduDEvaluation(message, 'compte-A', m.dependances);
const col = (ligne, nom) => ligne[EN_TETE_REPONSES.indexOf(nom)];
const evaluations = (m) => lireEtatSuivi(m.etat.suivi['compte-A']).evaluations;
const IDS = PAQUET.questions.map((x) => x.ID);

function faitLePreTest(m) {
  return rendre(m, messageDeRendu('pré-test', 'pabcdefgh1'));
}

test('11. lireEvaluation, pré-test', () => {
  const m = monde();
  const r = lire(m);
  assert.equal(r.ok, true);
  assert.equal(r.test.mode, 'pré-test');
  assert.equal(r.test.bloquant, true);
  assert.equal(r.test.cloture, null);
  assert.equal(r.test.versionContenu, 37);
  assert.deepEqual(r.test.questions, IDS);
  assert.equal(r.test.niveau.ID, 'NIV-0900');
  const texte = JSON.stringify(r);
  for (const interdit of ['attendu', 'Réponse propre', 'ecartees', 'preparees']) assert.ok(!texte.includes(interdit), interdit);
});

test('12. senior : non_concerne ; rôle lu seulement quand un test est possible', () => {
  const senior = monde();
  senior.etat.interne = false;
  assert.deepEqual(lire(senior), { ok: true, test: null, raison: 'non_concerne' });
  assert.equal(senior.etat.lecturesDuRole, 1);

  const m = monde();
  faitLePreTest(m);
  m.etat.lecturesDuRole = 0;
  assert.equal(lire(m).raison, 'rien');
  assert.equal(m.etat.lecturesDuRole, 0);
});

test('13. post-test : questions et niveau du pré-test, même archivé', () => {
  const m = monde();
  faitLePreTest(m);
  m.etat.niveaux = [niveauDeTest('NIV-0900', { 'Archivé le': '2027-01-01' }), niveauDeTest('NIV-0901')];
  m.etat.composition = composition('NIV-0901', ['Q-000001']);
  m.etat.instant = '2027-04-10T12:00:00.000Z';
  const r = lire(m);
  assert.equal(r.test.mode, 'post-test');
  assert.equal(r.test.niveau.ID, 'NIV-0900');
  assert.deepEqual(r.test.questions, IDS);
  assert.equal(r.test.bloquant, false);
  assert.equal(r.test.cloture, '2027-04-20');
});

test('14. Suivi ou Profils suffit : jamais un second pré-test', () => {
  const profilsSeul = monde();
  profilsSeul.etat.profils[0].valeurs['Pré-test le'] = '2026-11-03T12:00:00.000Z';
  assert.equal(lire(profilsSeul).raison, 'rien');

  const suiviSeul = monde();
  faitLePreTest(suiviSeul);
  suiviSeul.etat.profils[0].valeurs['Pré-test le'] = '';
  assert.equal(lire(suiviSeul).raison, 'rien');
});

test('15. erreurs et réglages illisibles', () => {
  const sansAccord = monde();
  sansAccord.etat.profils[0].valeurs['Consentement le'] = '';
  assert.equal(code(() => lire(sansAccord)), 'consentement_absent');
  const sansLigne = monde();
  sansLigne.etat.profils = [];
  assert.equal(code(() => lire(sansLigne)), 'consentement_absent');
  const double = monde();
  double.etat.profils.push({ numero: 3, valeurs: { ...double.etat.profils[0].valeurs } });
  assert.equal(code(() => lire(double)), 'profil_en_double');
  const panne = monde({ estInterne: () => { throw new Error('indisponible'); } });
  assert.equal(code(() => lire(panne)), 'comptes_indisponibles');

  const m = monde();
  faitLePreTest(m);
  m.etat.instant = '2027-04-10T12:00:00.000Z';
  m.etat.reglages = {};
  assert.deepEqual(lire(m), { ok: true, test: null, raison: 'rien' });
  assert.ok(m.etat.erreurs.some((e) => e.code === 'reglages_de_l_evaluation_invalides'));
  const sansPre = monde();
  sansPre.etat.reglages = {};
  assert.equal(lire(sansPre).test.mode, 'pré-test');

  const aucun = monde();
  aucun.etat.niveaux = [];
  assert.equal(lire(aucun).raison, 'aucun_test');
  const deux = monde();
  deux.etat.niveaux.push(niveauDeTest('NIV-0901'));
  assert.equal(lire(deux).raison, 'aucun_test');
  assert.ok(deux.etat.erreurs.some((e) => e.code === 'plusieurs_tests'));
});

test('16. écartées journalisées : identifiant et motif seulement', () => {
  const m = monde();
  m.etat.paquet = { ...PAQUET, questions: PAQUET.questions.map((x) => (x.ID === 'Q-000002' ? { ...x, 'Simplifiée': 'oui' } : x)) };
  const r = lire(m);
  assert.deepEqual(r.test.questions, ['Q-000001', 'Q-000003', 'Q-000004']);
  assert.deepEqual(m.etat.erreurs, [{ contexte: 'evaluation:ecartees Q-000002=question_simplifiee', code: 'questions_ecartees' }]);
});

test('17. rendu : journal corrigé par le serveur ; seuls Suivi et Profils écrits', () => {
  const m = monde();
  const message = messageDeRendu('pré-test', 'pabcdefgh1');
  message.reponses[0] = { ...message.reponses[0], reponse: 'faux', resultat: 1 };
  const r = rendre(m, message);
  assert.deepEqual(r, { ok: true, recuLe: m.etat.instant, bilan: null });
  assert.equal(m.etat.journal.length, 4);
  m.etat.journal.forEach((l, i) => {
    assert.equal(l.length, 16);
    assert.equal(col(l, 'ID'), `pabcdefgh1-00000${i + 1}`);
    assert.equal(col(l, 'Mode'), 'pré-test');
    assert.equal(col(l, 'Niveau'), 'NIV-0900');
    assert.equal(col(l, 'Questions de la partie'), 4);
    assert.equal(col(l, 'Re-test'), 'non');
    assert.equal(col(l, 'Certitude'), '');
  });
  assert.deepEqual(m.etat.journal.map((l) => col(l, 'Résultat')), [0, 1, 1, 1]);
  assert.deepEqual(m.etat.cellules, [{ numero: 2, colonne: 'Pré-test le', valeur: m.etat.instant }]);
  assert.deepEqual(evaluations(m).pre.questions, [1, 2, 3, 4]);
  assert.deepEqual(evaluations(m).pre.resultats, [0, 1, 1, 1]);
  assert.equal(m.etat.lecturesDuRole, 1);
  assert.equal(m.etat.lecturesDuPaquet, 1);
});

test('18. renvoi après coupure : même réponse, rien de plus', () => {
  const m = monde();
  const premiere = faitLePreTest(m);
  m.etat.instant = '2026-11-03T13:00:00.000Z';
  const seconde = faitLePreTest(m);
  assert.deepEqual(seconde, premiere);
  assert.equal(m.etat.journal.length, 4);
  assert.equal(m.etat.cellules.length, 1);
});

test('19. second pré-test d’une autre partie : refusé, rien d’écrit', () => {
  const m = monde();
  faitLePreTest(m);
  const avant = JSON.stringify([m.etat.journal, m.etat.suivi, m.etat.cellules]);
  assert.equal(code(() => rendre(m, messageDeRendu('pré-test', 'pzzzzzzzz2'))), 'evaluation_deja_rendue');
  assert.equal(JSON.stringify([m.etat.journal, m.etat.suivi, m.etat.cellules]), avant);
});

test('20. evaluation_changee ; une question écartée compte comme traitée', () => {
  for (const message of [
    messageDeRendu('pré-test', 'pabcdefgh1', IDS.slice(0, 3)),
    messageDeRendu('pré-test', 'pabcdefgh1', IDS, { ecartees: [{ question: 'Q-000009', motif: 'enonce_vide' }] }),
    messageDeRendu('pré-test', 'pabcdefgh1', IDS, { niveau: 'NIV-0901' }),
  ]) {
    const m = monde();
    assert.equal(code(() => rendre(m, message)), 'evaluation_changee');
    assert.equal(m.etat.journal.length, 0);
    assert.deepEqual(m.etat.suivi, {});
  }
  const m = monde();
  const r = rendre(m, messageDeRendu('pré-test', 'pabcdefgh1', IDS.slice(0, 3), { ecartees: [{ question: 'Q-000004', motif: 'enonce_vide' }] }));
  assert.equal(r.ok, true);
  assert.equal(m.etat.journal.length, 3);
});

test('21. la file de la synchronisation n’est pas gênée', () => {
  const m = monde();
  faitLePreTest(m);
  assert.deepEqual(lireEtatSuivi(m.etat.suivi['compte-A']).installations, {});
  const element = (n) => ({
    type: 'reponse', id: `k3f9x2ab7q-${String(n).padStart(6, '0')}`, question: 'Q-000001', mode: 'entraînement', niveau: '',
    partie: 'pabcde1234', questionsDeLaPartie: null, resultat: 1, reponseDonnee: 'Réponse A', temps: 1200,
    certitude: '', reTest: false, dateTelephone: '2027-01-12T14:03:20.000Z', versionContenu: 37, reponsesProposees: 2,
  });
  const reponse = traiterSynchronisation(
    { session: 's', installation: 'k3f9x2ab7q', elements: [5, 6, 7, 8, 9, 10].map(element) },
    {
      ...m.dependances,
      verifierSession: () => 'compte-A',
      lireVersionContenu: () => 37,
      lireQuestionsConnues: () => new Set(IDS),
      lireEloOfficiel: () => null,
      lireEtatDeLInterne: () => ({ progression: [], rencontres: [] }),
    },
  );
  assert.deepEqual(reponse.resultats.map((r) => r.statut), Array(6).fill('accepte'));
});

test('22. traitements dérivés : réponses dans l’ordre ; un échec ne bloque rien ; progression intacte', () => {
  const vus = [];
  const m = monde();
  m.etat.traitements = [
    { nom: 'espion', appliquer: (c) => { vus.push(...c.reponses.map((r) => [r.question, r.mode])); return { ...c.etatSuivi, espion: 1 }; } },
    { nom: 'casse', appliquer: () => { throw new Error('boum'); } },
  ];
  assert.equal(faitLePreTest(m).ok, true);
  assert.deepEqual(vus, IDS.map((id) => [id, 'pré-test']));
  assert.equal(lireEtatSuivi(m.etat.suivi['compte-A']).espion, 1);
  assert.equal(m.etat.cellules.length, 1);

  const appels = [];
  const p = monde();
  p.etat.traitements = [creerTraitementProgression(new Proxy({}, { get: (_, nom) => () => appels.push(nom) }))];
  assert.equal(faitLePreTest(p).ok, true);
  assert.deepEqual(appels, []);
  const etat = lireEtatSuivi(p.etat.suivi['compte-A']);
  assert.deepEqual(Object.keys(etat).sort(), ['evaluations', 'installations', 'v']);
});

test('23. mode test : synchroniser refuse toujours ; rendreEvaluation refuse « test »', () => {
  const m = monde();
  for (const [mode, motif] of [['test', 'mode_test'], ['pré-test', 'mode_non_ouvert'], ['post-test', 'mode_non_ouvert']]) {
    assert.equal(S.validerReponse({ type: 'reponse', mode }, new Set()).motif, motif);
  }
  assert.equal(code(() => rendre(m, messageDeRendu('test', 'pabcdefgh1'))), 'message_invalide');
  const invalides = [
    { partie: 'x' }, { niveau: 'x' }, { versionContenu: -1 }, { reponses: [] }, { ecartees: null },
  ];
  for (const extra of invalides) {
    assert.equal(code(() => rendre(m, messageDeRendu('pré-test', 'pabcdefgh1', IDS, extra))), 'message_invalide', JSON.stringify(extra));
  }
  const double = messageDeRendu('pré-test', 'pabcdefgh1', ['Q-000001', 'Q-000001']);
  assert.equal(code(() => rendre(m, double)), 'message_invalide');
  const temps = messageDeRendu('pré-test', 'pabcdefgh1');
  temps.reponses[0].temps = -1;
  assert.equal(code(() => rendre(m, temps)), 'message_invalide');
  const forme = messageDeRendu('pré-test', 'pabcdefgh1');
  forme.reponses[3].reponse = 'une seule';
  assert.equal(code(() => rendre(m, forme)), 'message_invalide');
  assert.equal(m.etat.journal.length, 0);
});

test('24. échec du journal : rien d’autre ; échec de Suivi après le journal : ok', () => {
  for (const [erreur, attendu] of [[new Error('x'), 'ecriture_impossible'], [creerErreur('journal_introuvable'), 'journal_introuvable']]) {
    const m = monde({ ajouterAuJournal: () => { throw erreur; } });
    assert.equal(code(() => faitLePreTest(m)), attendu);
    assert.deepEqual(m.etat.suivi, {});
    assert.equal(m.etat.cellules.length, 0);
  }
  const m = monde({ ecrireSuivi: () => { throw new Error('x'); } });
  assert.equal(faitLePreTest(m).ok, true);
  assert.equal(m.etat.journal.length, 4);
  assert.equal(m.etat.cellules.length, 1);
});

test('25. bilan du post-test ; second post-test ajouté', () => {
  const m = monde();
  m.etat.instant = '2027-04-05T12:00:00.000Z';
  const pre = messageDeRendu('pré-test', 'pabcdefgh1');
  pre.reponses[0].reponse = 'faux';
  pre.reponses[1].reponse = 'faux';
  assert.equal(rendre(m, pre).bilan, null);
  m.etat.instant = '2027-04-10T12:00:00.000Z';
  assert.deepEqual(rendre(m, messageDeRendu('post-test', 'ppost00001')).bilan, { avant: 0.5, apres: 1 });
  m.etat.instant = '2027-10-10T12:00:00.000Z';
  assert.equal(rendre(m, messageDeRendu('post-test', 'ppost00002')).ok, true);
  assert.equal(evaluations(m).posts.length, 2);
  assert.equal(m.etat.profils[0].valeurs['Post-test le'], '2027-10-10T12:00:00.000Z');
});
