// Tests du lot 214 : bascule vers les paquets locaux (règles, chargement, source du jeu, chargeur « admin ») et structure (tests 11 à 14).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { controlerFormeDuPaquet } from '../../../client/contenu/forme-du-paquet.js';
import {
  CHEMIN_DES_PAQUETS_LOCAUX,
  contenuFictifForce,
  doitChercherLesPaquetsLocaux,
  estServiLocalement,
  paquetsLocauxValides,
  reponseDepuisPaquet,
} from '../../../client/contenu/regles-source-locale.js';
import {
  chargerPaquetsLocaux,
  chargeurDuPaquetAdmin,
  creerSourceDuJeu,
  oublierPaquetsLocaux,
} from '../../../client/contenu/source-locale.js';
import { VERSION_CLIENT } from '../../../client/version.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const require = createRequire(import.meta.url);
const { FICHIERS_DE_LA_COQUILLE } = require('../../../client/coquille/sw/regles-sw.js');

// Paquets locaux fictifs : les paquets fictifs du téléphone, à une version commune plus grande.
function paquetsFictifsLocaux(version = 1765400000000) {
  return { internes: { ...paquetInternesFictif(), versionContenu: version }, admin: { ...paquetAdminFictif(), versionContenu: version } };
}

// Remplace console.error et console.info le temps d'un test.
function espionnerConsole(t) {
  const appels = { error: [], info: [] };
  for (const nom of ['error', 'info']) t.mock.method(console, nom, (...args) => appels[nom].push(args));
  return appels;
}

test('11. règles : servi localement, contenu fictif forcé, module valide, réponse', () => {
  for (const hostname of ['localhost', '127.0.0.1', '::1', '[::1]', 'mac-de-marc.local', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.20']) {
    assert.equal(estServiLocalement({ hostname }), true, hostname);
  }
  for (const hostname of ['chugicu.github.io', '172.32.0.1', '11.0.0.1', 'exemple.fr', 'localhost.exemple.fr', '192.168.1.20.exemple.fr', '', '.local']) {
    assert.equal(estServiLocalement({ hostname }), false, hostname);
  }
  assert.equal(contenuFictifForce({ search: '?contenu=fictif' }), true);
  for (const search of ['?contenu=Fictif', '?contenu=', '?x=fictif', '']) assert.equal(contenuFictifForce({ search }), false, search);
  assert.equal(doitChercherLesPaquetsLocaux({ hostname: 'localhost', search: '' }), true);
  assert.equal(doitChercherLesPaquetsLocaux({ hostname: 'localhost', search: '?contenu=fictif' }), false);
  assert.equal(doitChercherLesPaquetsLocaux({ hostname: 'chugicu.github.io', search: '' }), false);

  const valides = paquetsFictifsLocaux();
  assert.deepEqual(paquetsLocauxValides({ PAQUETS_LOCAUX: valides }, controlerFormeDuPaquet), valides);
  assert.equal(paquetsLocauxValides({}, controlerFormeDuPaquet), null);
  assert.equal(paquetsLocauxValides({ PAQUETS_LOCAUX: { internes: valides.admin, admin: valides.internes } }, controlerFormeDuPaquet), null);
  const versions = paquetsFictifsLocaux();
  versions.admin.versionContenu += 1;
  assert.equal(paquetsLocauxValides({ PAQUETS_LOCAUX: versions }, controlerFormeDuPaquet), null);
  const malFormes = paquetsFictifsLocaux();
  delete malFormes.internes.sources;
  assert.equal(paquetsLocauxValides({ PAQUETS_LOCAUX: malFormes }, controlerFormeDuPaquet), null);

  const paquet = valides.internes;
  assert.deepEqual(reponseDepuisPaquet(paquet, paquet.versionContenu), { ok: true, aJour: true, versionContenu: paquet.versionContenu });
  assert.deepEqual(reponseDepuisPaquet(paquet, 3), { ok: true, aJour: false, versionContenu: paquet.versionContenu, paquet });
  assert.deepEqual(reponseDepuisPaquet(paquet, null), { ok: true, aJour: false, versionContenu: paquet.versionContenu, paquet });
});

test('12. chargement : hôte public ou fictif forcé sans import ; échec silencieux ; module mal formé ; un seul import', async (t) => {
  const appels = espionnerConsole(t);
  const essayer = async (emplacement, importer) => {
    oublierPaquetsLocaux();
    return chargerPaquetsLocaux({ emplacement, importer, controlerForme: controlerFormeDuPaquet });
  };
  let imports = 0;
  const compter = (module) => async (chemin) => {
    imports += 1;
    assert.equal(chemin, CHEMIN_DES_PAQUETS_LOCAUX);
    return module;
  };
  assert.equal(await essayer({ hostname: 'chugicu.github.io', search: '' }, compter({})), null);
  assert.equal(await essayer({ hostname: 'localhost', search: '?contenu=fictif' }, compter({})), null);
  assert.equal(imports, 0);

  assert.equal(await essayer({ hostname: 'localhost', search: '' }, async () => { throw new TypeError('404'); }), null);
  assert.equal(appels.error.length, 0);

  assert.equal(await essayer({ hostname: '192.168.1.20', search: '' }, compter({ PAQUETS_LOCAUX: { internes: {} } })), null);
  assert.deepEqual(appels.error, [['paquets_locaux_mal_formes']]);

  imports = 0;
  oublierPaquetsLocaux();
  const valides = paquetsFictifsLocaux();
  const options = { emplacement: { hostname: 'localhost', search: '' }, importer: compter({ PAQUETS_LOCAUX: valides }) };
  const premiers = await Promise.all([chargerPaquetsLocaux(options), chargerPaquetsLocaux(options), chargerPaquetsLocaux(options)]);
  assert.equal(imports, 1);
  assert.deepEqual(premiers[0], valides);
  assert.equal(premiers[1], premiers[0]);
  oublierPaquetsLocaux();
});

test('13. source du jeu et chargeur « admin »', async (t) => {
  const appels = espionnerConsole(t);
  const locaux = paquetsFictifsLocaux(1765400000000);
  const versFictive = [];
  const sourceFictive = (type, versionLocale) => {
    versFictive.push([type, versionLocale]);
    return Promise.resolve({ ok: false, erreur: 'doublure' });
  };
  const source = creerSourceDuJeu({ chargerLocaux: () => Promise.resolve(locaux), sourceFictive });
  const premiere = await source('internes', null);
  assert.equal(premiere.aJour, false);
  assert.deepEqual(premiere.paquet, locaux.internes);
  premiere.paquet.mondes.length = 0;
  const seconde = await source('internes', 5);
  assert.notEqual(seconde.paquet.mondes.length, 0, 'chaque réponse est une copie');
  assert.deepEqual(await source('internes', 1765400000000), { ok: true, aJour: true, versionContenu: 1765400000000 });
  assert.deepEqual(appels.info, [['Contenu local, version 1765400000000']]);
  assert.deepEqual(versFictive, []);
  assert.deepEqual(await source('admin', 2), { ok: false, erreur: 'doublure' });
  assert.deepEqual(versFictive, [['admin', 2]]);

  const sansLocaux = creerSourceDuJeu({ chargerLocaux: () => Promise.resolve(null), sourceFictive });
  await sansLocaux('internes', 7);
  assert.deepEqual(versFictive.at(-1), ['internes', 7]);

  const admin = await chargeurDuPaquetAdmin({ chargerLocaux: () => Promise.resolve(locaux), paquetAdminFictif })();
  assert.deepEqual(admin, locaux.admin);
  assert.notEqual(admin, locaux.admin);
  const fictif = await chargeurDuPaquetAdmin({ chargerLocaux: () => Promise.resolve(null), paquetAdminFictif })();
  assert.deepEqual(fictif, paquetAdminFictif());
});

function fichiersJs(dossier) {
  const trouves = [];
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) trouves.push(...fichiersJs(chemin));
    else if (nom.endsWith('.js')) trouves.push(chemin);
  }
  return trouves;
}

