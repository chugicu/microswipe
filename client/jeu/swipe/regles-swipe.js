// Règles pures du swipe (lot-204.md § 6.3) : lecture de la clé `swipe` des Réglages d'un niveau, contenu de la carte, direction et allumage d'un geste, saisie.
// Aucun accès à la page : les seuils arrivent par paramètre, lus dans les jetons par la vue.

import { REPONSES_PROPOSEES_MIN } from '../moteur/constantes.js';
import { texte } from '../moteur/lecture.js';

// Sens → angle à l'écran, en degrés, l'axe vertical vers le bas.
export const SENS_DU_SWIPE = Object.freeze({
  droite: 0,
  'bas-droite': 45,
  bas: 90,
  'bas-gauche': 135,
  gauche: 180,
  'haut-gauche': 225,
  haut: 270,
  'haut-droite': 315,
});

// Case de la grille de 3 × 3 de chaque sens : [ligne, colonne], de 1 à 3 (décision 8).
export const CASE_DU_SENS = Object.freeze({
  'haut-gauche': Object.freeze([1, 1]),
  haut: Object.freeze([1, 2]),
  'haut-droite': Object.freeze([1, 3]),
  gauche: Object.freeze([2, 1]),
  droite: Object.freeze([2, 3]),
  'bas-gauche': Object.freeze([3, 1]),
  bas: Object.freeze([3, 2]),
  'bas-droite': Object.freeze([3, 3]),
});

// Écart angulaire au-delà duquel un geste ne vise aucune direction affichée (décision 9). Constante géométrique.
export const ECART_ANGULAIRE_MAX = 67.5;

// Au plus cinq directions (design system § 7.4) ; au moins le minimum du moteur.
const DIRECTIONS_MIN = Math.max(REPONSES_PROPOSEES_MIN, 2);
const DIRECTIONS_MAX = 5;

// Marge de calcul flottant pour comparer un angle ou une projection à son seuil (0,3 × 400 doit valoir 120, 45° doit rester une égalité).
const EPSILON = 1e-9;

const aPropriete = (objet, cle) => Object.prototype.hasOwnProperty.call(objet, cle);
const estObjetSimple = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);
const texteNonVide = (valeur) => typeof valeur === 'string' && texte(valeur) !== '';

const ILLISIBLE = Object.freeze({ lisible: false });

// « Onglet:Colonne » → [onglet, colonne], ou null (un seul « : », deux côtés non vides).
function lireEntreeDeCarte(entree) {
  if (typeof entree !== 'string') return null;
  const cotes = entree.split(':');
  if (cotes.length !== 2) return null;
  const onglet = texte(cotes[0]);
  const colonne = texte(cotes[1]);
  if (onglet === '' || colonne === '') return null;
  return [onglet, colonne];
}

function lireDirection(entree) {
  if (!estObjetSimple(entree)) return null;
  if (typeof entree.sens !== 'string' || !aPropriete(SENS_DU_SWIPE, entree.sens)) return null;
  if (!texteNonVide(entree.reponse) || !texteNonVide(entree.libelle)) return null;
  return Object.freeze({ sens: entree.sens, reponse: texte(entree.reponse), libelle: texte(entree.libelle) });
}

export function lireReglagesDuSwipe(texteReglages) {
  const brut = texte(texteReglages);
  if (brut === '') return ILLISIBLE;
  let lu;
  try {
    lu = JSON.parse(brut);
  } catch {
    return ILLISIBLE;
  }
  if (!estObjetSimple(lu) || lu.v !== 1 || !aPropriete(lu, 'swipe') || !estObjetSimple(lu.swipe)) return ILLISIBLE;
  const bloc = lu.swipe;

  if (!Array.isArray(bloc.directions) || bloc.directions.length < DIRECTIONS_MIN || bloc.directions.length > DIRECTIONS_MAX) return ILLISIBLE;
  const directions = [];
  for (const entree of bloc.directions) {
    const direction = lireDirection(entree);
    if (direction === null) return ILLISIBLE;
    if (directions.some((d) => d.sens === direction.sens || d.reponse === direction.reponse)) return ILLISIBLE;
    directions.push(direction);
  }

  let carte = [];
  if (aPropriete(bloc, 'carte')) {
    if (!Array.isArray(bloc.carte)) return ILLISIBLE;
    for (const entree of bloc.carte) {
      const lue = lireEntreeDeCarte(entree);
      if (lue === null) return ILLISIBLE;
      carte.push(`${lue[0]}:${lue[1]}`);
    }
  }

  let dessin = false;
  if (aPropriete(bloc, 'dessin')) {
    const valeur = typeof bloc.dessin === 'string' ? texte(bloc.dessin) : null;
    if (valeur !== 'oui' && valeur !== 'non') return ILLISIBLE;
    dessin = valeur === 'oui';
  }

  carte = Object.freeze(carte);
  return Object.freeze({ lisible: true, directions: Object.freeze(directions), carte, dessin });
}

