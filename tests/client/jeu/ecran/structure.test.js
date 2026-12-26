// Tests 1 et 14 du lot 204 : jetons du § 6.1 à la fin de jetons.css, et règles de structure du lot (seul creerPartie, hasard, page, identifiants, branchement).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fichiersDe, jetonsDuCss, jetonsDuLot203, jetonsDuLot204, jetonsDuLot205, jetonsDuLot206, jetonsDuLot207, jetonsDuLot210, jetonsDuLot212, jetonsDuLot215, jetonsDuLot303, jetonsDuLot216, jetonsDuLot311, jetonsDuLot315, lire, normaliser, retirerCommentairesJs, RACINE } from '../../design/aides-css.js';

test('1. jetons du lot 204 : à la fin de jetons.css, après ceux du lot 203, dans l’ordre du tableau', () => {
  const attendu = jetonsDuLot204();
  assert.equal(attendu.length, 37);
  const css = jetonsDuCss();
  const suivants = jetonsDuLot205().length + jetonsDuLot206().length + jetonsDuLot207().length + jetonsDuLot210().length + jetonsDuLot212().length + jetonsDuLot215().length + jetonsDuLot303().length + jetonsDuLot216().length + jetonsDuLot311().length + jetonsDuLot315().length; // les lots 205 à 207 et 210 ajoutent leurs jetons après ceux du lot 204
  const fin = css.slice(-attendu.length - suivants, -suivants);
  assert.deepEqual(fin.map(([n]) => n), attendu.map(([n]) => n));
  for (let i = 0; i < attendu.length; i += 1) assert.equal(normaliser(fin[i][1]), normaliser(attendu[i][1]), attendu[i][0]);
  const avant = css.slice(-attendu.length - suivants - jetonsDuLot203().length, -attendu.length - suivants).map(([n]) => n);
  assert.deepEqual(avant, jetonsDuLot203().map(([n]) => n), 'ceux du lot 203 juste avant');
});

const sans = (f) => retirerCommentairesJs(lire(f));
const DU_LOT = [...fichiersDe('client/jeu/ecran'), ...fichiersDe('client/jeu/swipe')];
const JS_DU_LOT = DU_LOT.filter((f) => f.endsWith('.js'));

test('14. structure : un seul creerPartie, le hasard dans lancement.js seulement', () => {
  const appelants = fichiersDe('client').filter((f) => f.endsWith('.js') && /\bcreerPartie\(/.test(sans(f)));
  assert.deepEqual(appelants.sort(), ['client/jeu/ecran/lancement.js', 'client/jeu/moteur/partie.js']);
  for (const f of JS_DU_LOT) {
    const hasard = /Math\.random|getRandomValues/.test(sans(f));
    assert.equal(hasard, f === 'client/jeu/ecran/lancement.js', f);
    assert.ok(!/\bhistory\b|localStorage|sessionStorage|indexedDB|fetch\(/.test(sans(f)), `${f} : stockage, historique ou réseau`);
  }
  for (const f of ['client/jeu/ecran/regles-ecran.js', 'client/jeu/swipe/regles-swipe.js', 'client/jeu/swipe/dessin-bacterie.js']) {
    assert.ok(!/\bdocument\b|\bwindow\b|\bnavigator\b|\bperformance\b/.test(sans(f)), `${f} touche la page`);
  }
  for (const f of DU_LOT) assert.ok(!/MON-|NIV-|Q-0|Faits_fictifs/.test(lire(f)), `${f} : identifiant ou onglet du contenu`);
});

// Lot 211 (§ 6.7) : la fiche traite la révélation comme un niveau et reçoit `definirLienNuance`.
// Ménage du lot 212 (§ 0) : règle `.fiche-mention-revelation` retirée de fiche.css (code mort du lot 211).
const FICHE_DU_LOT_211 = ['client/fiche/dessin-fiche.js', 'client/fiche/regles-fiche.js', 'client/fiche/fiche.css'];

test('14. structure : feuilles de style, démarrage, fichiers des lots 201 et 203 inchangés', () => {
  const index = lire('index.html');
  const fiche = index.indexOf('href="client/fiche/fiche.css"');
  const ecran = index.indexOf('href="client/jeu/ecran/ecran-de-jeu.css"');
  const swipe = index.indexOf('href="client/jeu/swipe/swipe.css"');
  assert.ok(fiche > 0 && ecran > fiche && swipe > ecran, 'les deux feuilles après fiche.css, dans l’ordre');
  const demarrage = lire('client/demarrage.js');
  assert.match(demarrage, /DEMARRAGES_BRANCHES = \[installerMatieres, demarrerOrientation,/);
  assert.match(demarrage, /demarrerFiche, demarrerJeu[,\]]/);
  // Comparaison avec le commit du début du lot (noté dans PROGRESS.md) ; sans git, le contrôle est sauté.
  let sortie;
  try {
    sortie = execFileSync('git', ['diff', '--name-only', 'ab63d4f30bc7fbcafd60429142c2ba135745b8b2', '--', 'client/fiche', 'client/jeu/moteur'], { cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return;
  }
  // Seul écart permis (décision de l'auteur du 8 décembre, spec § 6.7 point 7) : `fermerLaFiche(puis, { immediat })`, option ajoutée à client/fiche/fiche-du-niveau.js pour que « Jouer » mène au jeu sans montrer la carte.
  const ecarts = sortie.split('\n').map((l) => l.trim()).filter((l) => l !== '' && l !== 'client/fiche/fiche-du-niveau.js' && !['client/jeu/moteur/constantes.js', 'client/jeu/moteur/reponses.js', 'client/jeu/moteur/lecture.js', ...FICHE_DU_LOT_211].includes(l)); // + `sourcesParId` de lecture.js (lot 207) + forme `ensemble` du QCM (décision de l'auteur) + fiche du lot 211 (§ 6.7)
  assert.deepEqual(ecarts, [], 'client/fiche et client/jeu/moteur inchangés depuis le début du lot 204');
});
