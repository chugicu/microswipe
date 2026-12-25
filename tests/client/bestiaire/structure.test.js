// Tests 29 et 30 du lot 210 : structure du lot (fichiers purs, un seul accès à la base, aucun nom de colonne ni couleur écrits, démarrage en dernier, coquille) et couleurs des liquides.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fichiersDe, jetonsDuCss, lire, retirerCommentairesJs, teinteDe } from '../design/aides-css.js';

const require = createRequire(import.meta.url);
const { FICHIERS_DE_LA_COQUILLE } = require('../../../client/coquille/sw/regles-sw.js');
const sans = (f) => (f.endsWith('.js') ? retirerCommentairesJs(lire(f)) : lire(f));
const FICHIERS = fichiersDe('client/bestiaire');

test('29. structure', () => {
  for (const f of ['client/bestiaire/regles.js', 'client/bestiaire/microscope.js']) {
    assert.ok(!/\bdocument\b|\bwindow\b|\bindexedDB\b|\bDate\b|Math\.random/.test(sans(f)), f);
  }
  assert.equal(FICHIERS.length, 10);
  for (const f of FICHIERS) {
    const code = sans(f);
    assert.ok(!/localStorage|sessionStorage/.test(code), f);
    if (f.endsWith('.js')) assert.equal(/ouvrirBaseDuJeu/.test(code), f.endsWith('depot-indexeddb.js'), f);
    // Aucun nom d'onglet ni de colonne de faits : ils viennent des clés `bestiaire.*`.
    assert.ok(!/\bEspeces\b|ID espèce|\bTaxon\b|Especes_fictives|Faits_fictifs|Famille fictive|Colonne [A-Z]\b|Valeur [A-Z]\d/.test(code), f);
    assert.ok(!/['"`](Famille|Nom|Gram|Forme)['"`]/.test(code), f);
  }
  // Aucune couleur écrite hors des tracés.
  for (const f of ['fioles.js', 'etagere.js', 'microscope.js', 'bestiaire.css']) {
    assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(sans(`client/bestiaire/${f}`)), f);
    assert.ok(!/\b(rgb|hsl)a?\(/.test(sans(`client/bestiaire/${f}`)), f);
  }
  assert.match(lire('client/demarrage.js'), /DEMARRAGES_BRANCHES = \[[^\]]*, demarrerBestiaire(, demarrerRevelation(, demarrerAnimationsDeLaCarte(, demarrerVibration(, demarrerStyle(, demarrerSynchronisation(, demarrerEtatDeLInterne(, demarrerSignalement)?)?)?)?)?)?)?\];/); // lot 211 : demarrerRevelation après ; lot 212
  for (const f of FICHIERS) assert.ok(FICHIERS_DE_LA_COQUILLE.includes(f), f);
});

test('30. couleurs des liquides hors du violet et du rose', () => {
  const liquides = jetonsDuCss().filter(([nom]) => /^--liquide-\d+$/.test(nom));
  assert.equal(liquides.length, 8);
  for (const [nom, valeur] of liquides) {
    const teinte = teinteDe(valeur);
    assert.ok(teinte < 260 || teinte > 345, `${nom} : ${valeur} (${teinte}°)`);
  }
});
