// Séquences d'animation : contrôle et durée, pures (spec du lot 106 § 6.4).
const AUTORISEES = new Set(['transform', 'opacity', 'offset', 'easing']);
// Lot 212 § 6.8 : une étape `trace: true` (la strie de la carte, seule exception du design system) n'anime que la longueur tracée.
const AUTORISEES_TRACE = new Set(['strokeDasharray', 'offset', 'easing']);

function erreur(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}
const nombreValide = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

export function preparerSequence(etapes, { maximum, seuilPassable }) {
  if (!Array.isArray(etapes)) throw erreur('sequence_mal_formee');
  let dureeTotale = 0;
  for (const etape of etapes) {
    if (!etape || typeof etape !== 'object' || !nombreValide(etape.debut) || !nombreValide(etape.duree)) throw erreur('sequence_mal_formee');
    if (!Array.isArray(etape.images)) throw erreur('sequence_mal_formee');
    const autorisees = etape.trace === true ? AUTORISEES_TRACE : AUTORISEES;
    for (const image of etape.images) {
      if (!image || typeof image !== 'object') throw erreur('sequence_mal_formee');
      for (const cle of Object.keys(image)) if (!autorisees.has(cle)) throw erreur('sequence_mal_formee');
    }
    dureeTotale = Math.max(dureeTotale, etape.debut + etape.duree);
  }
  if (dureeTotale > maximum) throw erreur('sequence_trop_longue');
  return Object.freeze({ dureeTotale, passable: dureeTotale > seuilPassable });
}
