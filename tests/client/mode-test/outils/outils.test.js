// Tests 25 à 29 du lot 315 : déroulement des outils, bloc Admin, structure. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEXTES_DES_OUTILS as T } from '../../../../client/mode-test/outils/regles-outils.js';
import { lignesDuBlocAdmin } from '../../../../client/mode-test/regles.js';
import { attendre, monde, Q, QCU } from './aide.js';

const leurres = (valeur) => ({ 'Énoncé': QCU['Énoncé'], Leurres: valeur });

async function ouvertSur(options) {
  const m = await monde(options);
  m.outils.noterQuestion(Q);
  m.outils.ouvrir();
  return m;
}

test('25. correction avec et sans dialogue, annulation, échec puis réussite', async () => {
  let panne = false;
  const m = await ouvertSur({ repondre: (action, corps, executer) => { if (panne) throw Object.assign(new Error('r'), { code: 'reseau' }); return executer(action, corps); } });
  m.choisir('corriger');
  m.t.ecran.surEnregistrer({ 'Énoncé': 'Autre énoncé' });
  await attendre();
  assert.equal(m.t.dialogues.length, 0);
  assert.equal(m.t.appels[0].options.delaiMaxMs, 60000);
  assert.equal(m.modeTest.indexAdmin().questionsParId.get(Q)['Énoncé'], 'Autre énoncé');
  assert.deepEqual(m.t.annonces, [T.enregistre]);
  assert.equal(m.t.fiches[0].ouverte, false);

  m.outils.ouvrir();
  m.choisir('corriger');
  const saisie = { 'Énoncé': 'Autre énoncé', Leurres: 'Leurre 3' };
  m.t.ecran.surEnregistrer(saisie);
  assert.match(m.t.dialogues[0].texte, /sort du jeu/);
  m.t.dialogues[0].secondaire.surAppui();
  assert.equal(m.t.appels.length, 1);

  panne = true;
  m.t.ecran.surSaisie(saisie);
  m.t.ecran.surEnregistrer(saisie);
  m.t.dialogues[1].action.surAppui();
  m.t.dialogues[1].action.surAppui();
  await attendre();
  assert.equal(m.t.appels.length, 2);
  assert.deepEqual(m.t.erreurs, [T.erreurReseau]);
  m.t.ecran.surRetour();
  m.choisir('corriger');
  assert.deepEqual(m.t.ecran.brouillon, saisie);
  panne = false;
  m.t.ecran.surEnregistrer(saisie);
  m.t.dialogues[2].action.surAppui();
  await attendre();
  assert.equal(m.modeTest.indexAdmin().questionsParId.get(Q).Statut, 'À valider');
});

test('25 bis. une demande à la fois ; archiver puis rétablir', async () => {
  let liberer;
  const m = await ouvertSur({ repondre: (action, corps, executer) => new Promise((resolve) => { liberer = () => resolve(executer(action, corps)); }) });
  m.choisir('archiver');
  assert.equal(m.t.dialogues[0].irreversible, true);
  m.t.dialogues[0].action.surAppui();
  m.choisir('archiver');
  assert.equal(m.t.appels.length, 1);
  liberer();
  await attendre();
  assert.ok(!m.modeTest.indexAdmin().questionsParId.has(Q));
  m.outils.ouvrir();
  assert.deepEqual(m.t.ecran.outils.map((o) => o.id), ['retablir']);
  m.choisir('retablir');
  liberer();
  await attendre();
  assert.ok(m.modeTest.indexAdmin().questionsParId.has(Q));
  assert.deepEqual(m.t.annonces, [T.questionArchivee, T.questionRetablie]);
});

test('26. fiche fermée pendant l’envoi ; sortie pendant l’envoi ; brouillon', async () => {
  let liberer;
  const m = await ouvertSur({ repondre: () => new Promise((resolve) => { liberer = resolve; }) });
  m.choisir('suggerer');
  m.t.ecran.surSaisie({ message: 'Doute', reponseProposee: '' });
  m.t.ecran.surEnvoyer({ message: 'Doute', reponseProposee: '' });
  m.t.fiches[0].fermer();
  liberer({ ok: false, erreur: 'occupe' });
  await attendre();
  assert.deepEqual(m.t.annonces, [T.erreurOccupe]);
  m.outils.ouvrir();
  m.choisir('suggerer');
  assert.equal(m.t.ecran.brouillon.message, 'Doute');
  m.t.ecran.surEnvoyer({ message: 'Doute', reponseProposee: '' });
  m.outils.fermerSurLeChamp();
  liberer({ ok: true, dejaFait: false, id: 'SIG-0001' });
  await attendre();
  assert.equal(m.t.annonces.length, 1);
  m.outils.noterQuestion(Q);
  m.outils.ouvrir();
  m.choisir('suggerer');
  assert.equal(m.t.ecran.brouillon, undefined);
});

test('27. jeu fictif, questions vues sans doublon, une seule suspension', async () => {
  const fictif = await ouvertSur({ origine: 'fictif' });
  assert.equal(fictif.t.fiches.length, 0);
  const m = await monde();
  for (const id of [Q, 'Q-000002', Q]) m.outils.noterQuestion(id);
  m.outils.ouvrir();
  m.outils.ouvrir();
  assert.deepEqual(m.t.ecran.questions.map((q) => q.id), [Q, 'Q-000002']);
  assert.deepEqual([m.t.fiches.length, m.t.suspensions, m.t.reprises], [1, 1, 0]);
  m.t.fiches[0].fermer();
  assert.equal(m.t.reprises, 1);
  m.outils.oublierLaPartie();
  m.outils.ouvrir();
  assert.equal(m.t.fiches.length, 1);
});

test('28. bloc Admin : lignes touchables', () => {
  const resume = { servies: 0, prevues: 2, ecartees: [{ question: 'Q-000001', motif: 'a' }, { question: 'Q-000002', motif: 'question_absente' }] };
  const lignes = lignesDuBlocAdmin({ resume, codes: ['c'], presente: (id) => id === 'Q-000001', archivees: ['Q-000003'] });
  assert.deepEqual(lignes.map((l) => l.question), [null, 'Q-000001', null, 'Q-000003', null]);
  assert.equal(lignes[3].texte, 'Q-000003 · archivée');
});

test('29. structure', () => {
  const lire = (f) => readFileSync(new URL(`../../../../${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  for (const f of ['client/mode-test/outils/regles-outils.js', 'serveur/logique/ecriture-contenu.js']) {
    assert.ok(!/\bdocument\b|\bwindow\b|\bnavigator\b|\bDate\(|Date\.now|localStorage|SpreadsheetApp|LockService/.test(lire(f)), f);
  }
  for (const f of ['serveur/ecriture-contenu.js', 'serveur/suggestions.js', 'serveur/installation-ecriture.js']) {
    assert.ok(!/SpreadsheetApp|DriveApp|PropertiesService|CacheService/.test(lire(f)), f);
    assert.ok(!/['"`]Validé['"`]/.test(lire(f)), f);
  }
  const coquille = lire('client/coquille/sw/regles-sw.js');
  for (const f of ['regles-outils.js', 'outils.js', 'ecrans-outils.js', 'outils.css']) assert.ok(coquille.includes(`'client/mode-test/outils/${f}'`), f);
  assert.equal(/VERSION_CLIENT = (\d+)/.exec(lire('client/version.js'))[1], /VERSION_DE_LA_COQUILLE = (\d+)/.exec(lire('sw.js'))[1]);
});
