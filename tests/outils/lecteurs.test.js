// Tests du lot 214 : lecture d'une archive zip, d'un classeur .xlsx, et passage au contenu brut (tests 1 à 5). Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { contenuDuClasseur, ongletEnObjets } from '../../outils/classeur-en-contenu.js';
import { lireClasseur } from '../../outils/xlsx.js';
import { lireArchive } from '../../outils/zip.js';
import { chargerServeur } from '../serveur/charger-serveur.js';
import {
  fabriquerXlsx,
  fabriquerZip,
  ongletsDepuisContenu,
  xmlDeFeuille,
  xmlDesRelations,
  xmlDuClasseur,
} from './fabrique-classeur.js';

const { contenuFictifDEssai } = chargerServeur();
const illisible = (fonction) => assert.throws(fonction, (erreur) => erreur.code === 'classeur_illisible');

const FICHIERS = [
  { nom: 'a.txt', octets: 'Valeur A1 '.repeat(50) },
  { nom: 'dossier/b.xml', octets: '<x>Bactérie A</x>' },
];

test('1. zip : stockée et deflate rendent les mêmes octets ; descripteur lu ; archives fautives → classeur_illisible', () => {
  const stockee = lireArchive(fabriquerZip(FICHIERS.map((f) => ({ ...f, methode: 0 }))));
  const deflate = lireArchive(fabriquerZip(FICHIERS.map((f) => ({ ...f, methode: 8 }))));
  assert.deepEqual([...stockee.keys()], ['a.txt', 'dossier/b.xml']);
  for (const { nom, octets } of FICHIERS) {
    assert.ok(stockee.get(nom).equals(Buffer.from(octets)));
    assert.ok(deflate.get(nom).equals(Buffer.from(octets)));
  }
  const avecDescripteur = lireArchive(fabriquerZip([{ ...FICHIERS[0], methode: 8, descripteur: true }, FICHIERS[1]]));
  assert.ok(avecDescripteur.get('a.txt').equals(Buffer.from(FICHIERS[0].octets)));

  illisible(() => lireArchive(fabriquerZip([{ ...FICHIERS[0], crcFaux: true }])));
  illisible(() => lireArchive(fabriquerZip([{ ...FICHIERS[0], tailleFausse: true }])));
  illisible(() => lireArchive(fabriquerZip([{ ...FICHIERS[0], methode: 12 }])));
  illisible(() => lireArchive(fabriquerZip([{ ...FICHIERS[0], chiffre: true }])));
  illisible(() => lireArchive(fabriquerZip(FICHIERS, { zip64: true })));
  const entiere = fabriquerZip(FICHIERS);
  illisible(() => lireArchive(entiere.subarray(0, entiere.length - 30)));
  illisible(() => lireArchive(entiere.subarray(0, 40)));
  illisible(() => lireArchive(Buffer.from('Ceci est un texte quelconque, pas une archive.')));
  illisible(() => lireArchive(Buffer.alloc(0)));
});

// Classeur d'une seule feuille écrite à la main (lignesXml), avec ses chaînes partagées.
function classeurBrut(lignesXml, partagees = []) {
  const sst = `<?xml version="1.0"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${partagees.join('')}</sst>`;
  return fabriquerZip([
    { nom: 'xl/workbook.xml', octets: xmlDuClasseur([{ nom: 'Feuille', rId: 'rId1' }]) },
    { nom: 'xl/_rels/workbook.xml.rels', octets: xmlDesRelations([{ rId: 'rId1', cible: 'worksheets/sheet1.xml' }]) },
    { nom: 'xl/sharedStrings.xml', octets: sst },
    { nom: 'xl/worksheets/sheet1.xml', octets: xmlDeFeuille(lignesXml) },
  ]);
}

