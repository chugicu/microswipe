// Dessin de la carte (lot 202 § 6.8) : construit la scène (boîtes, strie, points, couvercles, objets) et les résumés de la pile dans le DOM, à partir du modèle.
// Aucune animation ici : la caméra, les fondus et les ondes sont dans carte.js et carte.css. Les valeurs visuelles viennent des jetons (carte.css) ; ne restent ici que les tracés de dessin.
import { creerIcone } from '../design/icones.js';
import { creerRangeeDEtoiles } from '../design/etoiles.js';
import { poserMilieu } from '../design/milieux.js';
import { creerObjet, objetParNom } from '../design/objets.js';
import { creerPastilleDEtat } from '../design/pastille-etat.js';
import { creerScotch } from '../design/scotch.js';
import { styleDesDessins } from '../design/style-des-dessins.js';
import { TEXTES_DE_LA_CARTE } from './regles-carte.js';
import { tailleDeCible } from './camera.js';

const NS = 'http://www.w3.org/2000/svg';
const COTE_DE_LA_BOITE = 310;

// Gouttes de condensation (x, y, diamètre), unités de scène ; jeu choisi par (rang − 1) mod 3.
export const JEUX_DE_GOUTTES = Object.freeze([
  Object.freeze([[246, 150, 5], [40, 150, 4], [228, 262, 6], [178, 34, 3]]),
  Object.freeze([[62, 110, 6], [236, 140, 4], [92, 250, 5], [248, 232, 3]]),
  Object.freeze([[70, 120, 6], [214, 168, 4], [160, 236, 5]]),
]);

function element(nom, classe, parent) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (parent) parent.append(e);
  return e;
}

function nombre(e, cle, valeur) {
  e.style.setProperty(cle, String(valeur));
}

// Strie : la strie à venir sur toute la longueur, puis la strie tracée jusqu'à `trace`.
function dessinerLaStrie(boite, strie) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'carte-strie');
  svg.setAttribute('viewBox', `0 0 ${COTE_DE_LA_BOITE} ${COTE_DE_LA_BOITE}`);
  svg.setAttribute('aria-hidden', 'true');
  for (const classe of ['strie-a-venir', 'strie-tracee']) {
    if (classe === 'strie-tracee' && strie.trace <= 0) continue; // un tiret de longueur nulle laisserait un point
    const chemin = document.createElementNS(NS, 'path');
    chemin.setAttribute('class', classe);
    chemin.setAttribute('d', strie.d);
    if (classe === 'strie-tracee') {
      chemin.setAttribute('pathLength', '1');
      chemin.setAttribute('stroke-dasharray', `${strie.trace} 1`);
    }
    svg.append(chemin);
  }
  boite.append(svg);
}

function corpsDeColonie(point) {
  const corps = element('span', `point-corps colonie colonie-${point.aspect}`);
  if (point.or) corps.classList.add('colonie-or');
  return corps;
}

function ondes(corps) {
  for (let i = 0; i < 2; i += 1) element('span', 'onde', corps);
}

function anneauEtCoeur(corps, test) {
  const anneau = element('span', test ? 'point-anneau point-anneau-test' : 'point-anneau', corps);
  element('span', 'point-coeur', anneau);
}

function etiquetteDeMecanique(corps, texte) {
  const scotch = creerScotch({ texte, angle: -4 });
  scotch.classList.add('point-etiquette', 'etiquette-zoom');
  corps.append(scotch);
}

function pastilleDeScore(corps, texte) {
  const p = element('span', 'point-pastille chiffres etiquette-zoom', corps);
  p.textContent = texte;
}

// Un point : un vrai bouton, centré sur sa position, dont la zone touchable est tailleDeCible.
function dessinerUnPoint({ point, monde, parent, tailleCible }) {
  const bouton = element('button', 'carte-point', parent);
  bouton.type = 'button';
  bouton.setAttribute('aria-label', point.libelle);
  bouton.dataset.niveau = point.niveau;
  bouton.dataset.monde = monde.monde;
  bouton.dataset.dessin = point.dessin;
  bouton.dataset.toucher = point.toucher;
  bouton.dataset.type = point.type;
  nombre(bouton, '--x', point.x);
  nombre(bouton, '--y', point.y);
  bouton.style.setProperty('--cible', `${tailleCible}px`);

  const corps = dessinerLeCorpsDuPoint(point);
  if (point.jouer && point.dessin !== 'boss-ouvert-test') {
    const jouer = element('span', 'point-jouer etiquette-zoom', corps);
    jouer.textContent = TEXTES_DE_LA_CARTE.jouer;
  }
  bouton.append(corps);
  return bouton;
}

