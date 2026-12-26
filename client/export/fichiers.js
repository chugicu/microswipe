// Fichiers de l'export, en mémoire : texte CSV lisible par Excel, et archive ZIP sans compression (lot-314.md § 6.8). Sans dépendance.
const FIN = '\r\n';

export function celluleCsv(valeur) {
  if (valeur === null || valeur === undefined) return '';
  if (typeof valeur === 'number') return String(valeur).replace('.', ',');
  let texte = String(valeur);
  if (/^[=+\-@\t\r]/.test(texte)) texte = `'${texte}`;
  return /[";\r\n]/.test(texte) ? `"${texte.replaceAll('"', '""')}"` : texte;
}

export function texteCsv({ colonnes, lignes }) {
  return `\uFEFF${[colonnes, ...lignes].map((ligne) => ligne.map(celluleCsv).join(';')).join(FIN)}${FIN}`;
}

const TABLE_CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(octets) {
  let c = 0xFFFFFFFF;
  for (const o of octets) c = TABLE_CRC[(c ^ o) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// `fichiers` : [{ nom, octets }]. Méthode 0 (rangé tel quel), noms en UTF-8, date fixe du 1er janvier 1980.
export function archiveZip(fichiers) {
  const morceaux = [];
  const sommaire = [];
  let position = 0;
  const entete = (signature, champs) => {
    const vue = new DataView(new ArrayBuffer(4 + champs.reduce((t, [taille]) => t + taille, 0)));
    vue.setUint32(0, signature, true);
    let ici = 4;
    for (const [taille, valeur] of champs) {
      if (taille === 2) vue.setUint16(ici, valeur, true); else vue.setUint32(ici, valeur, true);
      ici += taille;
    }
    return new Uint8Array(vue.buffer);
  };
  for (const { nom, octets } of fichiers) {
    const nomEnOctets = new TextEncoder().encode(nom);
    const commun = [[2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 0x21], [4, crc32(octets)], [4, octets.length], [4, octets.length], [2, nomEnOctets.length], [2, 0]];
    const local = entete(0x04034B50, commun);
    sommaire.push(entete(0x02014B50, [[2, 20], ...commun, [2, 0], [2, 0], [2, 0], [4, 0], [4, position]]), nomEnOctets);
    morceaux.push(local, nomEnOctets, octets);
    position += local.length + nomEnOctets.length + octets.length;
  }
  const taille = sommaire.reduce((t, m) => t + m.length, 0);
  const fin = entete(0x06054B50, [[2, 0], [2, 0], [2, fichiers.length], [2, fichiers.length], [4, taille], [4, position], [2, 0]]);
  const tout = [...morceaux, ...sommaire, fin];
  const resultat = new Uint8Array(tout.reduce((t, m) => t + m.length, 0));
  let ici = 0;
  for (const m of tout) { resultat.set(m, ici); ici += m.length; }
  return resultat;
}
