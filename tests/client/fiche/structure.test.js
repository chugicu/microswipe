// Tests 1 à 3, 13 et 14 du lot 203 : jetons, icônes, contrastes, filtre de grain et focus sombre, structure du lot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { balisageDesMatieres, FILTRES_DE_MATIERE } from '../../../client/design/matieres.js';
import { ICONES } from '../../../client/design/icones.js';
import { contraste, fichiersDe, jetonsDuCss, jetonsDuLot203, jetonsDuLot204, jetonsDuLot205, jetonsDuLot206, jetonsDuLot207, jetonsDuLot210, jetonsDuLot212, jetonsDuLot215, jetonsDuLot303, jetonsDuLot216, jetonsDuLot311, jetonsDuLot315, lire, normaliser, retirerCommentairesCss, retirerCommentairesJs } from '../design/aides-css.js';

const css = jetonsDuCss();
const valeur = (nom) => css.find(([n]) => n === nom)[1];

test('1. jetons du lot 203 : à la fin de jetons.css, dans l’ordre du tableau', () => {
  const attendu = jetonsDuLot203();
  assert.ok(attendu.length >= 60);
  // Le lot 204 ajoute ses jetons après ceux du lot 203 : les nôtres sont juste avant les siens.
  const suivants = jetonsDuLot204().length + jetonsDuLot205().length + jetonsDuLot206().length + jetonsDuLot207().length + jetonsDuLot210().length + jetonsDuLot212().length + jetonsDuLot215().length + jetonsDuLot303().length + jetonsDuLot216().length + jetonsDuLot311().length + jetonsDuLot315().length; // lots 204 à 207 et 210
  assert.deepEqual(css.slice(-attendu.length - suivants, -suivants).map(([n]) => n), attendu.map(([n]) => n));
  for (const [nom, v] of attendu) assert.equal(normaliser(valeur(nom)), normaliser(v), nom);
});

test('2. icônes fermer, cadenas, coche', () => {
  const spec = lire('docs/specs/lot-203.md');
  const section = spec.slice(spec.indexOf('### 6.10 Icônes ajoutées'), spec.indexOf('### 6.11'));
  for (const ligne of section.split('\n')) {
    if (!ligne.startsWith('| `')) continue;
    const cellules = ligne.trim().slice(1, -1).split('|').map((c) => c.trim());
    const nom = /`([a-z-]+)`/.exec(cellules[0])[1];
    if (nom === 'Nom') continue;
    assert.equal(ICONES[nom], cellules[1].replace(/^`|`$/g, ''), nom);
  }
  for (const nom of ['fermer', 'cadenas', 'coche']) assert.ok(ICONES[nom], nom);
  assert.equal(Object.keys(ICONES).length, 25); // lot 713 : son, son-coupe ; lot 312 : podium, notice ; lot 215 : vibration ; lot 303 : compte ; lot 216 : style
});

test('3. contrastes de la fiche du boss et du tampon', () => {
  assert.ok(contraste(valeur('--orange'), valeur('--encre')) >= 3, '--orange sur --encre (anneau de focus)');
  assert.ok(contraste(valeur('--condition-remplie'), valeur('--encre')) >= 3, 'pastille remplie');
  assert.ok(contraste(valeur('--orange-sur-encre'), valeur('--encre')) >= 4.5);
  assert.ok(contraste(valeur('--gris-sur-encre'), valeur('--encre')) >= 4.5);
  assert.ok(contraste(valeur('--surface'), valeur('--condition-remplie')) >= 3, 'coche sur pastille');
  assert.ok(contraste(valeur('--orange-texte'), valeur('--orange-clair')) >= 4.5, 'tampon');
  assert.ok(contraste(valeur('--creme'), valeur('--encre')) >= 4.5, 'étiquette de mécanique');
});

test('13. matières : grain de la paillasse sombre et focus sombre', () => {
  assert.equal(FILTRES_DE_MATIERE.length, 4);
  const grain = FILTRES_DE_MATIERE[3];
  assert.equal(grain.id, 'matiere-grain-sombre');
  for (const v of ['type="fractalNoise"', 'baseFrequency=".85"', 'numOctaves="2"', 'seed="7"', '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .06 0']) assert.ok(grain.interne.includes(v), v);
  assert.ok(balisageDesMatieres().includes('id="matiere-grain-sombre"'));
  const composants = retirerCommentairesCss(lire('client/design/composants.css'));
  assert.match(composants, /\.paillasse-sombre::before\s*\{[^}]*filter:\s*url\(#matiere-grain-sombre\)/);
  const focus = /\.paillasse-sombre :focus-visible\s*\{([^}]*)\}/.exec(composants)[1];
  assert.match(focus, /var\(--anneau-focus-sombre\)/);
  assert.match(focus, /var\(--focus-sombre\)/);
  assert.match(focus, /outline-offset:\s*var\(--decalage-focus-sombre\)/);
});

const DU_LOT = [
  'client/fiche/regles-fiche.js', 'client/fiche/gestes-mimes.js', 'client/fiche/dessin-fiche.js', 'client/fiche/fiche-du-niveau.js',
  'client/design/medaillon.js', 'client/design/tampon.js', 'client/design/regles-continuite.js', 'client/progression/regles-du-boss.js',
];

test('14. structure du lot', () => {
  for (const f of DU_LOT) {
    const texte = retirerCommentairesJs(lire(f));
    assert.ok(!/\bhistory\b|localStorage|sessionStorage|indexedDB|Math\.random|creerPartie/.test(texte), f);
  }
  const fiche = retirerCommentairesJs(lire('client/design/fiche.js'));
  assert.ok(!/\bhistory\b|localStorage|sessionStorage|indexedDB|Math\.random|creerPartie/.test(fiche), 'fiche.js');
  for (const f of ['client/fiche/regles-fiche.js', 'client/design/regles-continuite.js', 'client/progression/regles-du-boss.js']) {
    assert.ok(!/\bdocument\b|\bwindow\b/.test(retirerCommentairesJs(lire(f))), `${f} touche la page`);
  }
  for (const f of fichiersDe('client/fiche')) assert.ok(!/MON-|NIV-/.test(lire(f)), `${f} : identifiant de monde ou de niveau`);
  const index = lire('index.html');
  assert.ok(index.indexOf('href="client/fiche/fiche.css"') > index.indexOf('href="client/carte/carte.css"') && index.includes('client/fiche/fiche.css'));
  const demarrage = lire('client/demarrage.js');
  assert.match(demarrage, /DEMARRAGES_BRANCHES = \[installerMatieres, demarrerOrientation,/);
  // Le lot 204 ajoute demarrerJeu à la suite de demarrerFiche.
  assert.match(demarrage, /demarrerCarte, demarrerFiche(, demarrerJeu(, demarrerFin(, demarrerProgression(, demarrerReprise(, demarrerBestiaire(, demarrerRevelation(, demarrerAnimationsDeLaCarte(, demarrerVibration(, demarrerStyle(, demarrerSynchronisation(, demarrerEtatDeLInterne(, demarrerSignalement)?)?)?)?)?)?)?)?)?)?)?)?\]/); // lots 207 à 212
  // Seule retouche de source.js : lireLaSource ; les exports du lot 202 sont tous là.
  const source = lire('client/carte/source.js');
  for (const nom of ['evenements', 'definirSourceDeLaCarte', 'sourceDeLaCarte', 'definirActionDuNiveau', 'actionDuNiveau', 'lireLaSource']) {
    assert.match(source, new RegExp(`export (function|const) ${nom}\\b`), nom);
  }
});