// Ce que montre la carte (décision 5) : l'énoncé s'il est rempli, sinon les colonnes des faits choisies dans `carte`.
export function contenuDeLaCarte({ ligne, question, reglagesSwipe, index }) {
  const dessin = reglagesSwipe.dessin === true;
  const enonce = ligne && aPropriete(ligne, 'Énoncé') ? texte(ligne['Énoncé']) : '';
  if (enonce !== '') return Object.freeze({ lignes: Object.freeze([enonce]), colonnes: Object.freeze(['Questions:Énoncé']), dessin });

  const lignes = [];
  const colonnes = [];
  for (const entree of reglagesSwipe.carte) {
    const [onglet, colonne] = lireEntreeDeCarte(entree);
    for (const fait of question.faits) {
      if (fait.onglet !== onglet) continue;
      const lignesDuFait = index.faitsParCle.get(`${onglet}:${fait.identifiant}`);
      const ligneDuFait = lignesDuFait ? lignesDuFait[0] : undefined;
      // Une colonne absente est souvent une colonne non validée, retirée du paquet : la question n'est pas servie.
      if (!ligneDuFait || !aPropriete(ligneDuFait, colonne)) return Object.freeze({ motif: 'carte_illisible' });
      const valeur = texte(ligneDuFait[colonne]);
      if (valeur === '') return Object.freeze({ motif: 'carte_illisible' });
      lignes.push(valeur);
      if (!colonnes.includes(entree)) colonnes.push(entree);
    }
  }
  if (lignes.length === 0) return Object.freeze({ motif: 'carte_vide' });
  return Object.freeze({ lignes: Object.freeze(lignes), colonnes: Object.freeze(colonnes), dessin });
}

// Le `verifier` de la mécanique : null si le swipe sait poser la question, sinon un motif.
export function verifierQuestionDuSwipe({ question, ligne, niveau, index }) {
  const reglagesSwipe = lireReglagesDuSwipe(niveau ? niveau['Réglages'] : '');
  if (!reglagesSwipe.lisible) return 'reglages_du_swipe_illisibles';
  if (!reglagesSwipe.directions.some((d) => d.reponse === question.attendu[0])) return 'reponse_hors_directions';
  const contenu = contenuDeLaCarte({ ligne, question, reglagesSwipe, index });
  return contenu.motif ?? null;
}

const enRadians = (degres) => (degres * Math.PI) / 180;

