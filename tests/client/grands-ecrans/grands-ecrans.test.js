// Tests 1 à 8 du lot 109 (grands écrans : colonne, mise en page large, orientation).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { lire, fichiersDe, retirerCommentairesCss, retirerCommentairesJs, jetonsDuCss, jetonsDeLaSpec, jetonsDuLot202, jetonsDuLot203, jetonsDuLot204, jetonsDuLot205, jetonsDuLot206, jetonsDuLot207, jetonsDuLot210, jetonsDuLot212, jetonsDuLot215, jetonsDuLot303, jetonsDuLot216, jetonsDuLot311, jetonsDuLot315 } from '../design/aides-css.js';
import { estTelephone, estEnPaysage, orientationBloquee, TEXTE_ORIENTATION } from '../../../client/coquille/regles-orientation.js';
import { matiereDuFond } from '../../../client/navigation/fond.js';
import { ICONES } from '../../../client/design/icones.js';

const require = createRequire(import.meta.url);
const { DOSSIERS_HORS_COQUILLE } = require('../../../client/coquille/sw/regles-sw.js');

const fichiersClient = fichiersDe('client');
const css = fichiersClient.filter((f) => f.endsWith('.css'));
const js = fichiersClient.filter((f) => f.endsWith('.js'));
const horsCoquille = (f) => DOSSIERS_HORS_COQUILLE.some((d) => f.startsWith(d));
const SEPT = ['--seuil-large', '--largeur-lecture', '--largeur-fiche-max', '--largeur-jeu-max', '--largeur-lame-large', '--ombre-colonne', '--plan-orientation', '--plan-accueil'];

test('1. jetons', () => {
  const jetons = jetonsDuCss().map(([nom]) => nom);
  assert.ok(!jetons.includes('--largeur-colonne'));
  assert.equal(jetonsDuCss().find(([nom]) => nom === '--largeur-colonne-max')[1], '768px');
  // Les lots 202 à 205 ajoutent leurs jetons après ceux du lot 109 : les huit du lot 109 les précèdent.
  const apres = jetonsDuLot202().length + jetonsDuLot203().length + jetonsDuLot204().length + jetonsDuLot205().length + jetonsDuLot206().length + jetonsDuLot207().length + jetonsDuLot210().length + jetonsDuLot212().length + jetonsDuLot215().length + jetonsDuLot303().length + jetonsDuLot216().length + jetonsDuLot311().length + jetonsDuLot315().length; // lot 210 aussi
  assert.deepEqual(jetons.slice(-SEPT.length - apres, -apres), SEPT);
  assert.equal(jetons[jetons.indexOf('--lame-depoli-grain') + 1], '--seuil-large');
  assert.ok(jetons.indexOf('--largeur-colonne-max') < jetons.indexOf('--hauteur-fiche'));
  const spec = jetonsDeLaSpec();
  assert.deepEqual(spec.slice(-SEPT.length).map(([n]) => n), SEPT);
  for (const f of fichiersClient) {
    if (!/\.(css|js|html)$/.test(f)) continue;
    assert.ok(!/--largeur-colonne(?![-\w])/.test(lire(f)), `--largeur-colonne dans ${f}`);
  }
});

