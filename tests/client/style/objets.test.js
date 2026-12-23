// Tests 8 à 10 du lot 216 : les quinze objets cartoon et le choix du dessin d'après le style.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OBJETS_CARTOON } from '../../../client/design/objets-cartoon.js';
import { balisageDeLObjet, OBJETS_DE_PAILLASSE, objetParNom } from '../../../client/design/objets.js';
import { jetonsDuLot216 } from '../design/aides-css.js';

test('8. quinze objets, mêmes noms, tailles et poses', () => {
  assert.equal(OBJETS_CARTOON.length, 15);
  assert.deepEqual(OBJETS_CARTOON.map((o) => o.nom), OBJETS_DE_PAILLASSE.map((o) => o.nom));
  assert.ok(Object.isFrozen(OBJETS_CARTOON));
  for (const o of OBJETS_CARTOON) {
    assert.ok(Object.isFrozen(o) && Object.isFrozen(o.poseZoom) && Object.isFrozen(o.posePile), o.nom);
    const [x, y, largeur, hauteur] = o.vue.split(' ').map(Number);
    assert.deepEqual([x, y], [0, 0]);
    assert.deepEqual([o.largeur, o.hauteur], [Math.round(largeur * 0.62), Math.round(hauteur * 0.62)], o.nom);
    assert.deepEqual(Object.keys(o.poseZoom), ['x', 'y', 'rotation']);
    assert.deepEqual(Object.keys(o.posePile), ['x', 'y', 'rotation', 'echelle']);
    for (const v of [...Object.values(o.poseZoom), ...Object.values(o.posePile)]) assert.ok(Number.isFinite(v), o.nom);
  }
});

test('9. tracés : seulement des jetons du lot, aucun identifiant, un seul texte', () => {
  const permis = new Set([...jetonsDuLot216().map(([n]) => n).filter((n) => n.startsWith('--cartoon-')), '--police-manuscrite']);
  assert.equal(permis.size, 18);
  for (const { nom, trace } of OBJETS_CARTOON) {
    assert.ok(trace.startsWith('<g fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="stroke: var(--cartoon-contour)">') && trace.endsWith('</g>'), nom);
    assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(trace), `${nom} : couleur écrite`);
    for (const [, attribut, valeur] of trace.matchAll(/\s(fill|stroke)="([^"]*)"/g)) assert.equal(`${attribut}=${valeur}`, 'fill=none', nom);
    for (const [, , valeur] of trace.matchAll(/(fill|stroke): ([^;"]+)/g)) assert.match(valeur, /^(none|var\(--cartoon-[a-z0-9-]+\))$/, nom);
    for (const [, jeton] of trace.matchAll(/var\((--[\w-]+)\)/g)) assert.ok(permis.has(jeton), `${nom} : ${jeton}`);
    assert.ok(!/\sid=|clipPath|<use/.test(trace), nom);
    assert.equal(/<text/.test(trace), nom === 'papier', nom);
  }
  assert.ok(OBJETS_CARTOON.find((o) => o.nom === 'papier').trace.includes('>à revoir !</text>'));
});

test('10. le style choisit la liste ; sans style, l’objet sérieux', () => {
  const serieux = OBJETS_DE_PAILLASSE[0];
  assert.equal(objetParNom('tube'), serieux);
  assert.equal(objetParNom('tube', 'serieux'), serieux);
  assert.equal(objetParNom('tube', 'autre'), serieux);
  assert.equal(objetParNom('tube', 'cartoon'), OBJETS_CARTOON[0]);
  for (const style of ['serieux', 'cartoon']) assert.throws(() => objetParNom('inconnu', style), { code: 'objet_inconnu' });
  const { attributs, contenu } = balisageDeLObjet('tube', 'cartoon');
  assert.deepEqual([attributs.viewBox, attributs.width, attributs.height, attributs['aria-hidden']], ['0 0 200 300', 124, 186, 'true']);
  assert.equal(contenu, OBJETS_CARTOON[0].trace);
});
