// Fonctions pures de la page de vérification du lot 108 : marqueur d'essai, comparaison, compte rendu.

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export const MESURES = [
  ['M1', 'Partage du stockage'],
  ['M2', 'Vibration'],
  ['M3', 'Stockage persistant'],
  ['M4', 'Place'],
  ['M5', 'Installation'],
  ['M6', 'Hors ligne'],
  ['M7', 'Portrait'],
  ['M8', 'Authentification par le téléphone'],
  ['M9', 'Version'],
];

// 6 octets (0 à 255) → un code de 6 caractères dans [a-z0-9].
export function creerMarqueur(octets, date) {
  const code = Array.from(octets, (octet) => ALPHABET[octet % ALPHABET.length]).join('');
  return { code, date };
}

// `partage` : même code ; `separe` : rien de lu ; `autre` : un autre code (marqueur d'une mesure précédente).
export function comparerMarqueurs(ecrit, lu) {
  if (lu === null || lu === undefined) return 'separe';
  return lu.code === ecrit.code ? 'partage' : 'autre';
}

// Une ligne par mesure, de M1 à M9 ; une mesure absente est « non mesuré ».
export function resumerMesures(mesures) {
  return MESURES.map(([id, titre]) => {
    const valeur = mesures?.[id];
    const texte = valeur === undefined || valeur === null || valeur === '' ? 'non mesuré' : String(valeur);
    return `${id} ${titre} : ${texte}`;
  }).join('\n');
}