test('2. classeur, cellules : partagées et en ligne, texte enrichi, entités, colonnes, nombres, booléen, erreur, formule', () => {
  const lignes = [['ID', 'Libellé', 'Colonne A'], ['FF-01', 'Bactérie A', 'Valeur A1'], ['FF-02', '', 'Valeur & <A2>']];
  const partagees = lireClasseur(fabriquerXlsx([{ nom: 'Faits_fictifs', lignes }], { chainesPartagees: true }));
  const enLigne = lireClasseur(fabriquerXlsx([{ nom: 'Faits_fictifs', lignes }], { chainesPartagees: false, compression: 'deflate' }));
  assert.deepEqual(partagees.onglets, [{ nom: 'Faits_fictifs', lignes }]);
  assert.deepEqual(enLigne.onglets, partagees.onglets);
  assert.deepEqual(partagees.signalements, []);

  const enrichi = lireClasseur(classeurBrut(
    '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c><c r="AA1" t="inlineStr"><is><t>Valeur</t><r><t> A1</t></r></is></c></row>',
    [
      '<si><r><t>Bacté</t></r><r><t xml:space="preserve">rie A</t></r><rPh sb="0" eb="1"><t>phonétique</t></rPh></si>',
      '<si><t>A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos; &#233; &#xE9;_x000D_ _x005F_x000D_</t></si>',
    ],
  ));
  const premiere = enrichi.onglets[0].lignes[0];
  assert.equal(premiere.length, 27);
  assert.equal(premiere[0], 'Bactérie A');
  assert.equal(premiere[1], '');
  assert.equal(premiere[2], 'A & B <C> "D" \'E\' é é\r _x000D_');
  assert.equal(premiere[26], 'Valeur A1');

  const types = lireClasseur(classeurBrut([
    '<row r="1"><c r="A1"><v>34</v></c><c r="B1" t="n"><v>0.5</v></c><c r="C1"><v>1E-3</v></c></row>',
    '<row r="3"><c r="A3" t="b"><v>1</v></c><c r="B3" t="b"><v>0</v></c><c r="C3" t="e"><v>#N/A</v></c>',
    '<c r="D3" t="str"><f>A1&amp;B1</f><v>texte calculé</v></c><c r="E3"><f>1+1</f><v>2</v></c></row>',
  ].join('')));
  const [l1, l2, l3] = types.onglets[0].lignes;
  assert.deepEqual(l1, ['34', '0.5', '0.001']);
  assert.deepEqual(l2, []);
  assert.deepEqual(l3, ['VRAI', 'FAUX', '', 'texte calculé', '2']);
  assert.deepEqual(types.signalements, [
    { type: 'nombre_en_notation_scientifique', onglet: 'Feuille', ligne: 1, colonne: 3 },
    { type: 'cellule_booleenne', onglet: 'Feuille', ligne: 3, colonne: 1 },
    { type: 'cellule_booleenne', onglet: 'Feuille', ligne: 3, colonne: 2 },
    { type: 'cellule_en_erreur', onglet: 'Feuille', ligne: 3, colonne: 3 },
    { type: 'formule', onglet: 'Feuille', ligne: 3, colonne: 4 },
    { type: 'formule', onglet: 'Feuille', ligne: 3, colonne: 5 },
  ]);
  for (const s of types.signalements) assert.deepEqual(Object.keys(s), ['type', 'onglet', 'ligne', 'colonne']);

  illisible(() => lireClasseur(classeurBrut('<row r="1"><c r="A1" t="s"><v>5</v></c></row>', ['<si><t>seule</t></si>'])));
});

