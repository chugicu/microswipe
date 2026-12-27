// Test 24 du lot 316 : déroulement de l’outil « Valider », avec des doublures. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registreDesMecaniques } from '../../../../client/jeu/ecran/mecaniques.js';
import { TEXTES_DES_OUTILS as T } from '../../../../client/mode-test/outils/regles-outils.js';
import { attendre, monde, serveurDeValidation } from './aide.js';

// Trois questions vues, toutes à valider. `liberer(rang, panne)` répond à la demande de ce rang.
async function ouvrirValider({ vues = ['Q-000002', 'Q-000003', 'Q-000005'], seule = null, serveur = serveurDeValidation() } = {}) {
  const attentes = [];
  const m = await monde({
    serveur,
    registre: registreDesMecaniques,
    repondre: (action, corps, executer) => new Promise((resolve, reject) => {
      attentes.push((panne) => (panne ? reject(Object.assign(new Error('r'), { code: 'reseau' })) : resolve(executer(action, corps))));
    }),
  });
  vues.forEach((id) => m.outils.noterQuestion(id));
  if (seule) m.outils.ouvrir({ question: seule });
  else m.outils.ouvrir();
  if (!seule) m.t.ecran.surChoix(vues[0]);
  m.choisir('valider');
  const liberer = async (rang, panne = false) => {
    attentes[rang](panne);
    await attendre();
  };
  const questions = () => m.t.appels.map((a) => a.corps.question);
  return { ...m, liberer, questions };
}

test('24. la suivante pendant l’envoi ; un seul appui retenu ; dernière question puis « Plus rien à valider »', async () => {
  const m = await ouvrirValider();
  assert.equal(m.t.ecran.entete, 'Q-000002 · encore 3 à valider');
  m.t.ecran.surValider();
  assert.deepEqual(m.questions(), ['Q-000002']);
  assert.ok(m.t.ecran.entete.startsWith('Q-000003'));
  m.t.ecran.surValider();
  m.t.ecran.surValider();
  assert.equal(m.t.ecran.enAttente, true);
  assert.deepEqual(m.questions(), ['Q-000002']);
  await m.liberer(0);
  assert.deepEqual(m.questions(), ['Q-000002', 'Q-000003']);
  assert.ok(m.t.ecran.entete.startsWith('Q-000005'), 'l’appui retenu est parti : écran suivant');
  m.t.ecran.surValider();
  await m.liberer(1);
  assert.deepEqual(m.questions(), ['Q-000002', 'Q-000003', 'Q-000005']);
  assert.equal(m.t.ecran.enAttente, true);
  assert.equal(m.t.fiches[0].ouverte, true);
  await m.liberer(2);
  assert.equal(m.t.fiches[0].ouverte, false);
  assert.deepEqual(m.t.annonces, [T.toutValide]);
  for (const id of m.questions()) assert.equal(m.modeTest.indexAdmin().questionsParId.get(id).Statut, 'Validé');
});

test('24 bis. réussite : ligne « validée » ; échec : encadré, question à refaire, appui retenu oublié', async () => {
  const m = await ouvrirValider();
  m.t.ecran.surValider();
  await m.liberer(0);
  assert.equal(m.t.ecran.confirmation, 'Q-000002 validée');
  assert.equal(m.t.ecran.entete, 'Q-000003 · encore 2 à valider');
  m.t.ecran.surValider();
  m.t.ecran.surValider();
  await m.liberer(1, true);
  assert.match(m.t.ecran.echec, /Q-000003/);
  assert.equal(m.t.ecran.enAttente, false);
  assert.equal(m.t.appels.length, 2, 'l’appui retenu est oublié');
  assert.equal(m.modeTest.indexAdmin().questionsParId.get('Q-000003').Statut, 'Validé');
});

test('24 ter. écran redessiné si ce qu’il montre a changé', async () => {
  const serveur = serveurDeValidation({ questions: { 'Q-000005': { 'Énoncé': 'Énoncé fictif' } } });
  const m = await ouvrirValider({ serveur });
  m.t.ecran.surValider();
  // Le fait de l'écran en cours change dans la copie avant la réponse.
  const index = m.modeTest.indexAdmin();
  const fait = index.faitsParCle.get('Faits_fictifs:FF-03')[0];
  m.modeTest.appliquerModifications({ faits: [{ onglet: 'Faits_fictifs', ligne: { ...fait, 'Colonne A': 'Valeur A1' } }] });
  const avant = m.t.ecran;
  await m.liberer(0);
  assert.notEqual(m.t.ecran, avant);
  assert.equal(m.t.ecran.confirmation, 'Q-000002 validée');
});

test('24 quater. « Passer », ouverture depuis la fiche, fiche fermée et sortie pendant l’envoi', async () => {
  const passe = await ouvrirValider();
  passe.t.ecran.surPasser();
  assert.ok(passe.t.ecran.entete.startsWith('Q-000003'));
  assert.equal(passe.t.appels.length, 0);

  const seule = await ouvrirValider({ vues: [], seule: 'Q-000002' });
  seule.t.ecran.surValider();
  await seule.liberer(0);
  assert.equal(seule.t.fiches[0].ouverte, false);
  assert.deepEqual(seule.t.annonces, ['Q-000002 validée']);

  const fermee = await ouvrirValider();
  fermee.t.ecran.surValider();
  fermee.t.fiches[0].fermer();
  await fermee.liberer(0);
  assert.deepEqual(fermee.t.annonces, ['Q-000002 validée']);

  const sortie = await ouvrirValider();
  sortie.t.ecran.surValider();
  sortie.outils.fermerSurLeChamp();
  await sortie.liberer(0);
  assert.deepEqual(sortie.t.annonces, []);
});
