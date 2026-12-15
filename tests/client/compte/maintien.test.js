// Tests 19 et 20 du lot 303 : maintien quotidien de la session.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMaintien } from '../../../client/compte/maintien.js';
import { JETON_A, carnetReaFictif, rejetReseau } from './aide.js';

function monter({ reponses = () => ({ ok: true }), lignes = {}, maintenant = Date.parse('2026-12-12T12:00:00.000Z') } = {}) {
  const prefs = new Map(Object.entries(lignes));
  const carnet = carnetReaFictif(reponses);
  const pertes = [];
  const session = { sessionCourante: () => ({ jeton: JETON_A, compte: { id: 'compte-A' } }), perdreLaSession: () => pertes.push(1) };
  const etat = { maintenant };
  const maintien = creerMaintien({
    session, appelerCarnetRea: carnet.appeler,
    lirePreference: async (cle) => prefs.get(cle),
    ecrirePreference: async (ligne) => prefs.set(ligne.cle, ligne),
    maintenant: () => etat.maintenant,
  });
  return { maintien, carnet, prefs, pertes, etat };
}

test('19. jamais fait : appel avec le jeton ; ok : ligne écrite ; second appel le même jour : aucun appel', async () => {
  const { maintien, carnet, prefs, etat } = monter();
  await maintien.peutEtreMaintenant();
  assert.equal(carnet.requetes.length, 1);
  const { requete, options } = carnet.requetes[0];
  assert.deepEqual(requete, { a: 'sync', token: JETON_A, since: etat.maintenant, tables: [] });
  assert.equal(options.delaiMaxMs, 15000);
  assert.deepEqual(prefs.get('maintien-session'), { cle: 'maintien-session', compte: 'compte-A', le: '2026-12-12T12:00:00.000Z' });
  etat.maintenant += 3600000;
  await maintien.peutEtreMaintenant();
  assert.equal(carnet.requetes.length, 1);
  etat.maintenant += 24 * 3600000;
  await maintien.peutEtreMaintenant();
  assert.equal(carnet.requetes.length, 2);
});

test('20. ligne d\'un autre compte : appel ; auth : perte de session ; rejet réseau : rien d\'écrit, nouvel essai ; deux occasions simultanées : un seul appel', async () => {
  const autre = monter({ lignes: { 'maintien-session': { cle: 'maintien-session', compte: 'compte-B', le: '2026-12-12T11:00:00.000Z' } } });
  await autre.maintien.peutEtreMaintenant();
  assert.equal(autre.carnet.requetes.length, 1);

  const perte = monter({ reponses: () => ({ ok: false, err: 'auth' }) });
  await perte.maintien.peutEtreMaintenant();
  assert.equal(perte.pertes.length, 1);
  assert.equal(perte.prefs.size, 0);

  let coupure = true;
  const hors = monter({ reponses: () => (coupure ? rejetReseau() : { ok: true }) });
  await hors.maintien.peutEtreMaintenant();
  assert.equal(hors.prefs.size, 0);
  assert.equal(hors.pertes.length, 0);
  coupure = false;
  await hors.maintien.peutEtreMaintenant();
  assert.equal(hors.carnet.requetes.length, 2);
  assert.equal(hors.prefs.size, 1);

  const double = monter();
  await Promise.all([double.maintien.peutEtreMaintenant(), double.maintien.peutEtreMaintenant()]);
  assert.equal(double.carnet.requetes.length, 1);

  const autreReponse = monter({ reponses: () => ({ ok: false, err: 'Erreur du serveur, réessaie dans un instant.' }) });
  await autreReponse.maintien.peutEtreMaintenant();
  assert.equal(autreReponse.pertes.length, 0);
  assert.equal(autreReponse.prefs.size, 0);
});