test('3. classeur, feuilles : ordre de <sheets>, cible absolue, feuille manquante', () => {
  const feuille = (texte) => xmlDeFeuille(`<row r="1"><c r="A1" t="inlineStr"><is><t>${texte}</t></is></c></row>`);
  const archive = fabriquerZip([
    { nom: 'xl/worksheets/sheet1.xml', octets: feuille('un') },
    { nom: 'xl/worksheets/sheet2.xml', octets: feuille('deux') },
    { nom: 'xl/workbook.xml', octets: xmlDuClasseur([{ nom: 'Deuxième', rId: 'rId2' }, { nom: 'Premier', rId: 'rId1' }]) },
    {
      nom: 'xl/_rels/workbook.xml.rels',
      octets: xmlDesRelations([{ rId: 'rId1', cible: 'worksheets/sheet1.xml' }, { rId: 'rId2', cible: '/xl/worksheets/sheet2.xml' }]),
    },
  ]);
  const lu = lireClasseur(archive);
  assert.deepEqual(lu.onglets, [{ nom: 'Deuxième', lignes: [['deux']] }, { nom: 'Premier', lignes: [['un']] }]);

  const manquante = fabriquerZip([
    { nom: 'xl/workbook.xml', octets: xmlDuClasseur([{ nom: 'Premier', rId: 'rId1' }]) },
    { nom: 'xl/_rels/workbook.xml.rels', octets: xmlDesRelations([{ rId: 'rId1', cible: 'worksheets/sheet9.xml' }]) },
  ]);
  illisible(() => lireClasseur(manquante));
  illisible(() => lireClasseur(fabriquerZip([{ nom: 'autre.txt', octets: 'x' }])));
});

test('4. ongletEnObjets : en-têtes nettoyés, colonne sans en-tête ignorée, lignes vides retirées, numéros, doublons', () => {
  const objets = ongletEnObjets({
    nom: 'Faits_fictifs',
    lignes: [
      [' ID ', '', 'Colonne A ', 'Libellé'],
      ['FF-01', 'ignorée', 'Valeur A1'],
      [],
      ['', '', '  ', ''],
      ['FF-02', '', 'Valeur A2', 'Bactérie B'],
    ],
  });
  assert.deepEqual(objets.enTete, ['ID', 'Colonne A', 'Libellé']);
  assert.deepEqual(objets.enDouble, []);
  assert.deepEqual(objets.lignes, [
    { numero: 2, valeurs: { ID: 'FF-01', 'Colonne A': 'Valeur A1', 'Libellé': '' } },
    { numero: 5, valeurs: { ID: 'FF-02', 'Colonne A': 'Valeur A2', 'Libellé': 'Bactérie B' } },
  ]);
  assert.deepEqual(ongletEnObjets({ nom: 'x', lignes: [['ID', 'Colonne A', ' Colonne A']] }).enDouble, ['Colonne A']);
});

const classeurDuContenu = (contenu, ajouts = []) => ({ onglets: [...ongletsDepuisContenu(contenu), ...ajouts], signalements: [] });
const types = (signalements) => signalements.map((s) => s.type);

