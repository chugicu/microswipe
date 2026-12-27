// Règles pures des sauvegardes (lot-317.md § 8.1, tests 1 à 9).
import test from 'node:test';
import assert from 'node:assert/strict';
import { S, code, monde } from './aide-sauvegardes.js';

const JOUR = 24 * 60 * 60 * 1000;
const copie = (famille, iso, id = famille + iso) => ({ id, nom: S.nomDeSauvegarde(famille, iso) });
const lues = (...copies) => S.copiesReconnues(copies);
// Midi en Guadeloupe.
const midi = (jour) => jour + 'T16:00:00.000Z';

test('1. noms : aller et retour, à l\'heure de la Guadeloupe, et refus', () => {
  const iso = '2028-01-01T03:59:00.000Z'; // 23 h 59 le 31 décembre en Guadeloupe
  const nom = S.nomDeSauvegarde('Journal 2027', iso);
  assert.equal(nom, 'Journal 2027 2027-12-31 23h59');
  assert.deepEqual(S.lireNomDeSauvegarde(nom), { famille: 'Journal 2027', jour: '2027-12-31', instant: Date.parse(iso) });
  for (const refuse of ['Contenu 2027-02-30 03h00', 'Contenu 2027-03-01 25h00', 'contenu 2027-03-01 03h00',
    'Contenu 2027-03-01 03h00 a garder', 'Copie de Contenu 2027-03-01 03h00']) assert.equal(S.lireNomDeSauvegarde(refuse), null, refuse);
});

test('2. fichiers à sauvegarder : ordre des familles, journaux par année, noms parasites ignorés', () => {
  const liste = S.fichiersASauvegarder({
    ID_CONTENU: 'c', ID_JOUEURS: 'j', JOURNAL_2028: 'b', JOURNAL_2027: 'a', JOURNAL_27: 'x', ESSAI_JOURNAL_2027: 'x', JOURNAL_2029: '',
  });
  assert.deepEqual(liste.map((f) => f.famille), ['Contenu', 'Joueurs', 'Journal 2027', 'Journal 2028']);
});

test('3. doit être copié : sans copie, 59 et 61 minutes, date illisible', () => {
  const derniere = { instant: Date.parse('2027-04-18T07:00:00.000Z') };
  const M = S.MARGE_DE_MODIFICATION_MS;
  assert.equal(S.doitEtreCopie('2027-01-01T00:00:00.000Z', null, M), true);
  assert.equal(S.doitEtreCopie('2027-04-18T06:01:00.000Z', derniere, M), true);
  assert.equal(S.doitEtreCopie('2027-04-18T05:59:00.000Z', derniere, M), false);
  assert.equal(S.doitEtreCopie('n\'importe quoi', derniere, M), true);
});

test('4. copies périmées : 14 et 15 jours, 12 et 13 mois, dernière de la famille, familles indépendantes', () => {
  const aujourdhui = midi('2028-06-20');
  const perimees = (...c) => S.copiesPerimees(lues(...c), aujourdhui).map((x) => x.nom);
  const recente = copie('Contenu', midi('2028-06-19'));
  assert.deepEqual(perimees(copie('Contenu', midi('2028-06-06')), recente), []); // 14 jours
  // 15 jours, et une autre copie du même mois après elle.
  assert.deepEqual(perimees(copie('Contenu', midi('2028-06-05')), recente), ['Contenu 2028-06-05 12h00']);
  const aDouzeMois = copie('Contenu', midi('2027-06-30'));
  const aTreizeMois = copie('Contenu', midi('2027-05-31'));
  assert.deepEqual(perimees(aTreizeMois, aDouzeMois, recente), ['Contenu 2027-05-31 12h00']);
  assert.deepEqual(perimees(copie('Contenu', midi('2025-06-01'))), []); // la plus récente reste
  assert.deepEqual(perimees(copie('Joueurs', midi('2025-06-01')), recente), []); // familles indépendantes
});

