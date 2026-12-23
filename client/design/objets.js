// Objets de paillasse (lot 202 § 6.9, design system § 9.18) : quinze dessins vectoriels, un par monde ; chaque couleur est un jeton.
// Les tracés sont des données de dessin en unités propres à chaque objet. Les onze nouveaux attendent la validation de l'auteur (spec 202 § 4, étape 2).
import { OBJETS_CARTOON } from './objets-cartoon.js';
import { STYLE_CARTOON, STYLE_SERIEUX, styleDesDessins } from './style-des-dessins.js';

const NS = 'http://www.w3.org/2000/svg';

// Écritures courtes des attributs : jamais une couleur écrite, toujours « var(--jeton) » dans un style.
const plein = (jeton, extra = '') => `style="fill: var(--${jeton})"${extra}`;
const bord = (fond, contour, epaisseur) => `style="fill: var(--${fond}); stroke: var(--${contour})" stroke-width="${epaisseur}"`;
const trait = (jeton, epaisseur, extra = '') => `fill="none" style="stroke: var(--${jeton})" stroke-width="${epaisseur}" stroke-linecap="round" stroke-linejoin="round"${extra}`;

// Un gant (pouce à gauche) ; la paire est le même dessin retourné.
const GANT = `<path d="M14 148V104C14 96 6 92 5 80C4 70 11 66 16 72L22 82V34C22 27 32 27 32 34V70H33V16C33 9 43 9 43 16V70H44V24C44 17 54 17 54 24V74H55V42C55 35 65 35 65 42V104C65 126 60 136 58 148Z" ${plein('bleu')}/>`
  + `<rect x="13" y="128" width="46" height="20" rx="4" ${plein('objet-reflet-doux')}/>`
  + `<path d="M26 40V86" ${trait('objet-reflet', 1.6)}/>`;

