// Tests 12 et 13 du lot 205 : structure du lot. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fichiersDe, lire, RACINE, retirerCommentairesJs } from '../../design/aides-css.js';
import { mecaniqueDe } from '../../../../client/jeu/ecran/mecaniques.js';
import { verifierQuestionDuQcu } from '../../../../client/jeu/qcu/regles-qcu.js';
import '../../../../client/jeu/qcu/qcu.js';

const sans = (f) => retirerCommentairesJs(lire(f));
const DU_LOT = fichiersDe('client/jeu/qcu');
const JS = DU_LOT.filter((f) => f.endsWith('.js'));

test('12. aucun hasard, stockage, réseau ni contenu dans client/jeu/qcu/ ; règles pures', () => {
  assert.ok(JS.length >= 4);
  for (const f of JS) {
    assert.ok(!/Math\.random|getRandomValues|\bhistory\b|localStorage|sessionStorage|indexedDB|fetch\(/.test(sans(f)), f);
  }
  for (const f of DU_LOT) assert.ok(!/MON-|NIV-|Q-0|Faits_fictifs|Leurre |Réponse propre /.test(retirerCommentairesJs(lire(f)).replace(/\/\*[\s\S]*?\*\//g, '')), `${f} : contenu`);
  assert.ok(!/\bdocument\b|\bwindow\b|\bnavigator\b|\bperformance\b/.test(sans('client/jeu/qcu/regles-qcu.js')));
});

test('12. creerPartie, lancement, index.html', () => {
  const appelants = fichiersDe('client').filter((f) => f.endsWith('.js') && /\bcreerPartie\(/.test(sans(f)));
  assert.deepEqual(appelants.sort(), ['client/jeu/ecran/lancement.js', 'client/jeu/moteur/partie.js']);
  assert.match(lire('client/jeu/ecran/lancement.js'), /import '\.\.\/qcu\/qcu\.js';/);
  const index = lire('index.html');
  const swipe = index.indexOf('href="client/jeu/swipe/swipe.css"');
  const qcu = index.indexOf('href="client/jeu/qcu/qcu.css"');
  assert.ok(swipe > 0 && qcu > swipe);
  assert.equal(index.slice(swipe, qcu).split('<link').length, 2, 'qcu.css juste après swipe.css');
});

// Décision de l'auteur (extension du lot 205, QCU + QCM) : la forme `ensemble` du QCM s'ajoute au moteur, dans ces deux fichiers seulement.
// lecture.js : `sourcesParId`, lot 207.
const MOTEUR_ETENDU_PAR_LE_QCM = ['client/jeu/moteur/constantes.js', 'client/jeu/moteur/reponses.js', 'client/jeu/moteur/lecture.js'];
// Lot 211 (§ 6.7) : la fiche traite la révélation comme un niveau et reçoit `definirLienNuance`.
// Ménage du lot 212 (§ 0) : règle `.fiche-mention-revelation` retirée de fiche.css (code mort du lot 211).
const FICHE_DU_LOT_211 = ['client/fiche/dessin-fiche.js', 'client/fiche/fiche-du-niveau.js', 'client/fiche/regles-fiche.js', 'client/fiche/fiche.css'];
// Lot 316 : chaque mécanique déclare les colonnes qu'elle montre.
const SWIPE_DU_LOT_316 = ['client/jeu/swipe/swipe.js'];

test('12. fichiers inchangés depuis le début du lot (moteur, fiche, swipe) ; écran : seuls ceux du § 6.6', () => {
  const git = (...chemins) => execFileSync('git', ['diff', '--name-only', '358f6cb', '--', ...chemins], { cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').map((l) => l.trim()).filter(Boolean);
  let ecart;
  try {
    ecart = { autres: git('client/jeu/moteur', 'client/fiche', 'client/jeu/swipe').filter((f) => !MOTEUR_ETENDU_PAR_LE_QCM.includes(f) && !FICHE_DU_LOT_211.includes(f) && !SWIPE_DU_LOT_316.includes(f)), ecran: git('client/jeu/ecran') };
  } catch {
    return; // sans git ni commit de départ, le contrôle est sauté
  }
  assert.deepEqual(ecart.autres, []);
  const permis = ['mecaniques.js', 'regles-ecran.js', 'ecran-de-jeu.js', 'ecran-de-jeu.css', 'lancement.js'].map((f) => `client/jeu/ecran/${f}`);
  for (const f of ecart.ecran) assert.ok(permis.includes(f), f);
});

test('13. qcu.js enregistre verifierQuestionDuQcu', () => {
  const m = mecaniqueDe('qcu');
  assert.equal(m.verifier, verifierQuestionDuQcu);
  assert.equal(typeof m.creerVue, 'function');
});
