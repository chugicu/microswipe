// Tests 10 à 16 du lot 312 : actions de l'arrivée, avec doublures du stockage, du verrou et de Carnet Réa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { chargerServeur } from './charger-serveur.js';

const S = chargerServeur();
const { actionConsentir, actionReglerClassement, lireProfilComplet } = createRequire(import.meta.url)('../../serveur/arrivee.js');
const EN_TETE = ['ID compte', 'Pseudo', 'Classement', 'Droit contenu', 'Droit résultats', 'Équipe', 'Origine', 'Consentement le', 'Version de la notice', 'Pré-test le', 'Post-test le', 'Créé le'];
const INTERDITES = ['Droit contenu', 'Droit résultats', 'Équipe', 'Pré-test le', 'Post-test le'];

function monter({ lignes = [], enTete = EN_TETE, origine = 'service' } = {}) {
  const feuille = lignes.map((l) => ({ ...Object.fromEntries(enTete.map((c) => [c, ''])), ...l }));
  const journal = [];
  const lectures = [];
  const ecritures = [];
  const erreurs = [];
  const etat = { origine: 0, verrou: false };
  const deps = {
    lirePropriete: (nom) => nom,
    lireEnTete: (id, onglet) => { assert.deepEqual([id, onglet], ['ID_JOUEURS', 'Profils']); return enTete; },
    lireColonnes: (id, onglet, colonnes) => {
      assert.deepEqual([id, onglet], ['ID_JOUEURS', 'Profils']);
      for (const c of colonnes) if (!enTete.includes(c)) throw S.creerErreur('colonne_introuvable');
      lectures.push({ colonnes, sousVerrou: etat.verrou });
      journal.push(etat.verrou ? 'lecture sous verrou' : 'lecture');
      return feuille.map((l, i) => ({ numero: i + 2, valeurs: Object.fromEntries(colonnes.map((c) => [c, l[c]])) }));
    },
    ecrireLigne: (id, onglet, numero, valeurs) => {
      assert.deepEqual([id, onglet], ['ID_JOUEURS', 'Profils']);
      Object.assign(feuille[numero - 2], valeurs);
      ecritures.push(Object.keys(valeurs));
      journal.push(etat.verrou ? 'écriture sous verrou' : 'écriture');
    },
    ajouterLignes: (id, onglet, ajoutees) => {
      assert.deepEqual([id, onglet], ['ID_JOUEURS', 'Profils']);
      for (const l of ajoutees) feuille.push(Object.fromEntries(enTete.map((c, i) => [c, l[i]])));
      ecritures.push(enTete.filter((c, i) => ajoutees[0][i] !== ''));
    },
    sousVerrou: (fn) => { etat.verrou = true; journal.push('verrou'); try { return fn(); } finally { etat.verrou = false; journal.push('libéré'); } },
    maintenant: () => '2027-01-02T03:04:05.000Z',
    journaliserErreur: (contexte, erreur) => erreurs.push(`${contexte} ${erreur.message}`),
    lireOrigineDuCompte: () => { etat.origine += 1; if (origine instanceof Error) throw origine; return origine; },
  };
  return { deps, feuille, journal, lectures, ecritures, erreurs, etat };
}
const code = (fn) => { try { fn(); return 'ok'; } catch (e) { return S.codeDeLErreur(e); } };
const A = { idCompte: 'compte-A' };
const consentir = (m, message = { version: 2 }, contexte = A) => actionConsentir(message, contexte, m.deps);
const regler = (m, message, contexte = A) => actionReglerClassement(message, contexte, m.deps);
const acceptee = (id, extra = {}) => ({ 'ID compte': id, 'Consentement le': 'T', 'Version de la notice': '2', Origine: 'service', ...extra });

test('10. consentir : une ligne, pas de seconde écriture, ligne de droits complétée, versions refusées', () => {
  const m = monter();
  assert.deepEqual(consentir(m).arrivee, { consentementLe: '2027-01-02T03:04:05.000Z', versionNotice: 2, classement: '', pseudo: '' });
  assert.equal(m.feuille.length, 1);
  assert.equal(m.feuille[0]['Créé le'], '2027-01-02T03:04:05.000Z');
  consentir(m);
  assert.equal(m.ecritures.length, 1);
  const droits = monter({ lignes: [{ 'ID compte': 'compte-A', 'Droit contenu': 'oui', 'Créé le': 'T0' }] });
  consentir(droits);
  assert.equal(droits.feuille.length, 1);
  assert.deepEqual([droits.feuille[0]['Droit contenu'], droits.feuille[0]['Créé le'], droits.feuille[0].Origine], ['oui', 'T0', 'service']);
  for (const version of [1, 3, '2', undefined]) {
    const n = monter();
    assert.equal(code(() => consentir(n, { version })), 'notice_inconnue');
    assert.equal(n.feuille.length, 0);
  }
});

