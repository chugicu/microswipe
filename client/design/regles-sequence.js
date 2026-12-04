// Séquences d'animation : contrôle et durée, pures (spec du lot 106 § 6.4).
const AUTORISEES = new Set(['transform', 'opacity', 'offset', 'easing']);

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
    for (const image of etape.images) {
      if (!image || typeof image !== 'object') throw erreur('sequence_mal_formee');
      for (const cle of Object.keys(image)) if (!AUTORISEES.has(cle)) throw erreur('sequence_mal_formee');
    }
    dureeTotale = Math.max(dureeTotale, etape.debut + etape.duree);
  }
  if (dureeTotale > maximum) throw erreur('sequence_trop_longue');
  return Object.freeze({ dureeTotale, passable: dureeTotale > seuilPassable });
}
