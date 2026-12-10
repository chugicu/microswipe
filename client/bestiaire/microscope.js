// Dessin au microscope de la fiche d'une espèce (lot-210.md § 6.17) : quel dessin montrer, puis le dessin lui-même en texte SVG.
// Pur et déterministe : la même espèce donne toujours le même dessin ; les couleurs sont des jetons (§ 6.1).
import { texte } from '../jeu/moteur/lecture.js';
import { questionDeLaRencontre } from './regles.js';

const GENERIQUE = Object.freeze({ type: 'generique' });

// Vrai si une rencontre encore présente dans le paquet porte sur la ligne de l'espèce, colonne `colonne`.
function aRencontreLaColonne({ espece, rencontres, config, preparer, colonne }) {
  return (rencontres ?? []).some((rencontre) => {
    const question = questionDeLaRencontre(rencontre, preparer);
    const fait = question ? question.faits[rencontre.rang] : null;
    return Boolean(fait && fait.onglet === config.onglet && fait.identifiant === espece && fait.champ === colonne);
  });
}

export function dessinDeLEspece({ espece, rencontres, index, config, preparer }) {
  try {
    const dessin = config ? config.dessin : null;
    if (!dessin) return GENERIQUE;
    const vuGram = aRencontreLaColonne({ espece, rencontres, config, preparer, colonne: dessin.gram.colonne });
    const vuForme = aRencontreLaColonne({ espece, rencontres, config, preparer, colonne: dessin.forme.colonne });
    if (!vuGram || !vuForme) return GENERIQUE;
    const ligne = index.especesParId.get(espece);
    if (!ligne) return GENERIQUE;
    const lire = (colonne) => (Object.prototype.hasOwnProperty.call(ligne, colonne) ? texte(ligne[colonne]) : null);
    const valeurGram = lire(dessin.gram.colonne);
    const valeurForme = lire(dessin.forme.colonne);
    const gram = valeurGram === null ? undefined : dessin.gram.couleurs.get(valeurGram);
    const code = valeurForme === null ? undefined : dessin.forme.dessins.get(valeurForme);
    if (!gram || !code) return GENERIQUE;
    return Object.freeze({ type: code, gram });
  } catch {
    return GENERIQUE;
  }
}

// --- Dessin ---

const CENTRE = 120;
const RAYON_DU_DISQUE = 108;
const RAYON_UTILE = 96; // les bactéries sont posées dans ce disque, puis découpées par le disque éclairé
const ESSAIS = 4000;

// Générateur pseudo-aléatoire (mulberry32) : une graine, une suite fixe dans [0, 1).
function generateur(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n = (x) => String(Math.round(x * 10) / 10);

// `nombre` points dans le disque utile, à au moins `ecart` l'un de l'autre ; si la place manque, l'écart est réduit peu à peu.
function placer(alea, nombre, ecart, rayon = RAYON_UTILE) {
  const points = [];
  let ecartCourant = ecart;
  let essais = 0;
  while (points.length < nombre) {
    const angle = alea() * Math.PI * 2;
    const r = Math.sqrt(alea()) * rayon;
    const p = { x: CENTRE + Math.cos(angle) * r, y: CENTRE + Math.sin(angle) * r };
    if (points.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= ecartCourant)) points.push(p);
    essais += 1;
    if (essais % ESSAIS === 0) ecartCourant *= 0.9;
  }
  return points;
}

const angleAuHasard = (alea) => Math.round(alea() * 360);

function couleursDu(dessin, couleur) {
  if (dessin.type === 'generique') return { remplissage: `var(--liquide-${couleur})`, trait: 'var(--fiole-encre)' };
  return dessin.gram === 'positif'
    ? { remplissage: 'var(--gram-positif)', trait: 'var(--gram-positif-trait)' }
    : { remplissage: 'var(--gram-negatif)', trait: 'var(--gram-negatif-trait)' };
}

const style = ({ remplissage, trait }) => `style="fill: ${remplissage}; stroke: ${trait}" stroke-width="3"`;

const cercle = (x, y, c) => `<circle class="bacterie" cx="${n(x)}" cy="${n(y)}" r="6" ${style(c)}/>`;

function ovales(alea, c) {
  return placer(alea, 14, 26).map((p) => `<ellipse class="bacterie" cx="${n(p.x)}" cy="${n(p.y)}" rx="9.5" ry="6.8" transform="rotate(${angleAuHasard(alea)} ${n(p.x)} ${n(p.y)})" ${style(c)}/>`);
}

function batonnets(alea, c, nombre, longueur, largeur, ecart) {
  return placer(alea, nombre, ecart).map((p) => `<rect class="bacterie" x="${n(p.x - longueur / 2)}" y="${n(p.y - largeur / 2)}" width="${longueur}" height="${largeur}" rx="${largeur / 2}" transform="rotate(${angleAuHasard(alea)} ${n(p.x)} ${n(p.y)})" ${style(c)}/>`);
}