const OBJETS = [
  // --- Les quatre de la toile (couleurs remplacées par des jetons) ---
  {
    nom: 'tube',
    largeur: 44,
    hauteur: 176,
    trace: `<rect x="9" y="2" width="26" height="22" rx="4" ${plein('bleu')}/>`
      + `<rect x="9" y="14" width="26" height="4" ${plein('objet-ombre-interne')}/>`
      + `<path d="M12 24v130a10 10 0 0 0 20 0V24z" ${bord('objet-tube', 'objet-tube-bord', 1.4)}/>`
      + `<path d="M12.7 110v44a9.3 9.3 0 0 0 18.6 0v-44z" ${plein('objet-liquide')} opacity="0.85"/>`
      + `<path d="M16 30v118" ${trait('objet-reflet', 2)}/>`,
    poseZoom: { x: 2, y: 150, rotation: 18 },
    posePile: { x: -20, y: 185, rotation: 76, echelle: 1.25 },
  },
  {
    nom: 'anse',
    largeur: 40,
    hauteur: 200,
    trace: `<rect x="13" y="118" width="14" height="78" rx="7" ${plein('objet-fonce')}/>`
      + `<rect x="13" y="118" width="5" height="78" rx="2.5" ${plein('objet-reflet-doux')}/>`
      + `<path d="M20 118V22" ${trait('objet-metal', 2.2)}/>`
      + `<circle cx="20" cy="14" r="8" ${trait('objet-metal', 2.2)}/>`,
    poseZoom: { x: 6, y: 72, rotation: 20 },
    posePile: { x: 25, y: 190, rotation: -64, echelle: 1.2 },
  },
  {
    nom: 'lame',
    largeur: 176,
    hauteur: 60,
    trace: `<rect x="2" y="6" width="170" height="48" rx="2.5" ${bord('objet-verre', 'objet-verre-bord', 1.2)}/>`
      + `<rect x="124" y="6" width="48" height="48" rx="2" ${plein('objet-papier')}/>`
      + `<path d="M130 20q6-3 12 0t12 0M130 30q8-3 16 0t10 0" ${trait('objet-trait', 1.3)}/>`
      + `<rect x="62" y="14" width="34" height="32" ${bord('objet-reflet', 'objet-verre-bord', 0.8)} opacity="0.4"/>`
      + `<path d="M8 12h50" ${trait('objet-reflet', 1.5)}/>`,
    poseZoom: { x: -76, y: 212, rotation: -12 },
    posePile: { x: -15, y: 172, rotation: 8, echelle: 1.3 },
  },
  {
    nom: 'stylo',
    largeur: 190,
    hauteur: 24,
    trace: `<path d="M8 12l16-7h120v14H24z" ${plein('encre')}/>`
      + `<path d="M8 12l16-7v14z" ${plein('objet-clair')}/>`
      + `<path d="M2 12l6-2v4z" ${plein('objet-fonce')}/>`
      + `<rect x="144" y="4" width="42" height="16" rx="4" ${plein('encre-haut')}/>`
      + `<rect x="150" y="1" width="30" height="4" rx="2" ${plein('objet-clair')}/>`
      + `<path d="M30 8h110" ${trait('objet-reflet-doux', 2)}/>`,
    poseZoom: { x: -120, y: 206, rotation: -28 },
    posePile: { x: 20, y: 192, rotation: -22, echelle: 1.2 },
  },
  // --- Les onze nouveaux (à valider par l'auteur) ---
  {
    nom: 'sachet',
    largeur: 110,
    hauteur: 160,
    trace: `<path d="M8 20H102V150a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" ${bord('objet-verre', 'objet-verre-bord', 1.6)}/>`
      + `<rect x="8" y="34" width="94" height="10" ${plein('bleu')}/>`
      + `<path d="M14 39H96" ${trait('objet-reflet-doux', 1.4)}/>`
      + `<path d="M8 8H102V20H8z" ${bord('objet-verre', 'objet-verre-bord', 1.6)}/>`
      + `<circle cx="55" cy="14" r="3.2" ${bord('objet-clair', 'objet-verre-bord', 1)}/>`
      + `<rect x="30" y="86" width="50" height="52" rx="7" ${bord('objet-papier', 'objet-metal', 1.4)}/>`
      + `<rect x="27" y="76" width="56" height="14" rx="4" ${plein('orange')}/>`
      + `<path d="M38 108h34M38 120h22" ${trait('objet-trait', 2)}/>`
      + `<path d="M16 54V140" ${trait('objet-reflet', 2.4)}/>`,
    poseZoom: { x: -40, y: 90, rotation: 14 },
    posePile: { x: -25, y: 195, rotation: -9, echelle: 1.1 },
  },
  {
    nom: 'cassette',
    largeur: 80,
    hauteur: 170,
    trace: `<rect x="4" y="4" width="72" height="162" rx="12" ${bord('objet-papier', 'objet-metal', 1.4)}/>`
      + `<rect x="4" y="152" width="72" height="14" rx="8" ${plein('objet-ombre-interne')}/>`
      + `<circle cx="40" cy="122" r="17" ${bord('objet-clair', 'objet-metal', 1.4)}/>`
      + `<circle cx="40" cy="122" r="9" ${plein('surface')}/>`
      + `<circle cx="43" cy="119" r="3.6" ${plein('faux')}/>`
      + `<rect x="18" y="32" width="44" height="52" rx="6" ${bord('objet-verre', 'objet-verre-bord', 1.2)}/>`
      + `<path d="M26 50h28" ${trait('bleu', 3)}/>`
      + `<path d="M26 68h28" ${trait('bleu', 3)} opacity="0.5"/>`
      + `<path d="M20 18h40" ${trait('objet-trait', 2)}/>`
      + `<path d="M12 20V142" ${trait('objet-reflet', 2)}/>`,
    poseZoom: { x: -24, y: 140, rotation: -16 },
    posePile: { x: 30, y: 196, rotation: 18, echelle: 1.1 },
  },
  {
    nom: 'pipette',
    largeur: 40,
    hauteur: 190,
    trace: `<path d="M20 3c8 0 13 6 13 14v26H7V17C7 9 12 3 20 3z" ${plein('orange')}/>`
      + `<rect x="9" y="42" width="22" height="12" rx="2" ${plein('objet-fonce')}/>`
      + `<path d="M13 54h14V150L20 186 13 150z" ${bord('objet-tube', 'objet-tube-bord', 1.4)}/>`
      + `<path d="M14.2 118V150L20 178 25.8 150V118z" ${plein('objet-liquide')} opacity="0.85"/>`
      + `<path d="M17 60V140" ${trait('objet-reflet', 2)}/>`
      + `<path d="M13 100h6" ${trait('objet-trait', 1.2)}/>`,
    poseZoom: { x: -6, y: 70, rotation: 22 },
    posePile: { x: -10, y: 184, rotation: -70, echelle: 1.2 },
  },
  {
    nom: 'disques',
    largeur: 68,
    hauteur: 150,
    trace: `<circle cx="25" cy="27" r="23" ${bord('objet-papier', 'objet-metal', 1.6)}/>`
      + `<circle cx="25" cy="27" r="4" ${plein('objet-fonce')}/>`
      + `<path d="M8 27h8M34 27h8M25 10v8M25 36v8" ${trait('objet-trait', 2)}/>`
      + `<circle cx="44" cy="72" r="23" ${bord('objet-papier', 'objet-metal', 1.6)}/>`
      + `<circle cx="44" cy="72" r="4" ${plein('orange')}/>`
      + `<path d="M27 72h8M53 72h8M44 55v8M44 81v8" ${trait('objet-trait', 2)}/>`
      + `<circle cx="27" cy="120" r="23" ${bord('objet-papier', 'objet-metal', 1.6)}/>`
      + `<circle cx="27" cy="120" r="4" ${plein('bleu')}/>`
      + `<path d="M10 120h8M36 120h8M27 103v8M27 129v8" ${trait('objet-trait', 2)}/>`,
    poseZoom: { x: -20, y: 180, rotation: -10 },
    posePile: { x: 28, y: 198, rotation: 14, echelle: 1.15 },
  },
  {
    nom: 'pince',
    largeur: 40,
    hauteur: 190,
    trace: `<path d="M20 6C14 60 11 130 7 184" ${trait('objet-metal', 5)}/>`
      + `<path d="M20 6C26 60 29 130 33 184" ${trait('objet-metal', 5)}/>`
      + `<rect x="14" y="2" width="12" height="16" rx="4" ${plein('objet-fonce')}/>`
      + `<path d="M16.5 30C13.5 66 12 100 10 132" ${trait('objet-reflet', 1.4)}/>`
      + `<path d="M23.5 30C26.5 66 28 100 30 132" ${trait('objet-reflet-doux', 1.4)}/>`
      + `<path d="M5 170L9 186M35 170L31 186" ${trait('objet-fonce', 2.4)}/>`,
    poseZoom: { x: -8, y: 100, rotation: -18 },
    posePile: { x: -22, y: 188, rotation: 58, echelle: 1.2 },
  },
  {
    nom: 'gants',
    largeur: 130,
    hauteur: 150,
    trace: `<g>${GANT}</g><g transform="translate(136 0) scale(-1 1)">${GANT}</g>`,
    poseZoom: { x: -55, y: 120, rotation: 12 },
    posePile: { x: 0, y: 192, rotation: -7, echelle: 1.1 },
  },
  {
    nom: 'ecouvillon',
    largeur: 30,
    hauteur: 190,
    trace: `<rect x="7" y="2" width="16" height="30" rx="4" ${plein('orange')}/>`
      + `<path d="M11 8v18M15 8v18M19 8v18" ${trait('objet-reflet-doux', 1.4)}/>`
      + `<rect x="13.5" y="30" width="3" height="136" rx="1.5" ${bord('objet-clair', 'objet-metal', 0.8)}/>`
      + `<path d="M15 152C7 160 8 182 15 188C22 182 23 160 15 152z" ${bord('objet-papier', 'objet-metal', 1)}/>`
      + `<path d="M11 164q4 3 8 0M11 172q4 3 8 0M12 180q3 2.5 6 0" ${trait('objet-clair', 1.2)}/>`
      + `<path d="M12 40V150" ${trait('objet-reflet', 1.2)}/>`,
    poseZoom: { x: -4, y: 60, rotation: 26 },
    posePile: { x: 18, y: 184, rotation: -58, echelle: 1.2 },
  },
  {
    nom: 'hemoculture',
    largeur: 76,
    hauteur: 160,
    trace: `<rect x="20" y="4" width="36" height="14" rx="3" ${plein('bleu')}/>`
      + `<rect x="16" y="16" width="44" height="8" rx="2" ${plein('objet-metal')}/>`
      + `<path d="M24 24h28v14c0 6 20 8 20 24V146a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V62c0-16 20-18 20-24z" ${bord('objet-verre', 'objet-verre-bord', 1.4)}/>`
      + `<path d="M5 80H71V146a7 7 0 0 1-7 7H12a7 7 0 0 1-7-7z" ${plein('objet-liquide')} opacity="0.8"/>`
      + `<rect x="14" y="94" width="48" height="40" rx="3" ${plein('objet-papier')}/>`
      + `<path d="M20 106h36M20 116h24" ${trait('objet-trait', 2)}/>`
      + `<path d="M12 70V140" ${trait('objet-reflet', 2)}/>`,
    poseZoom: { x: -28, y: 190, rotation: -14 },
    posePile: { x: -28, y: 196, rotation: 12, echelle: 1.15 },
  },
  {
    nom: 'lunettes',
    largeur: 190,
    hauteur: 76,
    trace: `<path d="M22 38H3M168 38h19" ${trait('objet-fonce', 7)}/>`
      + `<rect x="20" y="12" width="68" height="52" rx="22" ${bord('objet-verre', 'objet-fonce', 5)}/>`
      + `<rect x="102" y="12" width="68" height="52" rx="22" ${bord('objet-verre', 'objet-fonce', 5)}/>`
      + `<path d="M88 36h14" ${trait('objet-fonce', 6)}/>`
      + `<path d="M32 28q8-8 20-8" ${trait('objet-reflet', 2.4)}/>`
      + `<path d="M114 28q8-8 20-8" ${trait('objet-reflet', 2.4)}/>`,
    poseZoom: { x: -110, y: 230, rotation: -20 },
    posePile: { x: 12, y: 178, rotation: 7, echelle: 1.0 },
  },
  {
    nom: 'papier',
    largeur: 130,
    hauteur: 170,
    trace: `<path d="M6 4H100L124 28V164H6z" ${bord('objet-papier', 'objet-clair', 1.4)}/>`
      + `<path d="M100 4V28H124z" ${plein('objet-clair')}/>`
      + `<path d="M20 50q10-8 20 0t20 0t20 0M20 72q12-8 24 0t24 0M20 94q8-8 16 0t16 0t16 0t16 0" ${trait('objet-trait', 2)}/>`
      + `<path d="M28 118c20-14 60-10 62 6s-30 22-52 14" ${trait('orange', 2.4)}/>`
      + `<path d="M30 148h58l-6-5m6 5l-6 5" ${trait('orange', 2.4)}/>`,
    poseZoom: { x: -50, y: 70, rotation: 10 },
    posePile: { x: 24, y: 198, rotation: -12, echelle: 1.05 },
  },
  {
    nom: 'tasse',
    largeur: 150,
    hauteur: 150,
    trace: `<ellipse cx="72" cy="128" rx="62" ry="13" ${bord('objet-papier', 'objet-metal', 1.4)}/>`
      + `<ellipse cx="72" cy="124" rx="44" ry="8" ${plein('objet-ombre-interne')}/>`
      + `<path d="M118 52h8c18 0 24 12 24 24s-8 26-30 26h-8" ${trait('objet-metal', 8)}/>`
      + `<path d="M24 38H120V86C120 112 104 126 72 126C40 126 24 112 24 86z" ${bord('objet-papier', 'objet-metal', 1.6)}/>`
      + `<ellipse cx="72" cy="38" rx="48" ry="10" ${bord('objet-papier', 'objet-metal', 1.6)}/>`
      + `<ellipse cx="72" cy="39" rx="41" ry="7" ${plein('objet-fonce')}/>`
      + `<path d="M34 54V86C34 100 40 108 48 113" ${trait('objet-reflet', 3)}/>`
      + `<path d="M58 22c-5-6 5-9 0-16M78 22c-5-6 5-9 0-16" ${trait('objet-reflet', 2.2)}/>`,
    poseZoom: { x: -65, y: 200, rotation: 0 },
    posePile: { x: -20, y: 190, rotation: 8, echelle: 1.1 },
  },
];

