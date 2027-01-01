// Tests 13 et 14 du lot 713 : chaque son du catalogue existe, rien de plus ; un seul fichier touche au réseau ; service worker et démarrage.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BRUITS, DOSSIER_DES_SONS, THEMES } from '../../../client/son/catalogue.js';
import { fichiersDe, lire, retirerCommentairesJs } from '../design/aides-css.js';

const require = createRequire(import.meta.url);
const { cachesASupprimer, strategiePour, FICHIERS_DE_LA_COQUILLE } = require('../../../client/coquille/sw/regles-sw.js');
const SONS = fileURLToPath(new URL(`../../../${DOSSIER_DES_SONS}`, import.meta.url));

test('13. catalogue et fichiers se répondent exactement ; poids tenu', () => {
  let total = 0;
  const verifier = (dossier, noms) => {
    assert.deepEqual(readdirSync(SONS + dossier).sort(), noms.map((n) => `${n}.mp3`).sort(), dossier);
    let poids = 0;
    for (const n of noms) { const { size } = statSync(`${SONS}${dossier}/${n}.mp3`); assert.ok(size > 300, `${dossier}/${n}`); poids += size; }
    total += poids;
    return poids / 1e6;
  };
  assert.ok(verifier('bruits', Object.keys(BRUITS)) < 6);
  assert.deepEqual(readdirSync(`${SONS}musique`).sort(), Object.keys(THEMES).sort());
  for (const [cle, { sections, ton }] of Object.entries(THEMES)) {
    assert.ok(verifier(`musique/${cle}`, Object.keys(sections)) < 6.5, cle);
    assert.ok(Number.isInteger(ton) && ton >= 0 && ton < 12);
    // Les couches d'une même section durent exactement autant.
    for (const [s, d] of Object.entries(sections)) assert.equal(d, sections[`fond-${s.slice(-1)}`], `${cle} ${s}`);
  }
  assert.ok(total / 1e6 < 120);
});

test('14. structure : règles pures, réseau dans chargeur.js seulement, cache des sons à part, démarrage', () => {
  const sans = (f) => retirerCommentairesJs(lire(f));
  for (const f of fichiersDe('client/son')) {
    assert.equal(/fetch\(/.test(sans(f)), f.endsWith('chargeur.js'), f);
    assert.ok(!/https?:|localStorage|innerHTML/.test(sans(f)), f);
    if (!f.endsWith('demarrage.js')) assert.ok(!/\bdocument\b|\bwindow\b|\bnavigator\b/.test(sans(f)), `${f} touche la page`);
    assert.ok(FICHIERS_DE_LA_COQUILLE.includes(f), f);
  }
  const portee = 'https://chugicu.github.io/microswipe/';
  const strategie = (chemin) => strategiePour({ methode: 'GET', url: portee + chemin, mode: 'cors' }, portee, FICHIERS_DE_LA_COQUILLE);
  assert.equal(strategie('sons/bruits/valider.mp3'), 'son');
  assert.equal(strategie('client/son/moteur.js'), 'coquille');
  assert.deepEqual(cachesASupprimer(['microbio-coquille-v98', 'microbio-coquille-v99', 'microbio-sons-v3', 'microbio-sons-v2', 'carnet-rea-v12'], 99), ['microbio-coquille-v98', 'microbio-sons-v2']);
  assert.match(lire('client/demarrage.js'), /DEMARRAGES_DU_PREMIER_TEMPS\.forEach\(lancer\);\n\/\/ Lot 713[^\n]*\nlancer\(\(\) => demarrerSon\(\)\);/);
  assert.ok(existsSync(`${SONS}LICENCE.md`));
});