// Amas : chaque cercle touche un cercle déjà posé.
function amas(alea, c) {
  return placer(alea, 3, 70, 70).map((centre) => {
    const nombre = 5 + Math.floor(alea() * 3);
    const cercles = [centre];
    let essais = 0;
    while (cercles.length < nombre && essais < ESSAIS) {
      essais += 1;
      const voisin = cercles[Math.floor(alea() * cercles.length)];
      const angle = alea() * Math.PI * 2;
      const p = { x: voisin.x + Math.cos(angle) * 11, y: voisin.y + Math.sin(angle) * 11 };
      if (cercles.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= 10.5)) cercles.push(p);
    }
    return `<g class="groupe">${cercles.map((p) => cercle(p.x, p.y, c)).join('')}</g>`;
  });
}

// Chaînettes : cercles en ligne, la direction tourne un peu à chaque pas.
function chainettes(alea, c) {
  return placer(alea, 3, 64, 62).map((depart) => {
    const nombre = 4 + Math.floor(alea() * 3);
    let angle = alea() * Math.PI * 2;
    const courbure = (alea() - 0.5) * 0.5;
    const debut = { x: depart.x - Math.cos(angle) * 11.5 * (nombre - 1) / 2, y: depart.y - Math.sin(angle) * 11.5 * (nombre - 1) / 2 };
    const cercles = [debut];
    for (let i = 1; i < nombre; i += 1) {
      angle += courbure;
      const avant = cercles[i - 1];
      cercles.push({ x: avant.x + Math.cos(angle) * 11.5, y: avant.y + Math.sin(angle) * 11.5 });
    }
    return `<g class="groupe">${cercles.map((p) => cercle(p.x, p.y, c)).join('')}</g>`;
  });
}

// Diplocoques : deux demi-cercles aplatis (6 × 5), faces planes l'une contre l'autre.
function diplocoques(alea, c) {
  return placer(alea, 7, 30).map((p) => `<g class="bacterie" transform="translate(${n(p.x)} ${n(p.y)}) rotate(${angleAuHasard(alea)})">`
    + `<path d="M -1.5 -6 A 5 6 0 0 0 -1.5 6 Z" ${style(c)} stroke-linejoin="round"/>`
    + `<path d="M 1.5 -6 A 5 6 0 0 1 1.5 6 Z" ${style(c)} stroke-linejoin="round"/></g>`);
}

// Spirilles : un trait ondulé de 50 unités, trois ondulations, épaisseur 3,5 ; un trait plus large dessous fait le contour.
function spirales(alea, c) {
  const demi = 50 / 6;
  const trace = `M -25 0 q ${n(demi / 2)} -7 ${n(demi)} 0 t ${n(demi)} 0 t ${n(demi)} 0 t ${n(demi)} 0 t ${n(demi)} 0 t ${n(demi)} 0`;
  return placer(alea, 6, 46).map((p) => `<g class="bacterie" transform="translate(${n(p.x)} ${n(p.y)}) rotate(${angleAuHasard(alea)})" fill="none" stroke-linecap="round">`
    + `<path d="${trace}" style="stroke: ${c.trait}" stroke-width="6.5"/>`
    + `<path d="${trace}" style="stroke: ${c.remplissage}" stroke-width="3.5"/></g>`);
}

function bacteries(dessin, alea, c) {
  switch (dessin.type) {
    case 'cocci': return placer(alea, 16, 22).map((p) => cercle(p.x, p.y, c));
    case 'cocci-amas': return amas(alea, c);
    case 'cocci-chainette': return chainettes(alea, c);
    case 'diplocoque': return diplocoques(alea, c);
    case 'bacille': return batonnets(alea, c, 14, 28, 10, 30);
    case 'coccobacille': return batonnets(alea, c, 16, 15, 11, 24);
    case 'spirale': return spirales(alea, c);
    default: return ovales(alea, c);
  }
}

export function dessinerChamp({ dessin = GENERIQUE, couleur = 1, graine = 0 } = {}) {
  const alea = generateur(graine);
  const c = couleursDu(dessin, couleur);
  const id = `champ-${graine >>> 0}-${dessin.type}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" aria-hidden="true" focusable="false">`
    + `<defs><radialGradient id="${id}-fond"><stop offset="0" style="stop-color: var(--champ-fond-centre)"/><stop offset="1" style="stop-color: var(--champ-fond-bord)"/></radialGradient>`
    + `<clipPath id="${id}-disque"><circle cx="${CENTRE}" cy="${CENTRE}" r="${RAYON_DU_DISQUE}"/></clipPath></defs>`
    + `<circle cx="${CENTRE}" cy="${CENTRE}" r="${RAYON_DU_DISQUE}" style="fill: url(#${id}-fond)"/>`
    + `<g clip-path="url(#${id}-disque)">${bacteries(dessin, alea, c).join('')}</g>`
    + `<circle cx="${CENTRE}" cy="${CENTRE}" r="${RAYON_DU_DISQUE}" fill="none" style="stroke: var(--fiole-encre)" stroke-width="7"/>`
    + `<circle cx="${CENTRE}" cy="${CENTRE}" r="${RAYON_DU_DISQUE - 9}" fill="none" style="stroke: var(--fiole-encre)" stroke-width="1.5" opacity="0.35"/>`
    + '</svg>';
}
