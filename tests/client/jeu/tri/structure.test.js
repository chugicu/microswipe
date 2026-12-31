// Test 13 du lot 206 : structure (hasard, stockage, identifiants du contenu, branchement, fichiers hors lot).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fichiersDe, lire, retirerCommentairesJs, RACINE } from '../../design/aides-css.js';

const sans = (f) => retirerCommentairesJs(lire(f));
const FICHIERS = fichiersDe('client/jeu/tri');

test('13. client/jeu/tri : ni hasard, ni stockage, ni réseau, ni identifiant du contenu', () => {
  for (const f of FICHIERS.filter((x) => x.endsWith('.js'))) {
    assert.ok(!/Math\.random|getRandomValues|\bhistory\b|localStorage|sessionStorage|indexedDB|fetch\(/.test(sans(f)), f);
  }
  for (const f of FICHIERS) assert.ok(!/MON-|NIV-|Q-0|Faits_fictifs|Bactérie|Réponse (?!propre)|Leurre /.test(lire(f)), `${f} : contenu`);
  for (const f of ['client/jeu/tri/regles-tri.js', 'client/jeu/tri/placement.js']) assert.ok(!/\bdocument\b|\bwindow\b|\bnavigator\b|\bperformance\b/.test(sans(f)), f);
});

test('13. branchement : creerPartie, lancement.js, index.html', () => {
  const appelants = fichiersDe('client').filter((f) => f.endsWith('.js') && /\bcreerPartie\(/.test(sans(f)));
  assert.deepEqual(appelants.sort(), ['client/jeu/ecran/lancement.js', 'client/jeu/moteur/partie.js']);
  const l = lire('client/jeu/ecran/lancement.js');
  assert.ok(l.indexOf("'../tri/tri.js'") > l.indexOf("'../qcm/qcm.js'"));
  const i = lire('index.html');
  assert.equal(i.indexOf('href="client/jeu/tri/tri.css"') - i.indexOf('href="client/jeu/qcm/qcm.css"') > 0, true);
});

test('13. fichiers hors lot inchangés depuis le commit de départ', () => {
  const depart = 'a1fb002ce216495a7e518fd15525589680fb6223';
  let modifies;
  try {
    modifies = execFileSync('git', ['diff', '--name-only', depart, '--', 'client/jeu/moteur', 'client/fiche', 'client/jeu/swipe', 'client/jeu/qcu', 'client/jeu/qcm', 'client/jeu/ecran'], { cwd: RACINE, encoding: 'utf8' }).split('\n').filter(Boolean);
  } catch {
    return; // pas de dépôt git (copie sans historique) : rien à comparer
  }
  assert.deepEqual(modifies.sort(), [
    'client/fiche/dessin-fiche.js', // lot 211 (§ 6.7)
    'client/fiche/fiche-du-niveau.js', // lot 211 : `definirLienNuance`
    'client/fiche/fiche.css', // ménage du lot 212 (§ 0)
    'client/fiche/regles-fiche.js', // lot 211
    'client/jeu/ecran/ecran-de-jeu.css', // lot 207
    'client/jeu/ecran/ecran-de-jeu.js',
    'client/jeu/ecran/lancement.js',
    'client/jeu/ecran/mecaniques.js', // lot 316
    'client/jeu/ecran/regles-ecran.js', // lot 207
    'client/jeu/moteur/constantes.js', // lot 211 : `TYPES_JOUABLES`
    'client/jeu/moteur/lecture.js', // lot 207 : `sourcesParId`
    'client/jeu/qcm/qcm.js', // lot 316, comme les deux suivants
    'client/jeu/qcu/qcu.js',
    'client/jeu/swipe/swipe.js',
  ]);
});
