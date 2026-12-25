// Test 32 du lot 209 : structure du lot (fichiers purs, un seul fichier qui ouvre la base, démarrage en dernier, coquille, un seul créateur de parties).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fichiersDe, lire, retirerCommentairesJs } from '../design/aides-css.js';

const sans = (f) => retirerCommentairesJs(lire(f));
const FICHIERS = fichiersDe('client/reprise');

test('32. structure : règles pures, un seul accès à la base, démarrage en dernier, coquille', () => {
  assert.ok(!/\bdocument\b|\bwindow\b|\bindexedDB\b|\bDate\b|Math\.random/.test(sans('client/reprise/regles.js')));
  for (const f of FICHIERS) {
    assert.ok(!/localStorage|sessionStorage/.test(sans(f)), f);
    const importeLaBase = /ouvrirBaseDuJeu/.test(sans(f));
    assert.equal(importeLaBase, f.endsWith('depot-indexeddb.js'), f);
  }
  assert.ok(!/\bdocument\b|\bwindow\b/.test(sans('client/reprise/suivi.js')));
  assert.match(lire('client/demarrage.js'), /DEMARRAGES_BRANCHES = \[[^\]]*, demarrerReprise, demarrerBestiaire(, demarrerRevelation(, demarrerAnimationsDeLaCarte(, demarrerVibration(, demarrerStyle(, demarrerSynchronisation(, demarrerEtatDeLInterne(, demarrerSignalement)?)?)?)?)?)?)?\];/); // lot 210 : demarrerBestiaire après ; lot 211 : demarrerRevelation ; lot 212
  const coquille = lire('client/coquille/sw/regles-sw.js');
  for (const f of ['regles', 'depot-indexeddb', 'suivi', 'demarrage']) assert.ok(coquille.includes(`'client/reprise/${f}.js'`), f);
  // Seuls lancement.js et le moteur créent une partie.
  for (const f of fichiersDe('client')) {
    if (f.endsWith('lancement.js') || f.endsWith('jeu/moteur/partie.js')) continue;
    assert.ok(!/\bcreerPartie\(/.test(sans(f)), f);
  }
});
