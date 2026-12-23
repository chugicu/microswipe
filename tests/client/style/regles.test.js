// Tests 1 et 2 du lot 216 : règles pures du style des dessins et style en cours.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as style from '../../../client/design/style-des-dessins.js';
import { choixDuMenu, CLE_DU_STYLE, ligneDePreference, ligneDeProfil, lireStyle, OBJETS_DE_L_APERCU, ORDRE_DE_LA_LIGNE, TEXTES_DU_STYLE } from '../../../client/style/regles.js';
import { lire } from '../design/aides-css.js';

test('1. lecture de la préférence, lignes, choix et textes', () => {
  for (const valeur of ['serieux', 'cartoon']) assert.equal(lireStyle({ style: valeur }), valeur);
  for (const ligne of [undefined, null, {}, { style: 'autre' }, { style: 3 }]) assert.equal(lireStyle(ligne), 'cartoon');
  assert.equal(CLE_DU_STYLE, 'style-des-dessins');
  assert.equal(ORDRE_DE_LA_LIGNE, 45);
  assert.deepEqual([...OBJETS_DE_L_APERCU], ['tube', 'tasse']);
  assert.deepEqual(ligneDePreference('serieux', '2026-12-22T10:00:00.000Z'), { cle: 'style-des-dessins', style: 'serieux', modifieeLe: '2026-12-22T10:00:00.000Z' });
  assert.deepEqual(ligneDeProfil('serieux'), { icone: 'style', texte: 'Style des dessins : sérieux' });
  assert.deepEqual(ligneDeProfil('cartoon'), { icone: 'style', texte: 'Style des dessins : cartoon' });
  for (const choisi of ['serieux', 'cartoon']) {
    assert.deepEqual(choixDuMenu(choisi), [
      { valeur: 'serieux', libelle: 'Sérieux', choisi: choisi === 'serieux' },
      { valeur: 'cartoon', libelle: 'Cartoon', choisi: choisi === 'cartoon' },
    ]);
  }
  const spec = lire('docs/specs/lot-216.md');
  const attendus = {};
  for (const m of spec.slice(spec.indexOf('### 6.2 Textes'), spec.indexOf('### 6.3')).matchAll(/^\| `(\w+)` \| `([^`]+)` \|/gm)) attendus[m[1]] = m[2];
  assert.equal(Object.keys(attendus).length, 7);
  assert.deepEqual({ ...TEXTES_DU_STYLE }, attendus);
  assert.ok(Object.isFrozen(TEXTES_DU_STYLE) && Object.isFrozen(OBJETS_DE_L_APERCU));
});

test('2. style en cours : cartoon au départ, un événement par vrai changement', () => {
  assert.equal(style.styleDesDessins(), 'cartoon');
  assert.deepEqual([...style.STYLES_DES_DESSINS], ['serieux', 'cartoon']);
  assert.ok(Object.isFrozen(style.STYLES_DES_DESSINS));
  let changements = 0;
  style.evenementsDuStyle.addEventListener('style-change', () => { changements += 1; });
  style.definirStyleDesDessins('serieux');
  assert.equal(style.styleDesDessins(), 'serieux');
  assert.equal(changements, 1);
  for (const sansEffet of ['serieux', 'autre', undefined, 3]) style.definirStyleDesDessins(sansEffet);
  assert.equal(style.styleDesDessins(), 'serieux');
  assert.equal(changements, 1);
});
