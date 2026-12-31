// Test 39 du lot 310 : pureté des règles, services Google confinés, traitement branché, coquille et versions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { FICHIERS_DE_LA_COQUILLE } from '../../../client/coquille/sw/regles-sw.js';
import { VERSION_CLIENT } from '../../../client/version.js';

const RACINE = fileURLToPath(new URL('../../../', import.meta.url));
const lire = (chemin) => readFileSync(join(RACINE, chemin), 'utf8');
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');
const fichiersJs = (dossier) => readdirSync(join(RACINE, dossier)).flatMap((nom) => {
  const chemin = `${dossier}/${nom}`;
  if (statSync(join(RACINE, chemin)).isDirectory()) return fichiersJs(chemin);
  return nom.endsWith('.js') ? [chemin] : [];
});

test('39. structure du lot 310', () => {
  assert.ok(!/\bdocument\b|\bwindow\b|\bnavigator\b|\bDate\b|\blocalStorage\b/.test(sansCommentaires(lire('client/etat/regles.js'))));
  const services = /SpreadsheetApp|DriveApp|PropertiesService|CacheService|LockService|UrlFetchApp|ScriptApp/;
  const officielle = sansCommentaires(lire('serveur/logique/progression-officielle.js'));
  assert.ok(!services.test(officielle) && !/\bnew Date\b|\bDate\.|Math\.random/.test(officielle));
  const serveur = fichiersJs('serveur');
  for (const f of serveur) if (f !== 'serveur/stockage.js') assert.ok(!/SpreadsheetApp|DriveApp|PropertiesService/.test(sansCommentaires(lire(f))), f);
  assert.equal(serveur.filter((f) => /(const|let|var) EN_TETE_SCORES\b/.test(lire(f))).length, 1);

  const fichiers = fichiersJs('client/etat').sort();
  assert.deepEqual(fichiers, ['client/etat/demarrage.js', 'client/etat/regles.js']);
  for (const f of fichiers) assert.ok(FICHIERS_DE_LA_COQUILLE.includes(f), f);
  assert.equal(Number(lire('sw.js').match(/VERSION_DE_LA_COQUILLE = (\d+);/)[1]), VERSION_CLIENT);
  assert.match(lire('client/demarrage.js'), /DEMARRAGES_BRANCHES = \[[^\]]*, demarrerSynchronisation, demarrerEtatDeLInterne(, demarrerSignalement)?\];/);
});

// Tout le serveur dans une seule portée, comme Apps Script : aucun nom déclaré deux fois, et la liste des traitements se construit.
test('39 bis. portée unique du serveur : traitement `progression` branché', () => {
  const contexte = vm.createContext({ console });
  for (const f of fichiersJs('serveur')) vm.runInContext(lire(f), contexte, { filename: f });
  assert.equal(vm.runInContext("listerTraitementsDerives().map((t) => t.nom).join()", contexte), 'progression,elo'); // lot 402
  assert.equal(vm.runInContext('typeof essaiProgression + typeof lireEtatDeLInterne', contexte), 'functionfunction');
});

test('39 ter. l’appli attend la fin de la partie et le repos de la carte', () => {
  const demarrage = sansCommentaires(lire('client/etat/demarrage.js'));
  assert.match(demarrage, /peutAppliquer: \(\) => gardeDeRechargement\(\) && carteAuRepos\(\)/);
  assert.match(lire('client/carte/animations.js'), /creerAnimateurDeLaCarte\(\{ carte, signalerLeRepos \}\)/);
});
