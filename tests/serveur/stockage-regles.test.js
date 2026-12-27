// Tests des règles pures du stockage (lot-301.md § 8, test 18 ; écrit en avance par le lot 214).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const { texteDeCellule } = chargerServeur();

test('18. texteDeCellule : null, texte vide, espaces, nombre, booléen, date', () => {
  assert.equal(texteDeCellule(null), '');
  assert.equal(texteDeCellule(undefined), '');
  assert.equal(texteDeCellule(''), '');
  assert.equal(texteDeCellule('  Valeur A1  '), 'Valeur A1');
  assert.equal(texteDeCellule(37), '37');
  assert.equal(texteDeCellule(0.5), '0.5');
  assert.equal(texteDeCellule(0), '0');
  assert.equal(texteDeCellule(true), 'true');
  assert.equal(texteDeCellule(false), 'false');
  assert.equal(texteDeCellule(new Date(Date.UTC(2027, 0, 2, 3, 4, 5))), '2027-01-02T03:04:05.000Z');
});

const { indexDesColonnes, lignesEnObjets, verifierEcritureAutorisee, verifierLignesAAjouter, codeDeLErreur } = chargerServeur();

function code(fn) {
  try {
    fn();
  } catch (erreur) {
    return codeDeLErreur(erreur);
  }
  return undefined;
}

test('14. indexDesColonnes : positions, espaces ignorés, accent manquant, en-tête en double', () => {
  assert.deepEqual(indexDesColonnes(['Clé', ' Valeur ', 'Note'], ['Note', 'Clé']), [2, 0]);
  assert.deepEqual(indexDesColonnes(['Clé', ' Valeur '], ['Valeur']), [1]);
  assert.equal(code(() => indexDesColonnes(['Cle', 'Valeur'], ['Clé'])), 'colonne_introuvable');
  assert.equal(code(() => indexDesColonnes(['Clé', 'Valeur', 'Clé'], ['Clé'])), 'en_tete_en_double');
});

test('15. lignesEnObjets : numéros, valeurs sous les bons en-têtes, matrice vide', () => {
  const lignes = lignesEnObjets([' A ', 'B'], [[1, 'x'], [2, 'y']], 2);
  assert.deepEqual(lignes, [
    { numero: 2, valeurs: { A: 1, B: 'x' } },
    { numero: 3, valeurs: { A: 2, B: 'y' } },
  ]);
  assert.deepEqual(lignesEnObjets(['A'], [], 2), []);
});

test('16. verifierEcritureAutorisee : refuse le fichier de Carnet Réa seulement', () => {
  assert.equal(code(() => verifierEcritureAutorisee('id-1', 'id-1')), 'ecriture_interdite');
  assert.equal(code(() => verifierEcritureAutorisee('id-1', 'id-2')), undefined);
  assert.equal(code(() => verifierEcritureAutorisee('id-1', null)), undefined);
  assert.equal(code(() => verifierEcritureAutorisee('id-1', '')), undefined);
});

test('17. verifierLignesAAjouter : ligne trop courte, trop longue, non tableau', () => {
  assert.equal(code(() => verifierLignesAAjouter([['a']], 2)), 'ligne_invalide');
  assert.equal(code(() => verifierLignesAAjouter([['a', 'b', 'c']], 2)), 'ligne_invalide');
  assert.equal(code(() => verifierLignesAAjouter(['ab'], 2)), 'ligne_invalide');
  assert.equal(code(() => verifierLignesAAjouter('ab', 2)), 'ligne_invalide');
  assert.equal(code(() => verifierLignesAAjouter([['a', 'b'], ['c', 'd']], 2)), undefined);
});

test('lot 316. grouperEnBlocs : numéros consécutifs ensemble, liste vide, doublon refusé', () => {
  const { grouperEnBlocs } = chargerServeur();
  assert.deepEqual(grouperEnBlocs([5, 3, 4, 9]), [[3, 4, 5], [9]]);
  assert.deepEqual(grouperEnBlocs([]), []);
  assert.equal(code(() => grouperEnBlocs([3, 3])), 'ligne_invalide');
});

const { verifierMiseALaCorbeille } = chargerServeur();

test('317-18. corbeille : chaque refus, et un fichier en service refusé même dans le bon dossier', () => {
  const bon = { idFichier: 'f1', idsDesParents: ['d1'], idDossier: 'd1', dossiersPermis: ['d1', 'd2'], idsEnService: ['contenu'] };
  assert.equal(code(() => verifierMiseALaCorbeille(bon)), undefined);
  const refus = [
    { idDossier: 'd3', idsDesParents: ['d3'] }, // dossier non permis
    { idsDesParents: ['d9'] }, // rangé ailleurs
    { idsDesParents: [] },
    { idsDesParents: ['d1', 'd9'] }, // deux parents
    { idFichier: 'contenu' }, // en service
    { idDossier: null, idsDesParents: [null], dossiersPermis: [null, null] }, // aucune propriété de dossier
  ];
  for (const ecart of refus) assert.equal(code(() => verifierMiseALaCorbeille({ ...bon, ...ecart })), 'suppression_interdite', JSON.stringify(ecart));
});
