// Aide des tests du lot 214 : fabrique en mémoire des archives zip et des classeurs .xlsx fictifs (jamais de fichier .xlsx dans le dépôt).
import { deflateRawSync } from 'node:zlib';
import { crc32 } from '../../outils/zip.js';

// entrees : [{ nom, octets, methode?, descripteur?, crcFaux?, tailleFausse?, chiffre? }] ; options : { zip64? }.
export function fabriquerZip(entrees, { zip64 = false } = {}) {
  const locaux = [];
  const centraux = [];
  let position = 0;
  for (const entree of entrees) {
    const donnees = Buffer.isBuffer(entree.octets) ? entree.octets : Buffer.from(entree.octets, 'utf8');
    const methode = entree.methode ?? 0;
    const compressees = methode === 8 ? deflateRawSync(donnees) : donnees;
    const crc = entree.crcFaux ? (crc32(donnees) ^ 1) >>> 0 : crc32(donnees);
    const taille = entree.tailleFausse ? donnees.length + 1 : donnees.length;
    const indicateurs = (entree.chiffre ? 1 : 0) | (entree.descripteur ? 8 : 0) | 0x800;
    const nom = Buffer.from(entree.nom, 'utf8');

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(indicateurs, 6);
    local.writeUInt16LE(methode, 8);
    // Avec un descripteur, l'en-tête local ne porte ni CRC ni tailles : seul le répertoire central les donne.
    local.writeUInt32LE(entree.descripteur ? 0 : crc, 14);
    local.writeUInt32LE(entree.descripteur ? 0 : compressees.length, 18);
    local.writeUInt32LE(entree.descripteur ? 0 : taille, 22);
    local.writeUInt16LE(nom.length, 26);
    local.writeUInt16LE(0, 28);
    const morceaux = [local, nom, compressees];
    if (entree.descripteur) {
      const descripteur = Buffer.alloc(16);
      descripteur.writeUInt32LE(0x08074b50, 0);
      descripteur.writeUInt32LE(crc, 4);
      descripteur.writeUInt32LE(compressees.length, 8);
      descripteur.writeUInt32LE(taille, 12);
      morceaux.push(descripteur);
    }
    const bloc = Buffer.concat(morceaux);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(indicateurs, 8);
    central.writeUInt16LE(methode, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressees.length, 20);
    central.writeUInt32LE(taille, 24);
    central.writeUInt16LE(nom.length, 28);
    central.writeUInt32LE(position, 42);
    centraux.push(Buffer.concat([central, nom]));

    locaux.push(bloc);
    position += bloc.length;
  }
  const repertoire = Buffer.concat(centraux);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(zip64 ? 0xffff : entrees.length, 8);
  fin.writeUInt16LE(zip64 ? 0xffff : entrees.length, 10);
  fin.writeUInt32LE(repertoire.length, 12);
  fin.writeUInt32LE(zip64 ? 0xffffffff : position, 16);
  return Buffer.concat([...locaux, repertoire, fin]);
}

export function echapperXml(texte) {
  return String(texte)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function lettresDeColonne(numero) {
  let reste = numero;
  let lettres = '';
  while (reste > 0) {
    lettres = String.fromCharCode(65 + ((reste - 1) % 26)) + lettres;
    reste = Math.floor((reste - 1) / 26);
  }
  return lettres;
}

const ENTETE_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS_PRINCIPAL = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const NS_RELATIONS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

export function xmlDuClasseur(feuilles) {
  const balises = feuilles.map((f, i) => `<sheet name="${echapperXml(f.nom)}" sheetId="${i + 1}" r:id="${f.rId}"/>`).join('');
  return `${ENTETE_XML}<workbook xmlns="${NS_PRINCIPAL}" xmlns:r="${NS_RELATIONS}"><sheets>${balises}</sheets></workbook>`;
}

export function xmlDesRelations(relations) {
  const balises = relations
    .map((r) => `<Relationship Id="${r.rId}" Type="${NS_RELATIONS}/worksheet" Target="${echapperXml(r.cible)}"/>`)
    .join('');
  return `${ENTETE_XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${balises}</Relationships>`;
}

export function xmlDeFeuille(lignesXml) {
  return `${ENTETE_XML}<worksheet xmlns="${NS_PRINCIPAL}"><sheetData>${lignesXml}</sheetData></worksheet>`;
}

// onglets : [{ nom, lignes }] (tableaux de textes ; un texte vide n'écrit pas de cellule).
export function fabriquerXlsx(onglets, { compression = 'stockee', chainesPartagees = true } = {}) {
  const methode = compression === 'deflate' ? 8 : 0;
  const table = [];
  const indexDe = new Map();
  const feuilles = onglets.map((onglet, i) => {
    const lignesXml = onglet.lignes.map((cellules, l) => {
      const cellulesXml = cellules.map((valeur, c) => {
        const texte = String(valeur ?? '');
        if (texte === '') return '';
        const reference = `${lettresDeColonne(c + 1)}${l + 1}`;
        if (!chainesPartagees) return `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${echapperXml(texte)}</t></is></c>`;
        if (!indexDe.has(texte)) {
          indexDe.set(texte, table.length);
          table.push(texte);
        }
        return `<c r="${reference}" t="s"><v>${indexDe.get(texte)}</v></c>`;
      }).join('');
      return `<row r="${l + 1}">${cellulesXml}</row>`;
    }).join('');
    return { nom: onglet.nom, rId: `rId${i + 1}`, cible: `worksheets/sheet${i + 1}.xml`, xml: xmlDeFeuille(lignesXml) };
  });
  const partagees = `${ENTETE_XML}<sst xmlns="${NS_PRINCIPAL}" count="${table.length}" uniqueCount="${table.length}">${table
    .map((t) => `<si><t xml:space="preserve">${echapperXml(t)}</t></si>`)
    .join('')}</sst>`;
  const types = `${ENTETE_XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>`;
  const racine = `${ENTETE_XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${NS_RELATIONS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  return fabriquerZip([
    { nom: '[Content_Types].xml', octets: types, methode },
    { nom: '_rels/.rels', octets: racine, methode },
    { nom: 'xl/workbook.xml', octets: xmlDuClasseur(feuilles), methode },
    { nom: 'xl/_rels/workbook.xml.rels', octets: xmlDesRelations(feuilles), methode },
    { nom: 'xl/sharedStrings.xml', octets: partagees, methode },
    ...feuilles.map((f) => ({ nom: `xl/${f.cible}`, octets: f.xml, methode })),
  ]);
}

// Contenu brut du filtre → onglets du classeur (en-tête, puis valeurs dans l'ordre de l'en-tête).
export function ongletsDepuisContenu(contenu) {
  const enOnglet = (nom, onglet) => ({
    nom,
    lignes: [[...onglet.enTete], ...onglet.lignes.map((l) => onglet.enTete.map((colonne) => String(l.valeurs[colonne] ?? '')))],
  });
  const onglets = [
    enOnglet('Mondes', contenu.mondes),
    enOnglet('Niveaux', contenu.niveaux),
    enOnglet('Composition', contenu.composition),
    enOnglet('Questions', contenu.questions),
    enOnglet('Reglages', contenu.reglages),
  ];
  if (contenu.sources) onglets.push(enOnglet('Sources', contenu.sources));
  for (const [nom, onglet] of Object.entries(contenu.faits)) onglets.push(enOnglet(nom, onglet));
  return onglets;
}
