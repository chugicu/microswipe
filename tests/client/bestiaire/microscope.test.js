// Tests 16 et 17 du lot 210 : choix du dessin au microscope et dessin lui-même. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dessinDeLEspece, dessinerChamp } from '../../../client/bestiaire/microscope.js';
import { CODES_DE_DESSIN, empreinte } from '../../../client/bestiaire/regles.js';
import { jetonsDuLot210, lire, retirerCommentairesJs } from '../design/aides-css.js';
import { configDe, indexFictif, ligneDe, preparateur } from './aide.js';

const INDEX = indexFictif();
const r = (question, niveau = 'NIV-0003', rang = 0) => ({ question, niveau, rang });
const dessin = (espece, rencontres, index = INDEX, config = configDe(index)) => ({ ...dessinDeLEspece({ espece, rencontres, index, config, preparer: preparateur(index) }) });
const G = r('Q-000021');
const F = r('Q-000022');

test('16. dessinDeLEspece', () => {
  assert.deepEqual(dessin('EF-01', [G]), { type: 'generique' });
  assert.deepEqual(dessin('EF-01', [F]), { type: 'generique' });
  assert.deepEqual(dessin('EF-01', []), { type: 'generique' });
  assert.deepEqual(dessin('EF-01', [r('Q-000020'), G, F]), { type: 'bacille', gram: 'positif' });
  // Les questions sur une autre espèce ne comptent pas.
  assert.deepEqual(dessin('EF-02', [G, F]), { type: 'generique' });
  // EF-03 : sa forme (Valeur F4) n'a pas de dessin.
  const surEF03 = indexFictif((p) => {
    for (const id of ['Q-000021', 'Q-000022']) ligneDe(p.questions, id).Fait = 'Especes_fictives:EF-03';
    p.faits.Especes_fictives.push({ ...ligneDe(p.especes, 'EF-03') });
  });
  const prepare = preparateur(surEF03)('NIV-0003').questions.map((q) => q.id);
  assert.ok(prepare.includes('Q-000021') && prepare.includes('Q-000022'));
  assert.deepEqual(dessin('EF-03', [G, F], surEF03), { type: 'generique' });
  // Dessin nul.
  assert.deepEqual(dessin('EF-01', [G, F], INDEX, { ...configDe(INDEX), dessin: null }), { type: 'generique' });
  // Question de forme retirée de l'index.
  const sansForme = indexFictif((p) => {
    p.questions = p.questions.filter((q) => q.ID !== 'Q-000022');
  });
  assert.deepEqual(dessin('EF-01', [G, F], sansForme), { type: 'generique' });
  // Colonne de forme non servie.
  const nonServie = indexFictif((p) => {
    delete ligneDe(p.especes, 'EF-01')['Colonne F'];
  });
  assert.deepEqual(dessin('EF-01', [G, F], nonServie), { type: 'generique' });
});

const compter = (svg, motif) => (svg.match(motif) ?? []).length;
const groupes = (svg) => svg.split('<g class="groupe">').slice(1).map((g) => compter(g.split('</g>')[0], /<circle /g));

test('17. dessinerChamp', () => {
  const graine = empreinte('EF-01');
  const vrai = { type: 'bacille', gram: 'positif' };
  assert.equal(dessinerChamp({ dessin: vrai, couleur: 3, graine }), dessinerChamp({ dessin: vrai, couleur: 3, graine }));
  assert.notEqual(dessinerChamp({ dessin: vrai, couleur: 3, graine }), dessinerChamp({ dessin: vrai, couleur: 3, graine: empreinte('EF-02') }));
  // Générique : 14 ovales de rapport 1,4.
  const generique = dessinerChamp({ dessin: { type: 'generique' }, couleur: 2, graine });
  assert.match(generique, /viewBox="0 0 240 240"/);
  assert.equal(compter(generique, /<ellipse class="bacterie" [^>]*rx="9\.5" ry="6\.8"/g), 14);
  assert.ok(Math.abs(9.5 / 6.8 - 1.4) < 0.01);
  assert.match(generique, /fill: var\(--liquide-2\)/);
  // Chaque code : le nombre d'éléments du tableau du § 6.17.
  for (const gram of ['positif', 'negatif']) {
    const de = (type) => dessinerChamp({ dessin: { type, gram }, couleur: 1, graine });
    assert.equal(compter(de('cocci'), /<circle class="bacterie" [^>]*r="6"/g), 16);
    const amas = groupes(de('cocci-amas'));
    assert.equal(amas.length, 3);
    for (const n of amas) assert.ok(n >= 5 && n <= 7, `amas de ${n}`);
    const chainettes = groupes(de('cocci-chainette'));
    assert.equal(chainettes.length, 3);
    for (const n of chainettes) assert.ok(n >= 4 && n <= 6, `chaînette de ${n}`);
    const diplo = de('diplocoque');
    assert.equal(compter(diplo, /<g class="bacterie"/g), 7);
    assert.equal(compter(diplo, /<path /g), 14);
    assert.equal(compter(de('bacille'), /<rect class="bacterie" [^>]*width="28" height="10" rx="5"/g), 14);
    assert.equal(compter(de('coccobacille'), /<rect class="bacterie" [^>]*width="15" height="11" rx="5\.5"/g), 16);
    assert.equal(compter(de('spirale'), /<g class="bacterie"/g), 6);
    for (const code of CODES_DE_DESSIN) {
      const svg = de(code);
      assert.match(svg, new RegExp(`var\\(--gram-${gram}\\)`), code);
      assert.ok(!/--liquide-/.test(svg), code);
    }
  }
  // Aucune couleur hors des jetons du § 6.1.
  const permis = new Set(jetonsDuLot210().map(([nom]) => nom));
  for (const type of ['generique', ...CODES_DE_DESSIN]) {
    for (const couleur of [1, 8]) {
      const svg = dessinerChamp({ dessin: { type, gram: 'negatif' }, couleur, graine });
      assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgb|hsl/.test(svg.replace(/url\(#[^)]*\)/g, '')), type);
      for (const [, nom] of svg.matchAll(/var\((--[a-z0-9-]+)\)/g)) assert.ok(permis.has(nom), `${type} : ${nom}`);
    }
  }
  // Aucun Math.random : ni dans le fichier, ni à l'exécution.
  assert.ok(!/Math\.random/.test(retirerCommentairesJs(lire('client/bestiaire/microscope.js'))));
  const original = Math.random;
  Math.random = () => {
    throw new Error('Math.random appelé');
  };
  try {
    for (const type of ['generique', ...CODES_DE_DESSIN]) dessinerChamp({ dessin: { type, gram: 'positif' }, couleur: 1, graine: 7 });
  } finally {
    Math.random = original;
  }
});
