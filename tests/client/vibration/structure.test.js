// Test 11 du lot 215 : structure (règles pures, un seul accès à la base, durée venue du jeton, jeu intact, coquille, versions).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fichiersDe, lire, retirerCommentairesJs } from '../design/aides-css.js';
import { VERSION_CLIENT } from '../../../client/version.js';

const sans = (f) => retirerCommentairesJs(lire(f));
const FICHIERS = fichiersDe('client/vibration');

test('11. structure du lot 215', () => {
  assert.equal(FICHIERS.length, 4);
  for (const f of FICHIERS) {
    assert.ok(!/localStorage|sessionStorage|fetch\(/.test(sans(f)), f);
    assert.equal(/ouvrirBaseDuJeu/.test(sans(f)), f.endsWith('depot-indexeddb.js'), f);
    assert.ok(!/\b30\b/.test(sans(f)), `${f} : la durée vient du jeton`);
  }
  assert.ok(!/\bdocument\b|\bwindow\b|\bnavigator\b|\bindexedDB\b/.test(sans('client/vibration/regles.js')));
  assert.ok(!/\bdocument\b|\bwindow\b/.test(sans('client/vibration/vibration.js')));
  assert.match(lire('client/demarrage.js'), /DEMARRAGES_BRANCHES = \[[^\]]*, demarrerAnimationsDeLaCarte, demarrerVibration(, demarrerStyle(, demarrerSynchronisation(, demarrerEtatDeLInterne(, demarrerSignalement)?)?)?)?\];/);
  const coquille = lire('client/coquille/sw/regles-sw.js');
  for (const f of ['regles', 'depot-indexeddb', 'vibration', 'demarrage']) assert.ok(coquille.includes(`'client/vibration/${f}.js'`), f);
  const sw = /VERSION_DE_LA_COQUILLE = (\d+)/.exec(lire('sw.js'));
  assert.equal(Number(sw[1]), VERSION_CLIENT);
  assert.match(lire('client/design/jetons.css'), /--duree-vibration: 30ms;/);
});