// Le corps d'un point (colonie, anneau, verrou, bouclier) ; `fantome` (lot 212 § 6.9) : le dessin seul, sans étoiles, étiquette ni pastille,
// pour un ancien dessin posé au-dessus du nouveau le temps qu'il s'efface.
export function dessinerLeCorpsDuPoint(point, { fantome = false } = {}) {
  const test = point.dessin.endsWith('-test');
  let corps;
  switch (point.dessin) {
    case 'colonie': {
      corps = corpsDeColonie(point);
      if (!fantome && point.etoiles !== null && point.etoiles !== undefined) {
        const rangee = creerRangeeDEtoiles({ nombre: point.etoiles });
        rangee.classList.add('point-etoiles', 'etiquette-zoom');
        corps.append(rangee);
      }
      if (!fantome && point.etiquette) etiquetteDeMecanique(corps, point.etiquette.texte);
      break;
    }
    case 'courant':
      corps = element('span', 'point-corps');
      ondes(corps);
      anneauEtCoeur(corps, false);
      break;
    case 'ouvert':
    case 'ouvert-test':
      corps = element('span', 'point-corps');
      anneauEtCoeur(corps, test);
      break;
    case 'verrou':
      corps = element('span', 'point-corps verrou');
      break;
    case 'boss-ouvert':
    case 'boss-ouvert-test':
      corps = element('span', 'point-corps colonie colonie-boss');
      if (point.dessin === 'boss-ouvert-test') anneauEtCoeur(corps, true);
      else if (point.jouer) { ondes(corps); anneauEtCoeur(corps, false); }
      corps.append(creerIcone('bouclier', 18));
      break;
    case 'boss-reussi':
      corps = element('span', 'point-corps colonie colonie-boss colonie-or');
      corps.append(creerIcone('bouclier', 18));
      if (!fantome && point.score) pastilleDeScore(corps, point.score);
      break;
    case 'boss-verrou':
      corps = element('span', 'point-corps verrou verrou-boss');
      corps.append(creerIcone('bouclier', 18));
      if (!fantome && point.pastille) pastilleDeScore(corps, point.pastille.texte);
      break;
    default:
      corps = element('span', 'point-corps');
  }
  return corps;
}

// Exporté pour le fantôme du couvercle (lot 212 § 6.9) : le même dessin, rendu à l'appelant.
export function dessinerLeCouvercle(boite, monde) {
  const couvercle = element('div', 'carte-couvercle', boite);
  couvercle.dataset.monde = monde.monde;
  element('div', 'couvercle-reflet', couvercle);
  element('div', 'couvercle-ruban', couvercle);
  const message = element('div', 'couvercle-message', couvercle);
  message.append(creerScotch({ texte: monde.couvercle, angle: -4, lu: true }));
  return couvercle;
}

// Une boîte (de Pétri) avec tout ce qu'elle porte.
function dessinerLaBoite({ monde, parent, reglages }) {
  const boite = element('div', 'carte-boite', parent);
  boite.dataset.monde = monde.monde;
  boite.dataset.rang = String(monde.rang);
  element('div', 'boite-ombre', boite);
  element('div', 'boite-bord', boite);
  const gelose = element('div', 'gelose boite-gelose', boite);
  poserMilieu(gelose, monde.milieu);
  dessinerLaStrie(boite, monde.strie);
  const points = element('div', 'carte-points', boite);
  // Beaucoup de niveaux : colonies, étiquettes et étoiles rétrécissent pour rester lisibles.
  nombre(points, '--densite', densiteDuMonde(monde.points.length));
  const boutons = new Map();
  for (const point of monde.points) {
    boutons.set(point.niveau, dessinerUnPoint({ point, monde, parent: points, tailleCible: tailleDeCible(point.type === 'boss' ? 'boss' : 'niveau', reglages.echelleZoom, reglages) }));
  }
  element('div', 'boite-reflet', boite);
  for (const [x, y, d] of JEUX_DE_GOUTTES[(monde.rang - 1) % JEUX_DE_GOUTTES.length]) {
    const goutte = element('span', 'goutte', boite);
    nombre(goutte, '--x', x);
    nombre(goutte, '--y', y);
    nombre(goutte, '--d', d);
  }
  const scotch = creerScotch({ texte: monde.scotch, angle: -4 });
  scotch.classList.add('boite-scotch', 'etiquette-zoom');
  boite.append(scotch);
  if (!monde.ouvert) dessinerLeCouvercle(boite, monde);
  return { boite, boutons };
}

// 1 jusqu'à 7 points, puis de moins en moins, au plus 0,62 pour douze niveaux et le boss.
export function densiteDuMonde(nombreDePoints) {
  return Math.min(1, Math.max(0.62, 1 - (nombreDePoints - 7) * 0.065));
}

function positionnerLObjet(objet, { x, y, rotation }) {
  nombre(objet, '--x', x);
  nombre(objet, '--y', y);
  nombre(objet, '--rotation', `${rotation}deg`);
}