test('11. consentir : Carnet Réa illisible ; origine déjà remplie, Utilisateurs non lu', () => {
  const m = monter({ origine: new Error('valeur secrète') });
  assert.equal(code(() => consentir(m)), 'comptes_indisponibles');
  assert.equal(m.feuille.length, 0);
  assert.deepEqual(m.erreurs, ['consentir comptes_indisponibles']);
  const n = monter({ lignes: [{ 'ID compte': 'compte-A', Origine: 'autonome' }] });
  consentir(n);
  assert.equal(n.etat.origine, 0);
  assert.equal(n.feuille[0].Origine, 'autonome');
  const absent = monter({ origine: null });
  consentir(absent);
  assert.equal(absent.feuille[0].Origine, '');
});

test('12. consentir : colonne absente ; deux lignes', () => {
  const m = monter({ enTete: EN_TETE.filter((c) => c !== 'Version de la notice') });
  assert.equal(code(() => consentir(m)), 'configuration_invalide');
  assert.equal(m.feuille.length, 0);
  const n = monter({ lignes: [{ 'ID compte': 'compte-A' }, { 'ID compte': 'compte-A' }] });
  assert.equal(code(() => consentir(n)), 'profil_en_double');
  assert.equal(n.ecritures.length, 0);
  assert.equal(code(() => regler(n, { classement: 'non' })), 'profil_en_double');
});

test('13. reglerClassement', () => {
  assert.equal(code(() => regler(monter(), { classement: 'non' })), 'consentement_absent');
  assert.equal(code(() => regler(monter({ lignes: [{ 'ID compte': 'compte-A' }] }), { classement: 'non' })), 'consentement_absent');
  const m = monter({ lignes: [acceptee('compte-A'), acceptee('compte-B', { Pseudo: 'Péseudo B', Classement: 'non' })] });
  assert.equal(regler(m, { classement: 'oui', pseudo: '  Pseudo   A ' }).arrivee.pseudo, 'Pseudo A');
  assert.equal(code(() => regler(m, { classement: 'oui', pseudo: 'PESEUDO-B' })), 'pseudo_pris');
  assert.equal(code(() => regler(m, { classement: 'oui', pseudo: 'pseudo a' })), 'ok');
  m.ecritures.length = 0;
  regler(m, { classement: 'non', pseudo: 'ignoré' });
  assert.deepEqual(m.ecritures, [['Classement']]);
  assert.equal(m.feuille[0].Pseudo, 'pseudo a');
  assert.equal(code(() => regler(m, { classement: 'peut-être' })), 'champ_invalide');
  const n = monter();
  assert.equal(code(() => regler(n, { classement: 'oui', pseudo: 'a=b' })), 'pseudo_invalide');
  assert.equal(n.lectures.length, 0);
});

test('14. pseudo vérifié et écrit sous le même verrou', () => {
  const m = monter({ lignes: [acceptee('compte-A'), acceptee('compte-B')] });
  regler(m, { classement: 'oui', pseudo: 'Pseudo A' });
  assert.deepEqual(m.journal.slice(0, 3), ['verrou', 'lecture sous verrou', 'écriture sous verrou']);
  assert.equal(code(() => regler(m, { classement: 'oui', pseudo: 'pseudo-a' }, { idCompte: 'compte-B' })), 'pseudo_pris');
});

test('15. profil : arrivée et droits en une seule lecture ; doublon', () => {
  const m = monter({ lignes: [acceptee('compte-A', { 'Droit contenu': 'oui', Pseudo: 'Pseudo A', Classement: 'oui' })] });
  assert.deepEqual(lireProfilComplet('compte-A', m.deps), { contenu: true, resultats: false, arrivee: { consentementLe: 'T', versionNotice: 2, classement: 'oui', pseudo: 'Pseudo A' } });
  assert.equal(m.lectures.length, 1);
  assert.deepEqual(lireProfilComplet('compte-C', m.deps).arrivee, { consentementLe: null, versionNotice: null, classement: '', pseudo: '' });
  const n = monter({ lignes: [{ 'ID compte': 'compte-A', 'Droit contenu': 'oui' }, { 'ID compte': 'compte-A' }] });
  assert.deepEqual(lireProfilComplet('compte-A', n.deps), { contenu: false, resultats: false, arrivee: null });
  assert.deepEqual(n.erreurs, ['profil profil_en_double']);
});

test('16. seulement Profils, jamais les colonnes des autres lots ; aucun pseudo journalisé', () => {
  const m = monter({ lignes: [acceptee('compte-B', { Pseudo: 'Pseudo B' })] });
  consentir(m);
  regler(m, { classement: 'oui', pseudo: 'Pseudo A' });
  code(() => regler(m, { classement: 'oui', pseudo: 'Pseudo B' }));
  for (const colonnes of m.ecritures) assert.ok(!colonnes.some((c) => INTERDITES.includes(c)), colonnes.join());
  assert.ok(!m.erreurs.some((e) => /Pseudo/.test(e)));
});
