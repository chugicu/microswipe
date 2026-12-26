// Règles de l'écran et structure du lot (lot-314.md § 8.1, tests 21 et 22).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { groupesDeLaSynthese, nomDeLArchive, texteDeLErreur, TEXTES_DE_L_EXPORT as T } from '../../../client/export/regles.js';
import { FICHIERS_DE_LA_COQUILLE } from '../../../client/coquille/sw/regles-sw.js';

const lire = (chemin) => readFileSync(new URL(`../../../${chemin}`, import.meta.url), 'utf8');
const sansCommentaires = (texte) => texte.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');

test('21. synthèse, erreurs et nom de l\'archive', () => {
  const colonnes = ['Internes', 'Origine', 'Semestre du pré-test', 'Score après (%)', 'Score avant (%)', 'Avec post-test'];
  const groupes = groupesDeLaSynthese({ nom: '1-synthese', colonnes, lignes: [[2, 'service', 'Été 2027', 88.9, 63, 2], [1, 'autonome', 'Été 2027', null, null, 0]] });
  assert.deepEqual(groupes, [
    { titre: 'Été 2027 · service', effectif: '2 internes, 2 avec un post-test', avant: '63,0 %', apres: '88,9 %' },
    { titre: 'Été 2027 · autonome', effectif: '1 interne, 0 avec un post-test', avant: null, apres: null },
  ]);
  assert.equal(nomDeLArchive('2027-10-21'), 'microswipe-resultats-2027-10-21');
  const attendus = {
    droit_refuse: T.droitRefuse, journal_introuvable: T.journalAbsent, journal_incomplet: T.journalAbsent,
    export_trop_long: T.tropLong, delai: T.tropLong, reseau: T.horsLigne, adresse_absente: T.horsLigne,
    reponse_illisible: T.horsLigne, code_en_double: T.erreurServeur, occupe: T.erreurServeur, erreur_interne: T.erreurServeur,
  };
  for (const [code, texte] of Object.entries(attendus)) assert.equal(texteDeLErreur(code), texte, code);
});

test('22. structure', () => {
  const client = readdirSync(new URL('../../../client/export/', import.meta.url));
  for (const nom of client) {
    assert.ok(FICHIERS_DE_LA_COQUILLE.includes(`client/export/${nom}`), nom);
    assert.doesNotMatch(sansCommentaires(lire(`client/export/${nom}`)), /fetch\(|localStorage|indexedDB|IndexedDB|console\./, nom);
  }
  for (const nom of ['export-regles.js', 'export-service.js']) {
    assert.doesNotMatch(sansCommentaires(lire(`serveur/logique/${nom}`)), /SpreadsheetApp|DriveApp|PropertiesService|CacheService|Utilities|Date\.now|new Date/, nom);
  }
  const branchements = sansCommentaires(lire('serveur/export.js'));
  assert.doesNotMatch(branchements, /\b(ajouterLignes?|ecrireLignes?|modifierLigne|supprimer\w*|creer(Fichier|Onglet)\w*|ouvrirJournalDeLAnnee)\b/);
  assert.equal(branchements.match(/ecrirePropriete/g).length, 2);
  // Portée globale unique : aucun nom déclaré par le lot ne l'est une seconde fois sur le serveur.
  const noms = [];
  const duLot = [];
  const fichiers = (dossier) => readdirSync(new URL(`../../../${dossier}/`, import.meta.url), { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? fichiers(`${dossier}/${e.name}`) : e.name.endsWith('.js') ? [`${dossier}/${e.name}`] : []));
  for (const f of fichiers('serveur')) {
    const declares = [...lire(f).matchAll(/^(?:async )?(?:function|const|let|var|class)\s+([\w$]+)/gm)].map((m) => m[1]);
    noms.push(...declares);
    if (/\/(export|export-regles|export-service|journal-regles)\.js$/.test(f)) duLot.push(...declares);
  }
  assert.ok(duLot.length > 0);
  assert.deepEqual(duLot.filter((n) => noms.indexOf(n) !== noms.lastIndexOf(n)), []);
  assert.match(lire('sw.js'), new RegExp(`VERSION_DE_LA_COQUILLE = ${/VERSION_CLIENT = (\d+)/.exec(lire('client/version.js'))[1]};`));
});