// Pose les deux objets d'un monde dans le style en cours (lot 216 § 6.5) ; carte.js le rappelle seul quand le style change.
export function dessinerLesObjets({ objetDeLaScene, objetDeLaPile, nom, disposition }) {
  const { poseZoom, posePile } = objetParNom(nom, styleDesDessins());
  positionnerLObjet(objetDeLaScene, poseZoom);
  objetDeLaScene.replaceChildren(creerObjet(nom));
  // Pose en unités de la pile : décalage depuis le centre du résumé, échelle relative à celle des boîtes.
  objetDeLaPile.style.setProperty('--gauche', `${disposition.xResume + disposition.resume / 2 + posePile.x * disposition.echelle}px`);
  objetDeLaPile.style.setProperty('--decalage', `${posePile.y * disposition.echelle}px`);
  objetDeLaPile.style.setProperty('--rotation', `${posePile.rotation}deg`);
  objetDeLaPile.style.setProperty('--echelle', String(posePile.echelle * disposition.echelle));
  objetDeLaPile.replaceChildren(creerObjet(nom));
}

// La scène et les couches fixes (résumés de la pile) pour le modèle donné.
// `reglages` : les nombres de camera.js + `echelleZoom` ; `disposition` : résultat de dispositionDeLaPile ; `centres` : centreDuMonde par rang.
export function construireLaScene({ modele, reglages, disposition, centreDuMonde }) {
  const n = modele.mondes.length;
  const plateau = element('div', 'carte-plateau');
  plateau.style.setProperty('--hauteur-scene', `${n * reglages.scenePasBoite - (reglages.scenePasBoite - reglages.sceneBoite)}px`);
  const resumes = element('div', 'carte-resumes');
  const mondes = new Map();

  for (const monde of modele.mondes) {
    const haut = (n - monde.rang) * reglages.scenePasBoite;
    const racine = element('div', 'carte-monde', plateau);
    racine.dataset.monde = monde.monde;
    racine.dataset.rang = String(monde.rang);
    racine.style.setProperty('--haut', `${haut}px`);

    // L'objet de la vue zoomée est dessous la boîte : elle le cache à moitié.
    const objetDeLaScene = element('div', 'carte-objet', racine);

    const { boite, boutons } = dessinerLaBoite({ monde, parent: racine, reglages });

    if (monde.rang < n) element('div', 'carte-pointille', plateau).style.setProperty('--haut', `${haut - 42}px`);

    // Résumé de la pile : un bouton centré sur la hauteur de sa boîte, et l'objet du monde dessous.
    const centre = centreDuMonde(monde.rang);
    const resume = element('button', 'carte-resume', resumes);
    resume.type = 'button';
    resume.setAttribute('aria-label', monde.libelle);
    resume.dataset.monde = monde.monde;
    resume.dataset.rang = String(monde.rang);
    resume.style.setProperty('--centre', `${centre * disposition.echelle}px`);
    resume.style.setProperty('--gauche', `${disposition.xResume}px`);
    resume.style.setProperty('--largeur', `${disposition.resume}px`);
    const scotchDuResume = creerScotch({ texte: TEXTES_DE_LA_CARTE.monde.replace('{n}', String(monde.numero)), angle: -3 });
    scotchDuResume.classList.add('resume-scotch');
    resume.append(scotchDuResume);
    if (monde.nom) element('span', 'resume-nom', resume).textContent = monde.nom;
    resume.append(creerPastilleDEtat(monde.pastille));

    const objetDeLaPile = element('div', 'carte-objet-pile', resumes);
    objetDeLaPile.style.setProperty('--centre', `${centre * disposition.echelle}px`);
    dessinerLesObjets({ objetDeLaScene, objetDeLaPile, nom: monde.objet, disposition });

    mondes.set(monde.monde, { racine, boite, boutons, resume, objetDeLaPile, objetDeLaScene });
  }
  return { plateau, resumes, mondes };
}

// Conteneur du défilement natif de la vue zoomée : le plateau, la hauteur à défiler et un aimant par monde (position de défilement qui le centre, en px).
export function construireLeDefilement({ plateau, hauteur, aimants }) {
  const defile = element('div', 'carte-defilement');
  defile.dataset.defilement = 'fixe';
  const contenu = element('div', 'carte-contenu', defile);
  contenu.style.height = `${hauteur}px`;
  contenu.append(plateau);
  for (const haut of aimants) element('div', 'carte-aimant', contenu).style.top = `${haut}px`;
  return defile;
}

// Le bouton « Tous les mondes » : vue zoomée seulement, centré en bas de la colonne.
export function construireLeBoutonTousLesMondes() {
  const bas = element('div', 'carte-bas');
  const bouton = element('button', 'bouton-tous-les-mondes', bas);
  bouton.type = 'button';
  bouton.append(creerIcone('tous-les-mondes', 24));
  const texte = element('span', null, bouton);
  texte.textContent = TEXTES_DE_LA_CARTE.tousLesMondes;
  return { bas, bouton };
}
