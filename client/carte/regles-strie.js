// Règles pures de la strie (lot 202 § 6.4) : gabarits, nombre de passes, placement des colonies à pas égal le long de la courbe.
// Les nombres ci-dessous sont des données de dessin en unités de scène (boîte de 310), pas des valeurs de mise en forme.

const LARGEUR_DE_LA_BOITE = 310;
const PAS_PAR_SEGMENT = 200; // échantillons par segment de Bézier pour mesurer la longueur
const NIVEAUX_MIN = 1;
const NIVEAUX_MAX = 12;

function erreur(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

// Points de passage à la main (décision 1) et tracé exact de la spline de Catmull-Rom qui les relie, arrondi au dixième.
export const GABARITS = Object.freeze({
  1: Object.freeze({
    points: Object.freeze([[70, 196], [118, 176], [168, 190], [214, 166], [240, 140]]),
    d: 'M70 196 C78 192.7 101.7 177 118 176 C134.3 175 152 191.7 168 190 C184 188.3 202 174.3 214 166 C226 157.7 235.7 144.3 240 140',
  }),
  2: Object.freeze({
    points: Object.freeze([[64, 222], [112, 240], [170, 232], [222, 214], [252, 184], [236, 150], [186, 140], [128, 128], [84, 104], [78, 78]]),
    d: 'M64 222 C72 225 94.3 238.3 112 240 C129.7 241.7 151.7 236.3 170 232 C188.3 227.7 208.3 222 222 214 C235.7 206 249.7 194.7 252 184 C254.3 173.3 247 157.3 236 150 C225 142.7 204 143.7 186 140 C168 136.3 145 134 128 128 C111 122 92.3 112.3 84 104 C75.7 95.7 79 82.3 78 78',
  }),
  3: Object.freeze({
    points: Object.freeze([[66, 236], [116, 250], [176, 244], [226, 228], [254, 202], [236, 176], [186, 174], [130, 164], [80, 150], [58, 122], [84, 96], [136, 98], [192, 86], [240, 70]]),
    d: 'M66 236 C74.3 238.3 97.7 248.7 116 250 C134.3 251.3 157.7 247.7 176 244 C194.3 240.3 213 235 226 228 C239 221 252.3 210.7 254 202 C255.7 193.3 247.3 180.7 236 176 C224.7 171.3 203.7 176 186 174 C168.3 172 147.7 168 130 164 C112.3 160 92 157 80 150 C68 143 57.3 131 58 122 C58.7 113 71 100 84 96 C97 92 118 99.7 136 98 C154 96.3 174.7 90.7 192 86 C209.3 81.3 232 72.7 240 70',
  }),
  4: Object.freeze({
    points: Object.freeze([[79, 241], [125, 253], [178, 248], [222, 233], [248, 211], [231, 191], [185, 191], [134, 184], [88, 171], [64, 149], [86, 126], [134, 128], [184, 119], [230, 108], [250, 86], [226, 66], [176, 62], [126, 58], [90, 49]]),
    d: 'M79 241 C86.7 243 108.5 251.8 125 253 C141.5 254.2 161.8 251.3 178 248 C194.2 244.7 210.3 239.2 222 233 C233.7 226.8 246.5 218 248 211 C249.5 204 241.5 194.3 231 191 C220.5 187.7 201.2 192.2 185 191 C168.8 189.8 150.2 187.3 134 184 C117.8 180.7 99.7 176.8 88 171 C76.3 165.2 64.3 156.5 64 149 C63.7 141.5 74.3 129.5 86 126 C97.7 122.5 117.7 129.2 134 128 C150.3 126.8 168 122.3 184 119 C200 115.7 219 113.5 230 108 C241 102.5 250.7 93 250 86 C249.3 79 238.3 70 226 66 C213.7 62 192.7 63.3 176 62 C159.3 60.7 140.3 60.2 126 58 C111.7 55.8 96 50.5 90 49',
  }),
});

// 1 pour 1 et 2 niveaux ; 2 pour 3 à 5 ; 3 pour 6 à 8 ; 4 pour 9 à 12.
export function nombreDePasses(nombreDeNiveaux) {
  if (!Number.isInteger(nombreDeNiveaux) || nombreDeNiveaux < NIVEAUX_MIN || nombreDeNiveaux > NIVEAUX_MAX) throw erreur('niveaux_hors_bornes');
  if (nombreDeNiveaux <= 2) return 1;
  if (nombreDeNiveaux <= 5) return 2;
  if (nombreDeNiveaux <= 8) return 3;
  return 4;
}

const arrondi = (v) => Math.round(v * 10) / 10;
const ecrire = (v) => String(arrondi(v));

// Segments de Bézier cubiques de la spline de Catmull-Rom uniforme (premier et dernier points répétés aux bouts).
export function segmentsDeLaSpline(points) {
  const segments = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    segments.push({
      p1,
      c1: [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6],
      c2: [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6],
      p2,
    });
  }
  return segments;
}