test('5. 800 nuits : jamais plus de 27 copies par famille ; le Journal d\'une année finie copié une fois', () => {
  const m = monde({ journaux: [2027], maintenant: '2028-01-02T07:00:00.000Z' });
  m.fichiers.get('journal-2027').modifieLe = '2027-12-31T20:00:00.000Z';
  const debut = Date.parse(m.etat.maintenant);
  let journalCopie = 0;
  let maximum = 0;
  for (let nuit = 0; nuit < 800; nuit += 1) {
    m.etat.maintenant = new Date(debut + nuit * JOUR).toISOString();
    m.fichiers.get('contenu').modifieLe = m.etat.maintenant;
    m.fichiers.get('joueurs').modifieLe = m.etat.maintenant;
    const { bilan, erreurs } = S.faireLesSauvegardes(m.d);
    assert.deepEqual(erreurs, []);
    if (bilan.find((b) => b.famille === 'Journal 2027').resultat === 'copie') journalCopie += 1;
    for (const famille of ['Contenu', 'Joueurs']) {
      maximum = Math.max(maximum, m.vivantes().filter((f) => f.nom.startsWith(famille + ' ')).length);
    }
  }
  assert.ok(maximum <= 27 && maximum >= 26, String(maximum));
  assert.equal(journalCopie, 1);
  assert.equal(m.vivantes().filter((f) => f.nom.startsWith('Journal 2027 ')).length, 1);
});

test('6. texte des propriétés : ordre stable, sans les deux propriétés de l\'état', () => {
  const a = S.texteDesProprietes({ B: '2', A: '1', SAUVEGARDES_ETAT: 'x', SAUVEGARDES_TELECHARGEES_LE: 'y' });
  assert.equal(a, S.texteDesProprietes({ A: '1', B: '2' }));
  assert.deepEqual(Object.keys(JSON.parse(a)), ['A', 'B']);
});

test('7. état des sauvegardes : absent, illisible, incomplet', () => {
  const vide = { tentee: null, reussie: null, erreurs: [] };
  for (const texte of [null, '', '{', 'null']) assert.deepEqual(S.lireEtatDesSauvegardes(texte), vide, String(texte));
  assert.deepEqual(S.lireEtatDesSauvegardes('{"tentee":"2027-01-01","reussie":3}'), { ...vide, tentee: '2027-01-01' });
});

test('8. résumé : 50 heures, erreur, jamais, 30 jours, et ni code ni nom de fichier', () => {
  const t = '2027-04-18T07:14:00.000Z';
  const avant = (ms) => new Date(Date.parse(t) - ms).toISOString();
  const H = 60 * 60 * 1000;
  const etat = (tentee, erreurs = []) => ({ tentee, reussie: tentee, erreurs });
  assert.equal(S.resumeDesSauvegardes(etat(avant(49 * H)), t, t).probleme, null);
  assert.equal(S.resumeDesSauvegardes(etat(avant(51 * H)), t, t).probleme, 'retard');
  assert.equal(S.resumeDesSauvegardes(etat(avant(H), [{ famille: 'Contenu', code: 'copie_impossible' }]), t, t).probleme, 'erreur');
  assert.deepEqual(S.resumeDesSauvegardes(etat(null), null, t), { ok: true, reussie: null, probleme: 'retard', aTelecharger: false });
  assert.equal(S.resumeDesSauvegardes(etat(t), avant(29 * JOUR), t).aTelecharger, false);
  assert.equal(S.resumeDesSauvegardes(etat(t), avant(31 * JOUR), t).aTelecharger, true);
  assert.equal(S.resumeDesSauvegardes(etat(t), null, t).aTelecharger, true);
  const reponse = S.resumeDesSauvegardes(etat(t, [{ famille: 'Joueurs', code: 'copie_differente' }]), null, t);
  assert.deepEqual(reponse.reussie, { jour: '2027-04-18', heure: '03h14' });
  assert.ok(!/copie_|Joueurs|Contenu/.test(JSON.stringify(reponse)));
});

test('9. version après restauration et numéros déjà donnés', () => {
  assert.equal(S.versionApresRestauration([null, 4, undefined, 9, -1, 2.5]), 10);
  assert.equal(code(() => S.versionApresRestauration([null, undefined])), 'reglage_invalide');
  const lus = (texte, ids) => JSON.parse(S.numerosDejaDonnes(texte, ids));
  assert.deepEqual(lus('{"Questions":512}', { Questions: ['Q-000012', ''], Niveaux: [] }), { Questions: 512, Niveaux: 0 });
  assert.deepEqual(lus('illisible', { Questions: ['Q-000012'] }), { Questions: 12 });
});
