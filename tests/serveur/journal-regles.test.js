// Noms du journal et lecture d'un intervalle de lignes (lot-314.md § 8.1, tests 1 et 2).
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { S, code } from './aide-export.js';

test('1. listerAnneesDuJournal', () => {
  assert.deepEqual(S.listerAnneesDuJournal(['JOURNAL_2028', 'JOURNAL_2027', 'ID_CONTENU', 'JOURNAL_27', 'ESSAI_JOURNAL_2027']), [2027, 2028]);
});

// Le vrai serveur/stockage.js sur une feuille en mémoire.
function stockageSur(lignes) {
  const plages = [];
  const feuille = {
    getLastRow: () => lignes.length,
    getLastColumn: () => lignes[0].length,
    getRange(l, c, nl, nc) {
      plages.push([l, c, nl, nc]);
      const valeurs = () => lignes.slice(l - 1, l - 1 + nl).map((x) => x.slice(c - 1, c - 1 + nc));
      return { getValues: valeurs, getDisplayValues: valeurs };
    },
  };
  const contexte = vm.createContext({
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => feuille }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) },
    ...S,
  });
  vm.runInContext(readFileSync(new URL('../../serveur/stockage.js', import.meta.url), 'utf8'), contexte);
  return { contexte, plages };
}

test('2. lireIntervalle : une seule plage, bornée ; colonnes dans un autre ordre ; colonne absente', () => {
  const { contexte, plages } = stockageSur([['A', 'B', 'C', 'D'], [1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]);
  plages.length = 0;
  const r = contexte.lireIntervalle('f', 'Reponses', ['C', 'B'], 3, 10);
  assert.deepEqual(JSON.parse(JSON.stringify(r)), [{ C: 7, B: 6 }, { C: 11, B: 10 }]);
  assert.deepEqual(plages.filter((p) => p[0] > 1), [[3, 2, 2, 2]]);
  assert.deepEqual(JSON.parse(JSON.stringify(contexte.lireIntervalle('f', 'Reponses', ['A'], 5, 10))), []);
  assert.equal(code(() => contexte.lireIntervalle('f', 'Reponses', ['Z'], 2, 10)), 'colonne_introuvable');
});
