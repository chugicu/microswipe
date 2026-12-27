// Déroulé des sauvegardes et de la restauration (lot-317.md § 8.1, tests 10 à 17), sur un faux Drive en mémoire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { S, DONNEES, code, monde, noms } from './aide-sauvegardes.js';

const operations = (m, nom) => m.appels.filter((a) => a[0] === nom);
const etat = (m) => JSON.parse(m.proprietes.SAUVEGARDES_ETAT);

test('10. nuit normale : ordre des copies, un verrou par fichier, mesure sous le verrou, état en dernier', () => {
  const m = monde();
  const { bilan, erreurs } = S.faireLesSauvegardes(m.d);
  assert.deepEqual(erreurs, []);
  assert.deepEqual(bilan.map((b) => [b.famille, b.resultat]), [['Contenu', 'copie'], ['Joueurs', 'copie'], ['Journal 2027', 'copie'], ['Proprietes', 'copie']]);
  assert.deepEqual(operations(m, 'copierVersSauvegardes').map((a) => a[1]), ['contenu', 'joueurs', 'journal-2027']);
  assert.equal(operations(m, 'sousVerrou').length, 3);
  for (const id of ['contenu', 'joueurs', 'journal-2027']) assert.equal(operations(m, 'mesurerClasseur').find((a) => a[1] === id)[2], true, id);
  assert.equal(m.appels.at(-1)[0], 'ecrireEtat');
  assert.deepEqual(etat(m), { tentee: m.etat.maintenant, reussie: m.etat.maintenant, erreurs: [] });
  assert.deepEqual(noms(m), ['Contenu 2027-04-18 03h14', 'Joueurs 2027-04-18 03h14', 'Journal 2027 2027-04-18 03h14', 'Proprietes 2027-04-18 03h14']);
});

test('11. seconde nuit sans changement : inchange partout, aucune copie, réussie avancée', () => {
  const m = monde();
  S.faireLesSauvegardes(m.d);
  m.etat.maintenant = '2027-04-19T07:14:00.000Z';
  m.appels.length = 0;
  const { bilan } = S.faireLesSauvegardes(m.d);
  assert.ok(bilan.every((b) => b.resultat === 'inchange'));
  assert.equal(operations(m, 'copierVersSauvegardes').length + operations(m, 'creerTexteDeSauvegarde').length, 0);
  assert.equal(etat(m).reussie, '2027-04-19T07:14:00.000Z');
});

test('12. un fichier en panne : les autres copiés, aucun ménage, réussie inchangée, sans identifiant', () => {
  const m = monde();
  S.faireLesSauvegardes(m.d);
  const avant = etat(m).reussie;
  m.etat.maintenant = '2027-06-19T07:14:00.000Z';
  m.fichiers.get('joueurs').modifieLe = m.etat.maintenant;
  m.pannes.add('copierVersSauvegardes:contenu');
  m.fichiers.get('contenu').modifieLe = m.etat.maintenant;
  m.appels.length = 0;
  const { bilan, erreurs } = S.faireLesSauvegardes(m.d);
  assert.deepEqual(erreurs, [{ famille: 'Contenu', code: 'copie_impossible' }]);
  assert.equal(bilan.find((b) => b.famille === 'Joueurs').resultat, 'copie');
  assert.equal(operations(m, 'mettreALaCorbeille').length, 0);
  assert.equal(etat(m).reussie, avant);
  assert.ok(!/"contenu"|"joueurs"|journal-/.test(JSON.stringify(etat(m))));
});

