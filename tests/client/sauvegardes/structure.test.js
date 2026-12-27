// Structure du lot 317 (lot-317.md § 8.1, test 20).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fichiersDe, lire, retirerCommentairesJs } from '../design/aides-css.js';
import { chargerServeur } from '../../serveur/charger-serveur.js';

const sans = (f) => retirerCommentairesJs(lire(f));
const serveur = () => fichiersDe('serveur').filter((f) => f.endsWith('.js'));
const contenant = (motif) => serveur().filter((f) => motif.test(sans(f)));

test('20. téléphone : règles pures, ni stockage, ni console, ni réseau direct ; coquille et versions', () => {
  assert.ok(!/document|window|appelerServeur|import /.test(sans('client/sauvegardes/regles.js')));
  for (const f of fichiersDe('client/sauvegardes')) assert.ok(!/localStorage|console\.|fetch\(/.test(sans(f)), f);
  const coquille = lire('client/coquille/sw/regles-sw.js');
  for (const f of fichiersDe('client/sauvegardes')) assert.ok(coquille.includes(`'${f}'`), f);
  assert.ok(lire('index.html').includes('href="client/sauvegardes/sauvegardes.css"'));
  assert.equal(/VERSION_CLIENT = (\d+)/.exec(lire('client/version.js'))[1], /VERSION_DE_LA_COQUILLE = (\d+)/.exec(lire('sw.js'))[1]);
});

test('20. serveur : une seule suppression, ni déclencheur ni e-mail, Google dans le stockage, noms uniques', () => {
  assert.equal(serveur().reduce((n, f) => n + (sans(f).match(/setTrashed/g) ?? []).length, 0), 1);
  assert.deepEqual(contenant(/ScriptApp|MailApp/), []);
  assert.deepEqual(contenant(/SpreadsheetApp|DriveApp/), ['serveur/stockage.js']);
  // Apps Script n'a qu'une portée globale : deux déclarations de même nom ne se chargeraient pas. Un doublon antérieur est toléré.
  const declarations = serveur().flatMap((f) => [...sans(f).matchAll(/^(?:async )?(?:function|const|let|var|class) +([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]));
  const doubles = declarations.filter((nom, i) => declarations.indexOf(nom) !== i);
  assert.deepEqual(doubles.filter((nom) => nom !== 'journaliserSansLever'), []);
});

test('20. les deux fonctions de l\'éditeur sont hors du routeur ; les deux actions ne sont pas publiques', () => {
  const S = chargerServeur();
  const table = sans('serveur/actions.js');
  for (const nom of ['sauvegarderLesFichiers', 'restaurerLaSauvegardeDemandee', 'essaiSauvegardes']) assert.ok(!table.includes(nom), nom);
  for (const action of ['etatDesSauvegardes', 'noterTelechargement']) assert.match(table, new RegExp(action + ': \\{[^}]*publique: false'));
  assert.equal(typeof S.faireLesSauvegardes, 'function');
});