test('2. seuil de 600 px', () => {
  const seuil = jetonsDuCss().find(([nom]) => nom === '--seuil-large')[1];
  assert.equal(seuil, '600px');
  for (const f of css) {
    const texte = retirerCommentairesCss(lire(f));
    for (const [, condition] of texte.matchAll(/@(?:media|container)([^{]*)\{/g)) {
      const longueurs = condition.match(/-?[\d.]+\s*(?:px|em|rem|vw|vh|dvh|dvw)/g) ?? [];
      if (longueurs.length === 0) continue;
      assert.match(condition.trim(), /^\(min-width: 600px\)$/, `${f} : ${condition}`);
    }
  }
  for (const f of js) {
    const texte = retirerCommentairesJs(lire(f));
    for (const [, argument] of texte.matchAll(/matchMedia\(([^)]*)\)/g)) {
      assert.ok(!/[\d.]\s*(px|em|rem)/.test(argument), `${f} : matchMedia(${argument})`);
    }
  }
});

test('3. mise en page large', () => {
  const blocs = [];
  for (const f of css) {
    const texte = retirerCommentairesCss(lire(f));
    let i = texte.indexOf('@media (min-width: 600px)');
    while (i !== -1) {
      let profondeur = 0;
      let j = texte.indexOf('{', i);
      const debut = j;
      do {
        if (texte[j] === '{') profondeur += 1;
        if (texte[j] === '}') profondeur -= 1;
        j += 1;
      } while (profondeur > 0);
      blocs.push(texte.slice(debut, j));
      i = texte.indexOf('@media (min-width: 600px)', j);
    }
  }
  for (const jeton of ['--largeur-fiche-max', '--largeur-lecture', '--largeur-lame-large', '--largeur-jeu-max']) {
    assert.ok(blocs.some((b) => b.includes(`var(${jeton})`)), jeton);
  }
  assert.ok(retirerCommentairesCss(lire('client/coquille/coquille.css')).includes('var(--ombre-colonne)'));
  const composants = lire('client/design/composants.css');
  assert.match(composants, /\.colonne-de-lecture\s*\{/);
  assert.match(composants, /\.zone-de-jeu\s*\{/);
  // Portrait : pas de plafond de colonne (décision de l'auteur, 6 décembre) ; le plafond ne vaut qu'en paysage.
  for (const [f, sel] of [['client/coquille/coquille.css', '#appli'], ['client/navigation/navigation.css', '.navigation']]) {
    const m = retirerCommentairesCss(lire(f)).match(/@media \(orientation: portrait\) \{([\s\S]*?\n\})/);
    assert.ok(m && m[1].includes(sel) && /max-width: none/.test(m[1]), f);
  }
  for (const f of css) assert.ok(!/container-type/.test(retirerCommentairesCss(lire(f))), f);
});

test('4. estTelephone', () => {
  const t = (largeurEcran, hauteurEcran) => estTelephone({ largeurEcran, hauteurEcran, seuil: 600 });
  assert.equal(t(390, 844), true);
  assert.equal(t(844, 390), true);
  assert.equal(t(599, 900), true);
  assert.equal(t(600, 960), false);
  assert.equal(t(800, 1280), false);
  assert.equal(t(1280, 800), false);
  assert.equal(t(1920, 1080), false);
  for (const [a, b] of [[0, 0], [NaN, NaN], [undefined, undefined], ['390', '844']]) assert.equal(t(a, b), false);
  assert.equal(estTelephone({ largeurEcran: 390, hauteurEcran: 844 }), false);
});

test('5. estEnPaysage et orientationBloquee', () => {
  assert.equal(estEnPaysage({ typeOrientation: 'landscape-primary' }), true);
  assert.equal(estEnPaysage({ typeOrientation: 'landscape-secondary' }), true);
  assert.equal(estEnPaysage({ typeOrientation: 'portrait-primary', largeurFenetre: 900, hauteurFenetre: 400 }), false);
  assert.equal(estEnPaysage({ largeurFenetre: 844, hauteurFenetre: 390 }), true);
  assert.equal(estEnPaysage({ largeurFenetre: 390, hauteurFenetre: 844 }), false);
  assert.equal(estEnPaysage({}), false);
  const base = { seuil: 600 };
  assert.equal(orientationBloquee({ ...base, largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'landscape-primary' }), true);
  assert.equal(orientationBloquee({ ...base, largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'portrait-primary' }), false);
  assert.equal(orientationBloquee({ ...base, largeurEcran: 1280, hauteurEcran: 800, typeOrientation: 'landscape-primary' }), false);
  assert.equal(orientationBloquee({ ...base, largeurEcran: 0, hauteurEcran: 0, typeOrientation: 'landscape-primary' }), false);
  assert.equal(orientationBloquee({}), false);
});

test('6. textes et icône', () => {
  assert.equal(TEXTE_ORIENTATION, 'Tourne ton téléphone pour jouer.');
  const spec = lire('docs/specs/lot-109.md');
  const ligne = spec.split('\n').find((l) => l.startsWith('| `telephone-tourne`'));
  const trace = ligne.split('|')[2].trim().replace(/^`|`$/g, '');
  assert.equal(ICONES['telephone-tourne'], trace);
  assert.equal(Object.keys(ICONES).length, 25); // lot 713 : son, son-coupe ; lot 312 : podium, notice ; lot 215 : vibration ; lot 303 : compte ; lot 216 : style // 12 + 3 icônes du lot 202 + 3 du lot 203
});

test('7. matiereDuFond', () => {
  assert.equal(matiereDuFond({ onglet: 'carte', ecranEnfantOuvert: false }), 'carte');
  assert.equal(matiereDuFond({ onglet: 'carte', ecranEnfantOuvert: true }), 'claire');
  for (const onglet of ['profil', 'modes', 'collection', 'admin', undefined]) {
    assert.equal(matiereDuFond({ onglet, ecranEnfantOuvert: false }), 'claire', String(onglet));
  }
});

test('8. structure', () => {
  const sansCommentaires = (f) => retirerCommentairesJs(lire(f));
  for (const f of js.filter((x) => !horsCoquille(x))) {
    const a = /\bscreen\./.test(sansCommentaires(f));
    assert.equal(a, f === 'client/coquille/orientation.js', `screen. dans ${f}`);
    if (/\bhistory\b/.test(sansCommentaires(f))) assert.equal(f, 'client/design/retour.js', `history dans ${f}`);
  }
  const fichiersDuLot = ['client/coquille/regles-orientation.js', 'client/coquille/orientation.js', 'client/navigation/fond.js'];
  for (const f of fichiersDuLot) assert.ok(!/localStorage|sessionStorage/.test(sansCommentaires(f)), f);
  const demarrage = lire('client/demarrage.js');
  assert.match(demarrage, /DEMARRAGES_BRANCHES = \[installerMatieres, demarrerOrientation,/);
  assert.equal(JSON.parse(lire('manifest.webmanifest')).orientation, 'any');
  const coquille = retirerCommentairesCss(lire('client/coquille/coquille.css'));
  for (const [, selecteurs, corps] of coquille.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/(^|[\s,])(html|body)\s*(,|$)/.test(selecteurs.trim()) || /^(html|body)\b/.test(selecteurs.trim())) {
      assert.ok(!corps.includes('var(--fond)'), `--fond dans ${selecteurs.trim()}`);
    }
  }
});
