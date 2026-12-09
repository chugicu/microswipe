// Tests 31 à 33 du lot 208 : ce que la partie débloque. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTES_DE_LA_PROGRESSION, calculerEtatDeLaCarte, ceQueLaPartieDebloque, texteDuDeblocage } from '../../../client/progression/regles.js';
import { cheminFictif, ligne, lignes } from './chemin-fictif.js';

const chemin = cheminFictif();
const etat = (...liste) => calculerEtatDeLaCarte(chemin, lignes(...liste));
const niv = (id, etoiles = 1) => ligne(id, { etoiles });
const deA = (etoiles) => ['NIV-A1', 'NIV-A2', 'NIV-A4'].map((id) => niv(id, etoiles));

test('31. ceQueLaPartieDebloque : les exemples du § 6.7', () => {
  assert.equal(ceQueLaPartieDebloque(etat(), etat(niv('NIV-A1')), 'NIV-A1'), 'niveau');
  assert.equal(ceQueLaPartieDebloque(etat(niv('NIV-A1')), etat(niv('NIV-A1')), 'NIV-A1'), null);
  assert.equal(ceQueLaPartieDebloque(etat(niv('NIV-A1', 2), niv('NIV-A2', 2)), etat(...deA(2)), 'NIV-A4'), 'boss');
  // un niveau déjà réussi rejoué fait passer les étoiles au nombre requis
  assert.equal(ceQueLaPartieDebloque(etat(...deA(1)), etat(niv('NIV-A1', 3), niv('NIV-A2', 3), niv('NIV-A4', 1)), 'NIV-A1'), 'boss');
  assert.equal(ceQueLaPartieDebloque(etat(...deA(2)), etat(...deA(2), ligne('NIV-AB')), 'NIV-AB'), 'monde');
  assert.equal(ceQueLaPartieDebloque(etat(...deA(2), ligne('NIV-AB')), etat(...deA(2), ligne('NIV-AB', { reussites: 2 })), 'NIV-AB'), null);
  const tout = ['NIV-C1', 'NIV-CB'];
  const avant = etat(...deA(2), ligne('NIV-AB'), ...['NIV-B1', 'NIV-B2'].map((id) => niv(id, 2)), ligne('NIV-BB'), niv(tout[0]));
  assert.equal(ceQueLaPartieDebloque(avant, etat(...deA(2), ligne('NIV-AB'), ...['NIV-B1', 'NIV-B2'].map((id) => niv(id, 2)), ligne('NIV-BB'), niv(tout[0]), ligne(tout[1])), tout[1]), null);
  assert.equal(ceQueLaPartieDebloque(etat(niv('NIV-A1')), etat(niv('NIV-A1')), 'NIV-ZZZ'), null);
  assert.equal(ceQueLaPartieDebloque(etat(), etat(ligne('NIV-A1', { etoiles: 0, reussites: 0, tentatives: 1 })), 'NIV-A1'), null);
});

test('32. priorité et états absents', () => {
  const avant = etat(...deA(2));
  const apres = etat(...deA(2), ligne('NIV-AB'));
  assert.equal(ceQueLaPartieDebloque(avant, apres, 'NIV-AB'), 'monde');
  assert.equal(ceQueLaPartieDebloque({ mondes: [], totalEtoiles: 0, niveauCourant: null }, apres, 'NIV-AB'), 'monde');
  assert.equal(ceQueLaPartieDebloque(null, apres, 'NIV-AB'), 'monde');
  // un niveau d'un autre monde qui s'ouvre ne compte pas
  assert.equal(ceQueLaPartieDebloque(etat(), etat(niv('NIV-A1')), 'NIV-B1'), null);
});

test('33. textes', () => {
  assert.ok(Object.isFrozen(TEXTES_DE_LA_PROGRESSION));
  assert.deepEqual({ ...TEXTES_DE_LA_PROGRESSION }, { niveau: 'Niveau suivant débloqué', boss: 'Boss débloqué', monde: 'Monde suivant débloqué' });
  assert.equal(texteDuDeblocage('boss'), 'Boss débloqué');
  assert.equal(texteDuDeblocage(null), null);
  assert.equal(texteDuDeblocage('toString'), null);
});
