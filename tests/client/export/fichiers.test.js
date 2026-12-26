// Texte CSV et archive ZIP de l'export (lot-314.md § 8.1, tests 19 et 20).
import test from 'node:test';
import assert from 'node:assert/strict';
import { archiveZip, celluleCsv, crc32, texteCsv } from '../../../client/export/fichiers.js';

test('19. cellules et texte CSV', () => {
  assert.equal(celluleCsv(null), '');
  assert.equal(celluleCsv(undefined), '');
  assert.equal(celluleCsv(-2.5), '-2,5');
  assert.equal(celluleCsv('a;b'), '"a;b"');
  assert.equal(celluleCsv('dit "x"'), '"dit ""x"""');
  assert.equal(celluleCsv('ligne 1\nligne 2'), '"ligne 1\nligne 2"');
  for (const debut of ['=', '+', '-', '@']) assert.equal(celluleCsv(`${debut}1`), `'${debut}1`);
  assert.equal(texteCsv({ colonnes: ['A', 'B'], lignes: [[1, null]] }), '\uFEFFA;B\r\n1;\r\n');
});

test('20. crc32 et archive : signatures, tailles, positions, nom accentué, fichier vide', () => {
  const octets = (t) => new TextEncoder().encode(t);
  assert.equal(crc32(octets('123456789')), 0xCBF43926);
  const fichiers = [{ nom: 'dossier/é.csv', octets: octets('abc') }, { nom: 'dossier/vide.csv', octets: new Uint8Array(0) }];
  const zip = archiveZip(fichiers);
  const vue = new DataView(zip.buffer);
  const fin = zip.length - 22;
  assert.equal(vue.getUint32(fin, true), 0x06054B50);
  assert.equal(vue.getUint16(fin + 10, true), 2);
  let position = vue.getUint32(fin + 16, true);
  assert.equal(position + vue.getUint32(fin + 12, true), fin);
  for (const f of fichiers) {
    const nom = octets(f.nom);
    assert.equal(vue.getUint32(position, true), 0x02014B50);
    assert.equal(vue.getUint16(position + 8, true), 0x0800);
    assert.equal(vue.getUint32(position + 24, true), f.octets.length);
    assert.equal(vue.getUint16(position + 28, true), nom.length);
    const local = vue.getUint32(position + 42, true);
    assert.equal(vue.getUint32(local, true), 0x04034B50);
    assert.equal(vue.getUint32(local + 14, true), crc32(f.octets));
    const debut = local + 30 + nom.length;
    assert.deepEqual(zip.slice(local + 30, debut), nom);
    assert.deepEqual(zip.slice(debut, debut + f.octets.length), f.octets);
    position += 46 + nom.length;
  }
});