// Tracé SVG recalculé depuis les points de passage (sert au test qui vérifie le texte du gabarit).
export function tracerLaSpline(points) {
  const segments = segmentsDeLaSpline(points);
  const [x0, y0] = points[0];
  return `M${ecrire(x0)} ${ecrire(y0)} ${segments.map((s) => `C${ecrire(s.c1[0])} ${ecrire(s.c1[1])} ${ecrire(s.c2[0])} ${ecrire(s.c2[1])} ${ecrire(s.p2[0])} ${ecrire(s.p2[1])}`).join(' ')}`;
}

function pointDeBezier(s, t) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * s.p1[0] + b * s.c1[0] + c * s.c2[0] + d * s.p2[0], a * s.p1[1] + b * s.c1[1] + c * s.c2[1] + d * s.p2[1]];
}

// Courbe échantillonnée : [[x, y, longueurCumulee], …].
function echantillonner(points) {
  const echantillons = [];
  let longueur = 0;
  let precedent = null;
  segmentsDeLaSpline(points).forEach((segment, i) => {
    for (let k = i === 0 ? 0 : 1; k <= PAS_PAR_SEGMENT; k += 1) {
      const [x, y] = pointDeBezier(segment, k / PAS_PAR_SEGMENT);
      if (precedent) longueur += Math.hypot(x - precedent[0], y - precedent[1]);
      precedent = [x, y];
      echantillons.push([x, y, longueur]);
    }
  });
  return echantillons;
}

// Les chiffres du tracé vont deux par deux (x puis y) : on retourne les abscisses.
export function retournerLeTrace(d) {
  let rang = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (nombre) => {
    const valeur = Number(nombre);
    const est = rang % 2 === 0;
    rang += 1;
    return est ? ecrire(LARGEUR_DE_LA_BOITE - valeur) : nombre;
  });
}

// Un niveau de plus que de niveaux : le boss est au bout. `miroir` : gabarit retourné gauche-droite.
export function placerColonies(nombreDeNiveaux, miroir = false) {
  const passes = nombreDePasses(nombreDeNiveaux);
  const gabarit = GABARITS[passes];
  const echantillons = echantillonner(gabarit.points);
  const total = echantillons[echantillons.length - 1][2];
  const nombre = nombreDeNiveaux + 1;
  const points = [];
  let k = 0;
  for (let i = 0; i < nombre; i += 1) {
    const cible = (total * i) / (nombre - 1);
    while (k < echantillons.length - 2 && echantillons[k + 1][2] < cible) k += 1;
    const [xa, ya, la] = echantillons[k];
    const [xb, yb, lb] = echantillons[k + 1];
    const part = lb === la ? 0 : Math.min(1, Math.max(0, (cible - la) / (lb - la)));
    const x = arrondi(xa + (xb - xa) * part);
    const y = arrondi(ya + (yb - ya) * part);
    points.push(Object.freeze({ x: miroir ? arrondi(LARGEUR_DE_LA_BOITE - x) : x, y }));
  }
  return Object.freeze({ passes, d: miroir ? retournerLeTrace(gabarit.d) : gabarit.d, points: Object.freeze(points) });
}
