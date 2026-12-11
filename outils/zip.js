// Lecture d'une archive zip sans dépendance (lot-214.md § 6.2) : méthodes « stockée » et « deflate » seulement, ni ZIP64 ni chiffrement.
import { inflateRawSync } from 'node:zlib';
import { creerErreurOutil } from './paquets-locaux-regles.js';

const SIGNATURE_FIN = 0x06054b50;
const SIGNATURE_CENTRALE = 0x02014b50;
const SIGNATURE_LOCALE = 0x04034b50;
// 22 octets d'enregistrement de fin, plus un commentaire d'au plus 65 535 octets.
const PORTEE_DE_RECHERCHE = 65557;

// Table écrite ici : zlib.crc32 n'existe pas dans tous les Node 22.
const TABLE_CRC = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(octets) {
  let crc = 0xffffffff;
  for (let i = 0; i < octets.length; i += 1) crc = TABLE_CRC[(crc ^ octets[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

const illisible = () => creerErreurOutil('classeur_illisible');

function trouverLaFin(octets) {
  const plusBas = Math.max(0, octets.length - PORTEE_DE_RECHERCHE);
  for (let position = octets.length - 22; position >= plusBas; position -= 1) {
    if (octets.readUInt32LE(position) === SIGNATURE_FIN) return position;
  }
  throw illisible();
}

export function lireArchive(octets) {
  if (!Buffer.isBuffer(octets) || octets.length < 22) throw illisible();
  try {
    const fin = trouverLaFin(octets);
    const entreesSurLeDisque = octets.readUInt16LE(fin + 8);
    const entrees = octets.readUInt16LE(fin + 10);
    const tailleCentrale = octets.readUInt32LE(fin + 12);
    const debutCentral = octets.readUInt32LE(fin + 16);
    if (entreesSurLeDisque === 0xffff || entrees === 0xffff || tailleCentrale === 0xffffffff || debutCentral === 0xffffffff) {
      throw illisible();
    }
    if (debutCentral + tailleCentrale > fin) throw illisible();

    const fichiers = new Map();
    let position = debutCentral;
    for (let n = 0; n < entrees; n += 1) {
      if (octets.readUInt32LE(position) !== SIGNATURE_CENTRALE) throw illisible();
      const indicateurs = octets.readUInt16LE(position + 8);
      const methode = octets.readUInt16LE(position + 10);
      const crcAttendu = octets.readUInt32LE(position + 16);
      const tailleCompressee = octets.readUInt32LE(position + 20);
      const tailleAttendue = octets.readUInt32LE(position + 24);
      const longueurDuNom = octets.readUInt16LE(position + 28);
      const longueurExtra = octets.readUInt16LE(position + 30);
      const longueurCommentaire = octets.readUInt16LE(position + 32);
      const debutLocal = octets.readUInt32LE(position + 42);
      const nom = octets.subarray(position + 46, position + 46 + longueurDuNom).toString('utf8');
      position += 46 + longueurDuNom + longueurExtra + longueurCommentaire;

      if (tailleCompressee === 0xffffffff || tailleAttendue === 0xffffffff || debutLocal === 0xffffffff) throw illisible();
      if (indicateurs & 1) throw illisible();
      if (methode !== 0 && methode !== 8) throw illisible();
      // Tailles et positions viennent du répertoire central : un descripteur de données peut suivre l'entrée.
      if (octets.readUInt32LE(debutLocal) !== SIGNATURE_LOCALE) throw illisible();
      const debutDesDonnees = debutLocal + 30 + octets.readUInt16LE(debutLocal + 26) + octets.readUInt16LE(debutLocal + 28);
      if (debutDesDonnees + tailleCompressee > octets.length) throw illisible();
      const donnees = octets.subarray(debutDesDonnees, debutDesDonnees + tailleCompressee);
      const contenu = methode === 0 ? Buffer.from(donnees) : inflateRawSync(donnees);
      if (contenu.length !== tailleAttendue || crc32(contenu) !== crcAttendu) throw illisible();
      if (!nom.endsWith('/')) fichiers.set(nom, contenu);
    }
    return fichiers;
  } catch (erreur) {
    if (erreur && erreur.code === 'classeur_illisible') throw erreur;
    throw illisible();
  }
}