function ecartAngulaire(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

// Direction affichée la plus proche d'un angle (écart strictement sous ECART_ANGULAIRE_MAX ; à égalité, la première).
function directionLaPlusProche(x, y, directions) {
  const angle = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  let choisie = null;
  let meilleur = Infinity;
  for (const direction of directions) {
    const ecart = ecartAngulaire(angle, SENS_DU_SWIPE[direction.sens]);
    // À égalité (au calcul flottant près), la première de la liste garde la place.
    if (ecart < meilleur - EPSILON) {
      meilleur = ecart;
      choisie = direction;
    }
  }
  return choisie !== null && meilleur < ECART_ANGULAIRE_MAX - EPSILON ? choisie : null;
}

function projection(x, y, sens) {
  const a = enRadians(SENS_DU_SWIPE[sens]);
  return x * Math.cos(a) + y * Math.sin(a);
}

function seuilDuSens(sens, { largeur, hauteur, seuils }) {
  return sens === 'gauche' || sens === 'droite' ? seuils.horizontal * largeur : seuils.vertical * hauteur;
}

export function directionDuGeste({ dx, dy, vx, vy, largeur, hauteur, directions, seuils }) {
  if (dx !== 0 || dy !== 0) {
    const s = directionLaPlusProche(dx, dy, directions);
    if (s !== null && projection(dx, dy, s.sens) >= seuilDuSens(s.sens, { largeur, hauteur, seuils }) - EPSILON) return s.sens;
  }
  if (Math.hypot(vx, vy) >= seuils.vitesse - EPSILON && (vx !== 0 || vy !== 0)) {
    const s = directionLaPlusProche(vx, vy, directions);
    if (s !== null && projection(vx, vy, s.sens) > 0) return s.sens;
  }
  return null;
}

export function allumageDuGeste({ dx, dy, largeur, hauteur, directions, seuils }) {
  if (dx === 0 && dy === 0) return null;
  const s = directionLaPlusProche(dx, dy, directions);
  if (s === null) return null;
  const seuil = seuilDuSens(s.sens, { largeur, hauteur, seuils });
  if (!(seuil > 0)) return null;
  const part = projection(dx, dy, s.sens) / seuil;
  if (part < seuils.allumageDebut - EPSILON) return null;
  const t = Math.max(0, (Math.min(part, 1) - seuils.allumageDebut) / (1 - seuils.allumageDebut));
  return Object.freeze({
    sens: s.sens,
    opacite: seuils.allumageOpacite + t * (1 - seuils.allumageOpacite),
    echelle: 1 + t * (seuils.allumageEchelle - 1),
  });
}

// Téléphone, 5 directions (décision de l'auteur, 7 décembre) : un bouton flotte au milieu à droite, devant la carte, les quatre autres se partagent deux au-dessus et deux en dessous, chaque paire de gauche à droite.
// Le flottant est le sens le plus proche de « droite » ; les quatre autres sont triés de haut en bas, puis de gauche à droite.
export const EMPLACEMENTS_A_CINQ = Object.freeze(['flottante', 'haut-gauche', 'haut-droite', 'bas-gauche', 'bas-droite']);

export function emplacementsDesCinqDirections(directions) {
  if (!Array.isArray(directions) || directions.length !== 5) return null;
  const arrondi = (n) => Math.round(n * 1000) / 1000;
  const vecteur = (sens) => {
    const angle = (SENS_DU_SWIPE[sens] * Math.PI) / 180;
    return { x: arrondi(Math.cos(angle)), y: arrondi(Math.sin(angle)) };
  };
  const ecartAvecDroite = (sens) => Math.min(SENS_DU_SWIPE[sens], 360 - SENS_DU_SWIPE[sens]);
  const sens = directions.map((d) => d.sens);
  const flottant = [...sens].sort((a, b) => ecartAvecDroite(a) - ecartAvecDroite(b) || SENS_DU_SWIPE[a] - SENS_DU_SWIPE[b])[0];
  const autres = sens.filter((x) => x !== flottant).sort((a, b) => vecteur(a).y - vecteur(b).y || vecteur(a).x - vecteur(b).x);
  const parX = (a, b) => vecteur(a).x - vecteur(b).x;
  const [haut1, haut2] = autres.slice(0, 2).sort(parX);
  const [bas1, bas2] = autres.slice(2).sort(parX);
  return Object.freeze({
    [flottant]: 'flottante',
    [haut1]: 'haut-gauche',
    [haut2]: 'haut-droite',
    [bas1]: 'bas-gauche',
    [bas2]: 'bas-droite',
  });
}

export function rotationDuGeste(dx, largeur, rotationMax) {
  if (!largeur) return 0;
  const r = (dx / largeur) * rotationMax;
  return Math.max(-rotationMax, Math.min(rotationMax, r));
}

// Nombre de réponses proposées d'un swipe = nombre de directions affichées (décision 6).
export function saisieDuSwipe({ direction, directions, temps }) {
  return { reponse: direction.reponse, temps, reponsesProposees: directions.length };
}

// Téléphone, 5 directions : le geste vise la place du bouton, pas l'angle du sens (décision de l'auteur, 8 décembre : le bouton en haut à gauche s'atteint par le coin haut gauche).
// Rend la table sens → sens visé (un des huit sens, à l'angle de l'emplacement), ou null hors des cinq directions.
const SENS_VISE_PAR_EMPLACEMENT = Object.freeze({ flottante: 'droite', 'haut-gauche': 'haut-gauche', 'haut-droite': 'haut-droite', 'bas-gauche': 'bas-gauche', 'bas-droite': 'bas-droite' });

export function sensVisesDesCinqDirections(directions) {
  const emplacements = emplacementsDesCinqDirections(directions);
  if (!emplacements) return null;
  return Object.freeze(Object.fromEntries(Object.entries(emplacements).map(([sens, e]) => [sens, SENS_VISE_PAR_EMPLACEMENT[e]])));
}
