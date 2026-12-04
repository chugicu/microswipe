// Tests 1 à 6 du lot 108 : marqueur, comparaison, compte rendu, fichiers du lot, ligne de Profil.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { creerMarqueur, comparerMarqueurs, resumerMesures } from '../../../client/verifications/regles.js';

const RACINE = fileURLToPath(new URL('../../../', import.meta.url));

test('1. creerMarqueur : code de 6 caractères [a-z0-9], date recopiée', () => {
  const DATE = '2026-01-01T00:00:00.000Z';
  for (const octets of [[0, 0, 0, 0, 0, 0], [255, 255, 255, 255, 255, 255], [1, 36, 71, 200, 35, 128]]) {
    const m = creerMarqueur(octets, DATE);
    assert.match(m.code, /^[a-z0-9]{6}$/);
    assert.equal(m.date, DATE);
  }
});

test('2. comparerMarqueurs : partage, separe, autre', () => {
  const ecrit = { code: 'abc123', date: 'x' };
  assert.equal(comparerMarqueurs(ecrit, { code: 'abc123', date: 'y' }), 'partage');
  assert.equal(comparerMarqueurs(ecrit, null), 'separe');
  assert.equal(comparerMarqueurs(ecrit, { code: 'zzz999', date: 'x' }), 'autre');
});

test('3. resumerMesures : une ligne par mesure dans l\'ordre, « non mesuré » si absente', () => {
  const lignes = resumerMesures({ M1: 'partage', M9: 'v7', M4: 'quota 100 Mo' }).split('\n');
  assert.equal(lignes.length, 9);
  lignes.forEach((l, i) => assert.ok(l.startsWith(`M${i + 1} `), l));
  assert.match(lignes[0], /partage$/);
  assert.match(lignes[1], /non mesuré$/);
  assert.match(lignes[8], /v7$/);
  assert.equal(resumerMesures({}).split('\n').every((l) => l.endsWith('non mesuré')), true);
});

function fichiersDuLot() {
  return [
    ...readdirSync(join(RACINE, 'client/verifications')).map((n) => `client/verifications/${n}`),
    'tests/client/verifications/regles.test.js',
  ];
}

test('5. aucun stockage de page ; deleteDatabase vise seulement la base d\'essai', () => {
  for (const f of fichiersDuLot()) {
    if (f.endsWith('.test.js')) continue; // le test nomme les mots qu'il cherche
    const t = readFileSync(join(RACINE, f), 'utf8');
    assert.ok(!t.includes('localStorage'), f);
    assert.ok(!t.includes('sessionStorage'), f);
    assert.ok(!t.includes("deleteDatabase('microbio')"), f);
    assert.ok(!t.includes('deleteDatabase("microbio")'), f);
    for (const m of t.matchAll(/deleteDatabase\(([^)]*)\)/g)) assert.equal(m[1], 'NOM_ESSAI', f);
    if (t.includes('deleteDatabase')) assert.match(t, /const NOM_ESSAI = 'microbio-essai-108'/);
  }
});

test('6. ligne de Profil : chargée par import dynamique seulement (la coquille reste complète hors ligne), ordre libre', () => {
  const demarrage = readFileSync(join(RACINE, 'client/demarrage.js'), 'utf8');
  assert.ok(!/^import .*verifications\//m.test(demarrage), 'import statique de client/verifications/');
  assert.match(demarrage, /import\('\.\/verifications\/ligne-profil\.js'\)/);
  assert.match(demarrage, /import\('\.\/verifications\/page-108\.js'\)/);
  const ligne = readFileSync(join(RACINE, 'client/verifications/ligne-profil.js'), 'utf8');
  assert.match(ligne, /ORDRE_LIGNE_VERIFICATION = 90;/);
  assert.ok(!ligne.includes('history'), 'history est réservé à retour.js');
});
