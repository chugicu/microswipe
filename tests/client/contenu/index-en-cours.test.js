// Test 13 du lot 202 : l'index du paquet « internes » en cours.
import test from 'node:test';
import assert from 'node:assert/strict';
import { paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { demarrerIndexEnCours, evenementsDeLIndex, indexEnCours, reinitialiserLIndexPourLesTests } from '../../../client/contenu/index-en-cours.js';

function doublure(paquetInitial = null) {
  const evenements = new EventTarget();
  const d = { paquet: paquetInitial, leve: false, evenements, lirePaquet() { if (d.leve) throw new Error('boum'); return d.paquet; }, change() { evenements.dispatchEvent(new CustomEvent('contenu-change', { detail: {} })); } };
  return d;
}

test('13. index en cours', () => {
  reinitialiserLIndexPourLesTests();
  assert.equal(indexEnCours(), null, 'avant le démarrage');
  const contenu = doublure(null);
  demarrerIndexEnCours({ contenu });
  demarrerIndexEnCours({ contenu: doublure(gelerEnProfondeur(paquetInternesFictif())) }); // un second appel ne fait rien
  assert.equal(indexEnCours(), null, 'sans paquet');
  let changements = 0;
  evenementsDeLIndex.addEventListener('index-change', () => { changements += 1; });

  const premier = gelerEnProfondeur(paquetInternesFictif());
  contenu.paquet = premier;
  contenu.change();
  const index = indexEnCours();
  assert.ok(index && index.mondes.length === 3 && index.niveauxParId.size > 0);
  assert.equal(changements, 1, 'un seul index-change');

  contenu.change(); // même paquet
  assert.equal(indexEnCours(), index, 'même objet');
  assert.equal(changements, 1);

  contenu.paquet = gelerEnProfondeur(paquetInternesFictif());
  contenu.change();
  assert.notEqual(indexEnCours(), index);
  assert.equal(changements, 2);

  contenu.leve = true;
  assert.equal(indexEnCours(), null, 'lirePaquet qui lève');
  reinitialiserLIndexPourLesTests();
});
