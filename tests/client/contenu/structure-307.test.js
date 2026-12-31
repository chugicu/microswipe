// Test 20 du lot 307 : fichiers retirés, appels réseau confinés, stockage, pureté des règles, coquille et versions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FICHIERS_DE_LA_COQUILLE } from '../../../client/coquille/sw/regles-sw.js';
import { VERSION_CLIENT } from '../../../client/version.js';

const RACINE = fileURLToPath(new URL('../../../', import.meta.url));
const lire = (chemin) => readFileSync(join(RACINE, chemin), 'utf8');
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');

function fichiersJs(dossier) {
  const sortie = [];
  for (const nom of readdirSync(join(RACINE, dossier))) {
    const chemin = `${dossier}/${nom}`;
    if (statSync(join(RACINE, chemin)).isDirectory()) sortie.push(...fichiersJs(chemin));
    else if (nom.endsWith('.js')) sortie.push(chemin);
  }
  return sortie;
}

const FICHIERS_CREES = [
  'client/contenu/regles-source.js',
  'client/contenu/source-serveur.js',
  'client/contenu/declencheurs.js',
  'client/contenu/paquet-admin.js',
  'client/contenu/message-sans-contenu.js',
];
const FICHIERS_RETIRES = [
  'client/contenu/source-locale.js',
  'client/contenu/regles-source-locale.js',
  'client/mode-test/acces-provisoire.js',
  'tests/client/contenu/source-locale.test.js',
];

test('20. structure du lot 307', () => {
  for (const f of FICHIERS_RETIRES) assert.equal(existsSync(join(RACINE, f)), false, f);
  const client = fichiersJs('client');
  for (const f of client) {
    const texte = sansCommentaires(lire(f));
    for (const interdit of ['brancherAccesProvisoire', 'paquetsLocauxValides', 'CHEMIN_DES_PAQUETS_LOCAUX', 'contenu-local']) {
      assert.ok(!texte.includes(interdit), `${f} : ${interdit}`);
    }
    if (/paquetInternesFictif|paquetAdminFictif/.test(texte)) {
      assert.ok(['client/contenu/source-fictive.js', 'client/donnees-fictives/paquets-fictifs.js'].includes(f), `${f} importe un paquet fictif`);
    }
    if (f !== 'client/contenu/source-serveur.js') assert.ok(!texte.includes("appelerServeur('contenu'"), f);
    if (f !== 'client/reseau/appel-serveur.js' && f !== 'client/reseau/appel-carnet-rea.js' && f !== 'client/son/chargeur.js') assert.ok(!texte.includes('fetch('), `${f} : fetch`);
  }
  for (const f of [...FICHIERS_CREES, 'client/contenu/demarrage.js', 'client/contenu/chargeur.js']) {
    const texte = sansCommentaires(lire(f));
    assert.ok(!/localStorage|sessionStorage/.test(texte), `${f} : stockage`);
  }
  // Coquille : les créés y sont, les supprimés n'y sont plus ; versions égales.
  for (const f of FICHIERS_CREES) assert.ok(FICHIERS_DE_LA_COQUILLE.includes(f), f);
  for (const f of FICHIERS_RETIRES.filter((x) => x.startsWith('client/'))) assert.ok(!FICHIERS_DE_LA_COQUILLE.includes(f), f);
  const sw = lire('sw.js').match(/VERSION_DE_LA_COQUILLE = (\d+);/);
  assert.equal(Number(sw[1]), VERSION_CLIENT);
  // Outil : plus de module de paquets écrit.
  for (const f of ['outils/paquets-locaux.js', 'outils/paquets-locaux-regles.js']) {
    const texte = lire(f);
    assert.ok(!texte.includes('texteDuModule'), f);
    assert.ok(!/writeFileSync\([^)]*paquets-locaux\.js/.test(texte), f);
  }
});