test('13. copie différente : à la corbeille ; temps dépassé : fichiers suivants non commencés', () => {
  const m = monde();
  const copier = m.d.copierVersSauvegardes;
  m.d.copierVersSauvegardes = (id, nom) => {
    const idCopie = copier(id, nom);
    if (id === 'contenu') m.fichiers.get(idCopie).mesures = [['Onglet fictif', 2, 2]];
    return idCopie;
  };
  const premier = S.faireLesSauvegardes(m.d);
  assert.deepEqual(premier.erreurs, [{ famille: 'Contenu', code: 'copie_differente' }]);
  assert.ok(!noms(m).some((n) => n.startsWith('Contenu ')));

  const lent = monde();
  const copierLent = lent.d.copierVersSauvegardes;
  lent.d.copierVersSauvegardes = (id, nom) => {
    lent.etat.ecoule += S.DUREE_MAX_SAUVEGARDE_MS + 1;
    return copierLent(id, nom);
  };
  const { bilan } = S.faireLesSauvegardes(lent.d);
  assert.deepEqual(bilan.map((b) => b.code ?? b.resultat), ['copie', 'sauvegarde_trop_longue', 'sauvegarde_trop_longue', 'sauvegarde_trop_longue']);
  assert.equal(operations(lent, 'copierVersSauvegardes').length, 1);
});

test('14. dossier introuvable : état écrit, rien créé ; ménage en échec : réussie avancée et une erreur', () => {
  const m = monde();
  m.d.listerSauvegardes = () => { throw S.creerErreur('dossier_introuvable'); };
  const { erreurs } = S.faireLesSauvegardes(m.d);
  assert.deepEqual(erreurs, [{ famille: 'Dossier', code: 'dossier_introuvable' }]);
  assert.deepEqual(etat(m).erreurs, erreurs);
  assert.equal(operations(m, 'copierVersSauvegardes').length, 0);

  const n = monde();
  n.ajouter('vieille-1', { nom: 'Contenu 2020-01-05 03h00', dossier: 'dossier-sauvegardes' });
  n.ajouter('vieille-2', { nom: 'Contenu 2020-01-06 03h00', dossier: 'dossier-sauvegardes' });
  n.pannes.add('mettreALaCorbeille');
  const menage = S.faireLesSauvegardes(n.d);
  assert.deepEqual(menage.erreurs, [{ famille: 'Menage', code: 'menage_impossible' }]);
  assert.equal(etat(n).reussie, n.etat.maintenant);
});

// Une nuit sauvegardée, puis le fichier en service change : on demande la copie de la nuit.
function apresUneNuit(famille) {
  const m = monde();
  S.faireLesSauvegardes(m.d);
  m.etat.maintenant = '2027-04-18T14:02:00.000Z';
  m.proprietes.RESTAURATION_DEMANDEE = famille + ' 2027-04-18 03h14';
  return m;
}
const laCopie = (m, famille) => [...m.fichiers.values()].find((f) => f.nom === famille + ' 2027-04-18 03h14');

test('15. restauration du Contenu : version au-dessus des trois, numéros retenus, rien de modifié', () => {
  const m = apresUneNuit('Contenu');
  Object.assign(m.fichiers.get('contenu'), { version: 9, identifiants: { Questions: ['Q-000012'], Niveaux: ['NIV-0005'] } });
  m.proprietes.PAQUETS_VERSION = '8';
  const source = structuredClone(laCopie(m, 'Contenu'));
  const ancien = structuredClone(m.fichiers.get('contenu'));
  m.appels.length = 0;
  assert.deepEqual(S.restaurerUneSauvegarde(m.d), { famille: 'Contenu', version: 10 });
  const id = m.proprietes.ID_CONTENU;
  assert.notEqual(id, 'contenu');
  assert.equal(m.fichiers.get(id).version, 10);
  assert.equal(m.fichiers.get(id).nom, 'Microbio – test – Contenu');
  assert.equal(m.fichiers.get(id).dossier, DONNEES);
  assert.deepEqual(JSON.parse(m.proprietes.NUMEROS_DEJA_DONNES), { Questions: 12, Niveaux: 5 });
  assert.deepEqual(laCopie(m, 'Contenu'), source);
  assert.deepEqual(m.fichiers.get('contenu'), { ...ancien, nom: 'Microbio – test – Contenu (remplace le 2027-04-18 10h02)' });
  const rang = (nom) => m.appels.map((a) => a[0]).lastIndexOf(nom);
  assert.ok(rang('ecrirePropriete') > rang('lireVersionDuFichier'));
  assert.equal(operations(m, 'ecrirePropriete').length, 1);
  assert.equal('RESTAURATION_DEMANDEE' in m.proprietes, false);
});