test('14. structure : règles pures, aucun appel réseau, contenu-local cité une fois, coquille, versions, imports, git', (t) => {
  const regles = readFileSync(join(RACINE, 'client/contenu/regles-source-locale.js'), 'utf8');
  for (const interdit of ['document', 'window', 'location', 'import(']) assert.ok(!regles.includes(interdit), interdit);

  for (const fichier of fichiersJs(join(RACINE, 'client'))) {
    const texte = readFileSync(fichier, 'utf8');
    const chemin = relative(RACINE, fichier);
    if (['client/contenu/regles-source-locale.js', 'client/contenu/source-locale.js'].includes(chemin)) {
      for (const interdit of ['fetch(', 'localStorage', 'sessionStorage']) assert.ok(!texte.includes(interdit), `${chemin} : ${interdit}`);
    }
    if (chemin !== 'client/contenu/regles-source-locale.js') assert.ok(!texte.includes('contenu-local'), chemin);
    if (texte.includes('paquetInternesFictif')) {
      assert.ok(['client/contenu/source-fictive.js', 'client/donnees-fictives/paquets-fictifs.js'].includes(chemin), chemin);
    }
  }

  assert.ok(FICHIERS_DE_LA_COQUILLE.includes('client/contenu/regles-source-locale.js'));
  assert.ok(FICHIERS_DE_LA_COQUILLE.includes('client/contenu/source-locale.js'));
  assert.ok(!FICHIERS_DE_LA_COQUILLE.some((f) => f.startsWith('contenu-local')));
  const sw = readFileSync(join(RACINE, 'sw.js'), 'utf8');
  assert.equal(Number(/VERSION_DE_LA_COQUILLE = (\d+);/.exec(sw)[1]), VERSION_CLIENT);
  assert.equal(VERSION_CLIENT, 80); // lot 215

  for (const dossier of ['outils', 'serveur']) {
    for (const fichier of fichiersJs(join(RACINE, dossier))) {
      const texte = readFileSync(fichier, 'utf8');
      for (const [, cible] of texte.matchAll(/(?:from\s+|import\(\s*|require\(\s*)['"]([^'"]+)['"]/g)) {
        assert.ok(cible.startsWith('node:') || cible.startsWith('.'), `${relative(RACINE, fichier)} : ${cible}`);
        if (cible.startsWith('.')) assert.ok(resolve(dirname(fichier), cible).startsWith(RACINE), cible);
      }
    }
  }

  let suivis;
  try {
    suivis = execFileSync('git', ['ls-files'], { cwd: RACINE, encoding: 'utf8' }).split('\n');
  } catch {
    t.skip('git absent');
    return;
  }
  assert.ok(!suivis.some((f) => f.startsWith('contenu-local/') || /\.xlsx$/i.test(f)));
});
