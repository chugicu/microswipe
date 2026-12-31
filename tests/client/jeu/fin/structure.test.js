// Tests 21 et 22 du lot 207 : structure (feuille de style, démarrage, coquille, versions, valeurs en dur, hasard) et fichiers hors lot inchangés.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fichiersDe, lire, retirerCommentairesCss, retirerCommentairesJs, RACINE } from '../../design/aides-css.js';

const FICHIERS = fichiersDe('client/jeu/fin');
const sansJs = (f) => retirerCommentairesJs(lire(f));
// Commit de `dev` au début du lot (après les retouches du § 6.11, qui ne touchent aucun dossier surveillé ici) ; noté dans PROGRESS.md.
const COMMIT_DE_DEPART = 'fe9f3430cf1a59c78e57a3e2026d651f247c4074';

test('21. structure : fin.css après tri.css, demarrerFin après demarrerJeu, coquille, versions à 72', () => {
  const html = lire('index.html');
  assert.ok(html.indexOf('href="client/jeu/fin/fin.css"') > html.indexOf('href="client/jeu/tri/tri.css"'));
  assert.ok(html.indexOf('href="client/jeu/tri/tri.css"') > 0);
  const demarrage = lire('client/demarrage.js');
  assert.match(demarrage, /demarrerJeu, demarrerFin, demarrerProgression, demarrerReprise, demarrerBestiaire, demarrerRevelation, demarrerAnimationsDeLaCarte(, demarrerVibration(, demarrerStyle(, demarrerSynchronisation(, demarrerEtatDeLInterne(, demarrerSignalement)?)?)?)?)?\]/ /* lots 208 à 212 */);
  assert.match(demarrage, /import \{ demarrerFin \} from '\.\/jeu\/fin\/fin\.js'/);
  const coquille = lire('client/coquille/sw/regles-sw.js');
  for (const f of FICHIERS) assert.ok(coquille.includes(`'${f}'`), `${f} absent de FICHIERS_DE_LA_COQUILLE`);
  const client = Number(/VERSION_CLIENT = (\d+)/.exec(lire('client/version.js'))[1]);
  const coq = Number(/VERSION_DE_LA_COQUILLE = (\d+)/.exec(lire('sw.js'))[1]);
  assert.equal(client, 101); // lot 403, recalcul de l'ELO
  assert.equal(coq, client);
});

test('21. client/jeu/fin : aucune couleur, durée ni taille de texte en dur, aucun hasard ni horloge d’heure', () => {
  assert.ok(FICHIERS.length === 8);
  for (const f of FICHIERS.filter((x) => x.endsWith('.css'))) {
    const css = retirerCommentairesCss(lire(f));
    assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css), `${f} : couleur`);
    assert.ok(!/[\d.]\s*m?s\b(?!\w)/.test(css.replace(/var\([^)]*\)/g, '')), `${f} : durée`);
    for (const ligne of css.split('\n')) if (/^\s*(font|font-size)\s*:/.test(ligne)) assert.ok(!/\d\s*px/.test(ligne), `${f} : ${ligne.trim()}`);
    assert.ok(!/:root/.test(css), `${f} : :root`);
    for (const [, condition] of css.matchAll(/@media([^{]*)\{/g)) assert.match(condition.trim(), /^\(min-width: 600px\)$/);
  }
  for (const f of FICHIERS.filter((x) => x.endsWith('.js'))) {
    const js = sansJs(f);
    assert.ok(!/Math\.random|getRandomValues|crypto\./.test(js), `${f} : hasard`);
    assert.ok(!/#[0-9a-fA-F]{3,8}['"]|rgba?\(|hsla?\(/.test(js), `${f} : couleur`);
    assert.ok(!/font-?size[^;\n]*\d\s*px/i.test(js), `${f} : taille de texte`);
    assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(js), `${f} : stockage ou réseau`);
    // Seules `opacity` et `transform` s'animent.
    assert.ok(!/(?:left|top|width|height|margin|padding)\s*:\s*\[/.test(js), `${f} : propriété animée`);
  }
  for (const f of ['client/jeu/fin/regles-fin.js']) assert.ok(!/\bdocument\b|\bwindow\b|\bnavigator\b|\bperformance\b/.test(sansJs(f)), `${f} : doit rester pur`);
  for (const f of FICHIERS) assert.ok(!/MON-|NIV-|Q-0|Faits_fictifs|Bactérie/.test(lire(f)), `${f} : contenu`);
});

test('22. fichiers hors lot inchangés depuis le commit de départ', () => {
  let modifies;
  try {
    modifies = execFileSync('git', ['diff', '--name-only', COMMIT_DE_DEPART, '--', 'client/jeu/moteur', 'client/fiche', 'client/jeu/swipe', 'client/jeu/qcu', 'client/jeu/qcm', 'client/jeu/tri', 'client/jeu/ecran'], { cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean);
  } catch {
    return; // sans git, le contrôle est sauté
  }
  assert.deepEqual(modifies.sort(), [
    'client/fiche/dessin-fiche.js', // lot 211 (§ 6.7)
    'client/fiche/fiche-du-niveau.js', // lot 211 : `definirLienNuance`
    'client/fiche/fiche.css', // ménage du lot 212 (§ 0)
    'client/fiche/regles-fiche.js', // lot 211
    'client/jeu/ecran/ecran-de-jeu.css',
    'client/jeu/ecran/ecran-de-jeu.js',
    'client/jeu/ecran/lancement.js', // lot 209 : option intercalaire
    'client/jeu/ecran/mecaniques.js', // lot 316
    'client/jeu/ecran/regles-ecran.js',
    'client/jeu/moteur/constantes.js', // lot 211 : `TYPES_JOUABLES`
    'client/jeu/moteur/lecture.js',
    'client/jeu/qcm/qcm.js', // lot 316, comme les trois suivants
    'client/jeu/qcu/qcu.js',
    'client/jeu/swipe/swipe.js',
    'client/jeu/tri/tri.js',
  ]);
});
