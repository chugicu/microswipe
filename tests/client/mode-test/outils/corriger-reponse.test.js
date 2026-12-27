// Test 25 du lot 316 : déroulement de l’outil « Corriger la réponse », avec des doublures. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registreDesMecaniques } from '../../../../client/jeu/ecran/mecaniques.js';
import { TEXTES_DES_OUTILS as T } from '../../../../client/mode-test/outils/regles-outils.js';
import { attendre, monde, serveurDeValidation } from './aide.js';

async function ouvrir(id, repondre) {
  const m = await monde({ serveur: serveurDeValidation(), registre: registreDesMecaniques, repondre });
  m.outils.noterQuestion(id);
  m.outils.ouvrir();
  m.choisir('corrigerReponse');
  return m;
}

test('25. annulation sans appel ; nombre envoyé égal au nombre annoncé ; un seul événement, puis « Valider »', async () => {
  const m = await ouvrir('Q-000001');
  let evenements = 0;
  m.modeTest.evenements.addEventListener('contenu-de-test-change', () => { evenements += 1; });
  assert.equal(m.t.ecran.actuelle, 'Valeur A1');
  assert.deepEqual(m.t.ecran.controler('Valeur A1'), { valide: false, inconnue: false });
  assert.deepEqual(m.t.ecran.controler('  '), { valide: false, inconnue: false });
  assert.deepEqual(m.t.ecran.controler('Valeur neuve'), { valide: true, inconnue: true });
  m.t.ecran.surEnregistrer('Valeur A2');
  m.t.dialogues[0].secondaire.surAppui();
  assert.equal(m.t.appels.length, 0);

  m.t.ecran.surEnregistrer('Valeur A2');
  const annonce = Number(/touche (\d+)/.exec(m.t.dialogues[1].texte)[1]);
  m.t.dialogues[1].action.surAppui();
  await attendre();
  assert.equal(m.t.appels[0].corps.nombre, annonce);
  assert.equal(m.t.appels[0].action, 'corrigerReponse');
  assert.equal(m.t.ecran.nom, 'valider');
  assert.equal(m.t.fiches[0].ouverte, true);
  assert.deepEqual(m.t.annonces, [T.enregistre]);
  assert.equal(m.modeTest.indexAdmin().faitsParCle.get('Faits_fictifs:FF-01')[0]['Colonne A'], 'Valeur A2');
  assert.equal(evenements, 1);
});

test('25 bis. échec : la saisie est gardée ; plusieurs faits : le fait se choisit d’abord', async () => {
  const m = await ouvrir('Q-000001', () => { throw Object.assign(new Error('r'), { code: 'reseau' }); });
  m.t.ecran.surSaisie({ choix: 'autre', autre: 'Valeur neuve' });
  m.t.ecran.surEnregistrer('Valeur neuve');
  m.t.dialogues[0].action.surAppui();
  await attendre();
  assert.deepEqual(m.t.erreurs, [T.erreurReseau]);
  m.t.ecran.surRetour();
  m.choisir('corrigerReponse');
  assert.deepEqual(m.t.ecran.brouillon, { fait: 0, choix: 'autre', autre: 'Valeur neuve' });

  const tri = await ouvrir('Q-000009');
  assert.equal(tri.t.ecran.faits.length, 2);
  tri.t.ecran.surFait(1);
  assert.equal(tri.t.ecran.rang, 1);
  assert.equal(tri.t.ecran.actuelle, 'Valeur A2');
});

test('25 ter. après une correction, les questions touchées se valident à la suite, même jamais vues', async () => {
  const m = await ouvrir('Q-000001');
  m.t.ecran.surEnregistrer('Valeur A2');
  m.t.dialogues[0].action.surAppui();
  await attendre();
  assert.ok(m.t.ecran.entete.startsWith('Q-000001'), 'la question corrigée d’abord');
  const validees = [];
  while (m.t.fiches[0].ouverte && validees.length < 10) {
    validees.push(m.t.ecran.entete.slice(0, 8));
    m.t.ecran.surValider();
    await attendre();
  }
  assert.ok(validees.includes('Q-000002'), 'jamais vue, mais touchée');
  assert.equal(new Set(validees).size, validees.length);
  for (const id of validees) assert.equal(m.modeTest.indexAdmin().questionsParId.get(id).Statut, 'Validé');
  assert.equal(m.t.annonces.at(-1), T.toutValide);
});