test('16. Joueurs et Journal : note de recalcul ; fichier disparu ; refus sans écriture', () => {
  for (const [famille, propriete] of [['Joueurs', 'ID_JOUEURS'], ['Journal 2027', 'JOURNAL_2027']]) {
    const m = apresUneNuit(famille);
    const avant = m.proprietes[propriete];
    m.fichiers.delete(avant);
    assert.deepEqual(S.restaurerUneSauvegarde(m.d), { famille, version: null });
    assert.notEqual(m.proprietes[propriete], avant);
    assert.equal(m.proprietes.PROGRESSION_A_RECALCULER, 'restauration;2027-04-18T14:02:00.000Z');
    assert.deepEqual(m.erreurs, ['restauration:renommage']);
  }

  const contenuDisparu = apresUneNuit('Contenu');
  contenuDisparu.fichiers.delete('contenu');
  assert.equal(S.restaurerUneSauvegarde(contenuDisparu.d).version, 8);
  assert.equal('NUMEROS_DEJA_DONNES' in contenuDisparu.proprietes, false);

  const refus = [
    ['import_en_cours', (m) => { m.proprietes.IMPORT_ETAT = 'en_application'; }],
    ['sauvegarde_introuvable', (m) => { m.proprietes.RESTAURATION_DEMANDEE = 'Contenu 2027-04-17 03h14'; }],
    ['sauvegarde_en_double', (m) => { m.ajouter('double', { nom: 'Contenu 2027-04-18 03h14', dossier: 'dossier-sauvegardes' }); }],
    ['famille_non_restaurable', (m) => { m.proprietes.RESTAURATION_DEMANDEE = 'Proprietes 2027-04-18 03h14'; }],
    ['restauration_non_demandee', (m) => { delete m.proprietes.RESTAURATION_DEMANDEE; }],
  ];
  for (const [attendu, preparer] of refus) {
    const m = apresUneNuit('Contenu');
    preparer(m);
    const avant = structuredClone([m.proprietes, [...m.fichiers]]);
    assert.equal(code(() => S.restaurerUneSauvegarde(m.d)), attendu, attendu);
    assert.deepEqual([m.proprietes, [...m.fichiers]], avant, attendu);
  }
});

test('17. coupure à chaque appel : l\'ancien fichier sert tant que la propriété n\'est pas écrite, et la relance réussit', () => {
  const reference = apresUneNuit('Contenu');
  reference.appels.length = 0;
  S.restaurerUneSauvegarde(reference.d);
  const total = reference.appels.length;
  const bascule = reference.appels.findIndex((a) => a[0] === 'ecrirePropriete');
  for (let n = 0; n < total; n += 1) {
    const m = apresUneNuit('Contenu');
    m.appels.length = 0;
    m.etat.coupureApres = n;
    try { S.restaurerUneSauvegarde(m.d); } catch (erreur) { assert.equal(erreur.message, 'coupure'); }
    if (n <= bascule) {
      assert.equal(m.proprietes.ID_CONTENU, 'contenu', 'coupure ' + n);
      assert.equal(m.fichiers.get('contenu').nom, 'Microbio – test – Contenu');
      m.etat.coupureApres = null;
      S.restaurerUneSauvegarde(m.d);
      assert.notEqual(m.proprietes.ID_CONTENU, 'contenu', 'relance ' + n);
    } else {
      assert.notEqual(m.proprietes.ID_CONTENU, 'contenu', 'coupure après la bascule ' + n);
    }
  }
});
