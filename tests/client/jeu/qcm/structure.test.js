// Tests 12 et 13 du lot 205 : structure du lot. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fichiersDe, lire, RACINE, retirerCommentairesJs } from '../../design/aides-css.js';
import { mecaniqueDe } from '../../../../client/jeu/ecran/mecaniques.js';
import { verifierQuestionDuQcm } from '../../../../client/jeu/qcm/regles-qcm.js';
import '../../../../client/jeu/qcm/qcm.js';

const sans = (f) => retirerCommentairesJs(lire(f));
const DU_LOT = fichiersDe('client/jeu/qcm');
const JS = DU_LOT.filter((f) => f.endsWith('.js'));

test('12. aucun hasard, stockage, réseau ni contenu dans client/jeu/qcm/ ; règles pures', () => {
  assert.ok(JS.length >= 4);
  for (const f of JS) {
    assert.ok(!/Math\.random|getRandomValues|\bhistory\b|localStorage|sessionStorage|indexedDB|fetch\(/.test(sans(f)), f);
  }
  for (const f of DU_LOT) assert.ok(!/MON-|NIV-|Q-0|Faits_fictifs|Leurre |Réponse propre /.test(retirerCommentairesJs(lire(f)).replace(/\/\*[\s\S]*?\*\//g, '')), `${f} : contenu`);
  assert.ok(!/\bdocument\b|\bwindow\b|\bnavigator\b|\bperformance\b/.test(sans('client/jeu/qcm/regles-qcm.js')));
});

test('12. creerPartie, lancement, index.html', () => {
  const appelants = fichiersDe('client').filter((f) => f.endsWith('.js') && /\bcreerPartie\(/.test(sans(f)));
  assert.deepEqual(appelants.sort(), ['client/jeu/ecran/lancement.js', 'client/jeu/moteur/partie.js']);
  assert.match(lire('client/jeu/ecran/lancement.js'), /import '\.\.\/qcm\/qcm\.js';/);
  const index = lire('index.html');
  const swipe = index.indexOf('href="client/jeu/swipe/swipe.css"');
  const qcm = index.indexOf('href="client/jeu/qcm/qcm.css"');
  assert.ok(swipe > 0 && qcm > swipe);
  assert.equal(index.slice(swipe, qcm).split('<link').length, 2, 'qcm.css juste après swipe.css');
});

test('12. fichiers inchangés depuis le début du lot (moteur, fiche, swipe) ; écran : seuls ceux du § 6.6', () => {
  const git = (...chemins) => execFileSync('git', ['diff', '--name-only', '358f6cb', '--', ...chemins], { cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').map((l) => l.trim()).filter(Boolean);
  let ecart;
  try {
    ecart = { autres: git('client/jeu/moteur', 'client/fiche', 'client/jeu/swipe'), ecran: git('client/jeu/ecran') };
  } catch {
    return; // sans git ni commit de départ, le contrôle est sauté
  }
  assert.deepEqual(ecart.autres, []);
  const permis = ['mecaniques.js', 'regles-ecran.js', 'ecran-de-jeu.js', 'ecran-de-jeu.css', 'lancement.js'].map((f) => `client/jeu/ecran/${f}`);
  for (const f of ecart.ecran) assert.ok(permis.includes(f), f);
});

test('13. qcm.js enregistre verifierQuestionDuQcm', () => {
  const m = mecaniqueDe('qcm');
  assert.equal(m.verifier, verifierQuestionDuQcm);
  assert.equal(typeof m.creerVue, 'function');
});
