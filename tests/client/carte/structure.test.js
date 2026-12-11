// Tests 14 et 15 du lot 202 : structure des fichiers, objets de paillasse.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fichiersDe, lire, retirerCommentairesJs } from '../design/aides-css.js';
import { OBJETS_DE_PAILLASSE, balisageDeLObjet, objetParNom } from '../../../client/design/objets.js';

const FICHIERS_DU_LOT = [
  ...fichiersDe('client/carte'), 'client/contenu/index-en-cours.js',
  'client/design/objets.js', 'client/design/pastille-etat.js', 'client/design/annonce.js',
].filter((f) => f.endsWith('.js'));
const sans = (f) => retirerCommentairesJs(lire(f));

test('14. structure', () => {
  for (const f of FICHIERS_DU_LOT) {
    assert.ok(!/\bhistory\b|localStorage|sessionStorage|Math\.random|indexedDB/.test(sans(f)), f);
  }
  for (const f of ['regles-strie', 'regles-carte', 'camera']) {
    assert.ok(!/\bdocument\b|\bwindow\b/.test(sans(`client/carte/${f}.js`)), `${f} touche la page`);
  }
  for (const f of fichiersDe('client/carte')) assert.ok(!/MON-|NIV-/.test(lire(f)), `${f} : identifiant de monde ou de niveau`);
  const index = lire('index.html');
  assert.ok(index.indexOf('href="client/carte/carte.css"') > index.indexOf('href="client/navigation/navigation.css"') && index.includes('client/carte/carte.css'));
  const demarrage = lire('client/demarrage.js');
  assert.match(demarrage, /DEMARRAGES_BRANCHES = \[installerMatieres, demarrerOrientation,/);
  assert.ok(demarrage.indexOf('demarrerIndexEnCours,') < demarrage.indexOf('demarrerCarte,'));
  // seul index-en-cours.js appelle indexerPaquet (hors du moteur) ; lot 213 : le mode test indexe le paquet « admin » (lot-213.md § 6.3)
  for (const f of fichiersDe('client').filter((x) => x.endsWith('.js') && !x.startsWith('client/jeu/moteur/'))) {
    const appelle = /\bindexerPaquet\(/.test(sans(f));
    assert.equal(appelle, f === 'client/contenu/index-en-cours.js' || f === 'client/mode-test/mode-test.js', f);
  }
});

const PALETTE = new Set([
  'objet-ombre', 'objet-fonce', 'objet-metal', 'objet-clair', 'objet-verre', 'objet-verre-bord', 'objet-tube', 'objet-tube-bord', 'objet-papier', 'objet-trait',
  'objet-liquide', 'objet-reflet', 'objet-reflet-doux', 'objet-ombre-interne', 'encre', 'encre-haut', 'bleu', 'orange', 'creme', 'surface', 'texte-2',
  'faux', // la tache rouge de la cassette, demandée par l'auteur (hors liste du § 6.1)
]);

test('15. objets de paillasse', () => {
  assert.deepEqual(OBJETS_DE_PAILLASSE.map((o) => o.nom), ['tube', 'anse', 'lame', 'stylo', 'sachet', 'cassette', 'pipette', 'disques', 'pince', 'gants', 'ecouvillon', 'hemoculture', 'lunettes', 'papier', 'tasse']);
  const spec = lire('docs/specs/lot-202.md');
  for (const o of OBJETS_DE_PAILLASSE) {
    assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgb\(|rgba\(|hsl\(/.test(o.trace), `${o.nom} : couleur écrite`);
    assert.ok(!/\s(?:fill|stroke)="(?!none")/.test(o.trace), `${o.nom} : attribut fill ou stroke`);
    for (const [, jeton] of o.trace.matchAll(/var\(--([a-z0-9-]+)\)/g)) assert.ok(PALETTE.has(jeton), `${o.nom} : ${jeton} hors palette`);
    assert.ok(Math.max(o.largeur, o.hauteur) >= 150 || ['tube', 'anse', 'lame', 'stylo'].includes(o.nom) || Math.max(o.largeur, o.hauteur) <= 200, o.nom);
    assert.ok((o.trace.match(/<(?:path|rect|circle|ellipse)\b/g) ?? []).length <= 12, `${o.nom} : trop d'éléments`);
    assert.ok(!/<text\b/.test(o.trace), `${o.nom} : texte lisible`);
  }
  // Les nouveaux : le plus grand côté entre 150 et 200.
  for (const o of OBJETS_DE_PAILLASSE.slice(4)) assert.ok(Math.max(o.largeur, o.hauteur) >= 150 && Math.max(o.largeur, o.hauteur) <= 200, o.nom);
  // Les quatre de la toile : taille, poses et éléments du tableau du § 6.9.
  const tailles = { tube: [44, 176], anse: [40, 200], lame: [176, 60], stylo: [190, 24] };
  for (const [nom, [l, h]] of Object.entries(tailles)) assert.deepEqual([objetParNom(nom).largeur, objetParNom(nom).hauteur], [l, h]);
  assert.deepEqual({ ...objetParNom('tube').poseZoom }, { x: 2, y: 150, rotation: 18 });
  assert.deepEqual({ ...objetParNom('stylo').posePile }, { x: 20, y: 192, rotation: -22, echelle: 1.2 });
  const t = objetParNom('tube').trace;
  for (const morceau of ['x="9" y="2" width="26" height="22" rx="4"', 'M12 24v130a10 10 0 0 0 20 0V24z', 'M12.7 110v44a9.3 9.3 0 0 0 18.6 0v-44z', 'M16 30v118', 'var(--bleu)', 'var(--objet-liquide)']) assert.ok(t.includes(morceau), morceau);
  assert.ok(objetParNom('lame').trace.includes('M130 20q6-3 12 0t12 0M130 30q8-3 16 0t10 0'));
  assert.ok(objetParNom('stylo').trace.includes('M8 12l16-7h120v14H24z'));
  assert.ok(objetParNom('anse').trace.includes('M20 118V22'));
  // le tableau du § 6.9 est bien celui de la spec
  assert.ok(spec.includes('| 15 | `tasse` |'));
  assert.throws(() => balisageDeLObjet('inconnu'), { code: 'objet_inconnu' });
  const b = balisageDeLObjet('tube');
  assert.equal(b.attributs['aria-hidden'], 'true'); assert.equal(b.attributs.focusable, 'false');
  assert.ok(Object.isFrozen(OBJETS_DE_PAILLASSE));
});