function geler(objet) {
  Object.freeze(objet.poseZoom);
  Object.freeze(objet.posePile);
  return Object.freeze(objet);
}

export const OBJETS_DE_PAILLASSE = Object.freeze(OBJETS.map(geler));

function erreur(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

// Lot 216 : chaque style a sa liste, aux mêmes noms ; un style inconnu rend l'objet sérieux.
export function objetParNom(nom, style = STYLE_SERIEUX) {
  const objet = (style === STYLE_CARTOON ? OBJETS_CARTOON : OBJETS_DE_PAILLASSE).find((o) => o.nom === nom);
  if (!objet) throw erreur('objet_inconnu');
  return objet;
}

// Partie pure de creerObjet (testable sans DOM) : les attributs du <svg> et son contenu.
export function balisageDeLObjet(nom, style = STYLE_SERIEUX) {
  const objet = objetParNom(nom, style);
  return {
    attributs: Object.freeze({ viewBox: objet.vue ?? `0 0 ${objet.largeur} ${objet.hauteur}`, width: objet.largeur, height: objet.hauteur, 'aria-hidden': 'true', focusable: 'false', class: 'objet-de-paillasse' }),
    contenu: objet.trace,
  };
}

// Les lots 203 et 207 le reprennent sur la fiche et l'écran de fin. Sans style donné, suit celui en cours (lot 216).
export function creerObjet(nom, style = styleDesDessins()) {
  const { attributs, contenu } = balisageDeLObjet(nom, style);
  const svg = document.createElementNS(NS, 'svg');
  for (const [cle, valeur] of Object.entries(attributs)) svg.setAttribute(cle, String(valeur));
  svg.innerHTML = contenu;
  return svg;
}
