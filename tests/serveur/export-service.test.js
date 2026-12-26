// Action `exporterResultats` (lot-314.md § 8.1, tests 15 à 18), doublures en mémoire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { S, code, coder, journalDeTroisInternes, PROFILS, QUESTIONS, MONDES } from './aide-export.js';

function doublures(extra = {}) {
  const appels = [];
  const noter = (nom, rendu) => (...args) => { appels.push(nom); return rendu(...args); };
  const erreurs = [];
  const lignes = extra.lignes || journalDeTroisInternes();
  const annees = extra.annees || { 2027: lignes };
  const d = {
    exigerDroit: noter('exigerDroit', () => {}),
    maintenant: () => '2028-05-01T12:00:00.000Z',
    tempsEcouleMs: () => 0,
    lireProfils: noter('lireProfils', () => PROFILS),
    listerNomsDeProprietes: noter('listerNoms', () => Object.keys(annees).map((a) => `JOURNAL_${a}`)),
    lireBloc: noter('lireBloc', (annee, colonnes, premiere, nombre) => annees[annee].slice(premiere - 2, premiere - 2 + nombre)),
    lireQuestions: noter('lireQuestions', () => QUESTIONS),
    lireMondes: noter('lireMondes', () => MONDES),
    coder,
    journaliserErreur: (contexte, erreur) => erreurs.push([contexte, S.codeDeLErreur(erreur), String(erreur.message)]),
    ...extra.d,
  };
  return { d, appels, erreurs };
}

test('15. sans le droit : droit_refuse, rien n\'est lu', () => {
  const x = doublures({ d: { exigerDroit: () => { throw S.creerErreur('droit_refuse'); } } });
  assert.equal(code(() => S.preparerLExport('compte-A', x.d)), 'droit_refuse');
  assert.deepEqual(x.appels, []);
});

test('16. deux années lues en entier, par blocs ; journal introuvable ou incomplet', () => {
  const x = doublures();
  const r = S.preparerLExport('compte-A', x.d);
  assert.equal(r.ok, true);
  assert.equal(r.exporteLe, '2028-05-01');
  assert.deepEqual(r.controle, { lignesIllisibles: 0, passagesEcartes: 0 });
  assert.equal(r.fichiers.length, 5);
  // Deux années : blocs de 10 000 jusqu'au bloc incomplet.
  const lignes = journalDeTroisInternes();
  const bourrage = (n) => Array.from({ length: n }, () => ({ 'ID compte': 'compte-inconnu' }));
  const demandes = [];
  const annees = { 2027: [...bourrage(S.TAILLE_BLOC_EXPORT), ...lignes.slice(0, 7)], 2028: lignes.slice(7) };
  const y = doublures({ annees });
  const lireBloc = y.d.lireBloc;
  y.d.lireBloc = (annee, colonnes, premiere, nombre) => { demandes.push([annee, premiere]); return lireBloc(annee, colonnes, premiere, nombre); };
  assert.deepEqual(S.preparerLExport('compte-A', y.d), r);
  assert.deepEqual(demandes, [[2027, 2], [2027, 10002], [2028, 2]]);
  for (const erreur of ['journal_introuvable', 'journal_incomplet']) {
    const z = doublures({ d: { lireBloc: () => { throw S.creerErreur(erreur); } } });
    assert.equal(code(() => S.preparerLExport('compte-A', z.d)), erreur);
  }
});

test('16 bis. profil en double : compté et journalisé sans identifiant ; aucun interne', () => {
  const x = doublures({ lignes: [], d: { lireProfils: () => [PROFILS[0], PROFILS[0]] } });
  const r = S.preparerLExport('compte-A', x.d);
  assert.deepEqual(r.fichiers.slice(0, 4).map((f) => f.lignes.length), [0, 0, 0, 0]);
  assert.deepEqual(x.erreurs.map((e) => e.slice(0, 2)), [['exporterResultats', 'profil_en_double']]);
  assert.ok(!x.erreurs[0][2].includes('compte-A'));
});

test('17. temps dépassé entre deux blocs : export_trop_long', () => {
  let temps = 0;
  const annees = { 2027: journalDeTroisInternes(), 2028: [] };
  const x = doublures({ annees, d: { tempsEcouleMs: () => { temps += S.DUREE_MAX_EXPORT_MS; return temps - S.DUREE_MAX_EXPORT_MS + 1; } } });
  assert.equal(code(() => S.preparerLExport('compte-A', x.d)), 'export_trop_long');
  assert.equal(x.appels.filter((a) => a === 'lireBloc').length, 1);
});

test('18. la clé : créée une fois, sous verrou, relue, jamais rendue ni journalisée', () => {
  const proprietes = {};
  const ecritures = [];
  let sousVerrou = false;
  let tirages = 0;
  const acces = {
    lirePropriete: (n) => proprietes[n] || null,
    ecrirePropriete: (n, v) => { ecritures.push([n, sousVerrou]); proprietes[n] = v; },
    sousVerrou: (fn) => { sousVerrou = true; try { return fn(); } finally { sousVerrou = false; } },
    tirerUneCle: () => `cle-secrete-fictive-${++tirages}`,
  };
  const signer = (texte, cle) => [...`${texte.slice(-1)}${cle.length}`].map((c) => c.charCodeAt(0));
  const x = doublures();
  x.d.coder = S.creerCodeurDeLExport(() => S.obtenirLaCleDeLExport(acces), signer);
  const r = S.preparerLExport('compte-A', x.d);
  S.obtenirLaCleDeLExport(acces);
  assert.deepEqual(ecritures, [[S.PROPRIETE_CLE_DE_L_EXPORT, true]]);
  assert.equal(S.PROPRIETE_CLE_DE_L_EXPORT, 'EXPORT_CLE');
  assert.ok(!JSON.stringify([r, x.erreurs]).includes('cle-secrete'));
  // Créée entre la première lecture et le verrou : elle est relue, pas remplacée.
  let lectures = 0;
  const autre = { ...acces, lirePropriete: () => (++lectures === 1 ? null : 'cle-d-un-autre') };
  assert.equal(S.obtenirLaCleDeLExport(autre), 'cle-d-un-autre');
  assert.equal(ecritures.length, 1);
});