test('5. contenuDuClasseur : onglets manquants, en double, ignorés, faits absents, identifiants, références, Sources facultatif', () => {
  const contenu = contenuFictifDEssai();
  for (const nom of ['Mondes', 'Niveaux', 'Composition', 'Questions', 'Reglages']) {
    const classeur = classeurDuContenu(contenu);
    classeur.onglets = classeur.onglets.filter((o) => o.nom !== nom);
    assert.throws(() => contenuDuClasseur(classeur), (e) => e.code === 'onglet_manquant' && e.onglet === nom);
  }
  const doublon = classeurDuContenu(contenu);
  doublon.onglets.find((o) => o.nom === 'Niveaux').lignes[0].push('Titre');
  assert.throws(() => contenuDuClasseur(doublon), (e) => e.code === 'en_tete_en_double' && e.onglet === 'Niveaux');

  const lu = contenuDuClasseur(classeurDuContenu(contenu, [
    { nom: 'Notes perso', lignes: [['x']] },
    { nom: 'Faits_non_cites', lignes: [['ID'], ['NC-01']] },
  ]));
  assert.deepEqual(Object.keys(lu.contenu.faits), ['Faits_fictifs']);
  assert.ok(lu.signalements.some((s) => s.type === 'onglet_ignore' && s.onglet === 'Notes perso'));
  assert.ok(lu.signalements.some((s) => s.type === 'onglet_ignore' && s.onglet === 'Faits_non_cites'));
  assert.ok(lu.signalements.some((s) => s.type === 'onglet_de_faits_absent' && s.onglet === 'Onglet_absent'));
  assert.deepEqual(lu.contenu.sources.lignes.map((l) => l.valeurs.ID), ['S1', 'S2']);
  assert.deepEqual(lu.contenu.mondes, contenu.mondes);
  assert.ok(!types(lu.signalements).includes('identifiant_inattendu'));
  assert.ok(!types(lu.signalements).includes('ligne_sans_identifiant'));

  const anomalies = contenuFictifDEssai();
  anomalies.mondes.lignes[0].valeurs.ID = 'MONDE-1';
  anomalies.niveaux.lignes.push({ numero: 7, valeurs: { ...anomalies.niveaux.lignes[0].valeurs, ID: 'NIV-0099', Monde: 'MON-77' } });
  anomalies.composition.lignes.push({ numero: 9, valeurs: { ...anomalies.composition.lignes[0].valeurs, ID: 'CMP-000099', Niveau: 'NIV-7777', Question: 'Q-777777' } });
  anomalies.questions.lignes.push({ numero: 20, valeurs: { ...anomalies.questions.lignes[0].valeurs, ID: '' } });
  anomalies.reglages.lignes.push({ numero: 8, valeurs: { 'Clé': '', Valeur: 'orpheline', Description: '', 'Modifié le': '', 'Modifié par': '' } });
  delete anomalies.sources;
  const avecAnomalies = contenuDuClasseur(classeurDuContenu(anomalies));
  const de = (type) => avecAnomalies.signalements.filter((s) => s.type === type);
  assert.deepEqual(de('identifiant_inattendu'), [{ type: 'identifiant_inattendu', onglet: 'Mondes', ligne: 2, id: 'MONDE-1' }]);
  assert.deepEqual(de('ligne_sans_identifiant').map((s) => [s.onglet, s.ligne]), [['Questions', 20], ['Reglages', 8]]);
  const references = de('reference_inconnue').map((s) => [s.onglet, s.colonne, s.id]);
  assert.ok(references.some(([o, c, id]) => o === 'Niveaux' && c === 'Monde' && id === 'NIV-0099'));
  assert.ok(references.some(([o, c, id]) => o === 'Questions' && c === 'Monde' && id === 'Q-000001'), 'MON-01 renommé');
  assert.ok(references.some(([o, c, id]) => o === 'Composition' && c === 'Niveau' && id === 'CMP-000099'));
  assert.ok(references.some(([o, c, id]) => o === 'Composition' && c === 'Question' && id === 'CMP-000099'));
  assert.equal('sources' in avecAnomalies.contenu, false);
  const json = JSON.stringify(avecAnomalies.signalements);
  for (const valeur of ['orpheline', 'Valeur', 'Bactérie']) assert.ok(!json.includes(valeur), valeur);
});

test('5 bis. contenuDuClasseur : l\'onglet de bestiaire.onglet est lu même s\'il n\'est pas cité (contrat lot-210 § 6.11)', () => {
  const contenu = contenuFictifDEssai();
  contenu.reglages.lignes.push({ numero: 8, valeurs: { 'Clé': 'bestiaire.onglet', Valeur: 'Especes_fictives', Description: '', 'Modifié le': '', 'Modifié par': '' } });
  const especes = { nom: 'Especes_fictives', lignes: [['ID', 'Nom', 'Statut'], ['ESP-001', 'Bactérie A', 'Validé']] };
  const lu = contenuDuClasseur(classeurDuContenu(contenu, [especes]));
  assert.deepEqual(Object.keys(lu.contenu.faits), ['Especes_fictives', 'Faits_fictifs']);
  assert.ok(!lu.signalements.some((s) => s.onglet === 'Especes_fictives'));
  const sansOnglet = contenuDuClasseur(classeurDuContenu(contenu));
  assert.ok(sansOnglet.signalements.some((s) => s.type === 'onglet_des_especes_absent' && s.onglet === 'Especes_fictives'));
});
