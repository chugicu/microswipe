// Barre du haut et navigation du bas (design system § 9.2, § 9.3 ; spec du lot 106 § 6.9) : masquables sur la carte seulement.
import { creerIcone } from '../design/icones.js';
import { creerEtoile } from '../design/etoiles.js';
import { lireJeton } from '../design/mouvement.js';
import { ONGLET_D_ACCUEIL, titreDeLaBarre } from './regles.js';

export const evenements = new EventTarget();

const taille = (nom) => parseFloat(lireJeton(nom));

let haut = null;
let bas = null;
let surtitre = null;
let titre = null;
let pastille = null;
let nav = null;
let titreDeLaCarte = null;
let totalEtoiles = null;
let visibles = true;
let ongletCourant = { id: ONGLET_D_ACCUEIL, libelle: 'Carte' };
let conteneurDesBarres = null;
let retirees = false;
let action = false; // l'interne (ou un lot) a agi sur les barres depuis l'ouverture

function construire() {
  haut = document.createElement('header');
  haut.className = 'barre-haut';
  const logo = document.createElement('img');
  logo.className = 'barre-logo';
  logo.src = new URL('../images/logo-ios.png', import.meta.url).href;
  logo.alt = 'MicroSwipe';
  const textes = document.createElement('div');
  textes.className = 'barre-textes';
  surtitre = document.createElement('p');
  surtitre.className = 'barre-surtitre';
  titre = document.createElement('h1');
  titre.className = 'barre-titre';
  textes.append(surtitre, titre);
  pastille = document.createElement('p');
  pastille.className = 'pastille-etoiles chiffres';
  haut.append(logo, textes, pastille);

  bas = document.createElement('nav');
  bas.className = 'navigation';
  bas.setAttribute('aria-label', 'Navigation principale');
  nav = document.createElement('div');
  nav.className = 'navigation-entrees';
  bas.append(nav);

  // Masquées, elles restent dans l'ordre du clavier : le focus les fait revenir.
  for (const barre of [haut, bas]) barre.addEventListener('focusin', () => { if (!visibles) montrerBarres(); });
  rafraichirHaut();
}

function rafraichirHaut() {
  if (!haut) return;
  const t = titreDeLaBarre(ongletCourant, titreDeLaCarte);
  surtitre.textContent = t.surtitre;
  titre.textContent = t.titre;
  const surLaCarte = ongletCourant.id === ONGLET_D_ACCUEIL;
  if (surLaCarte && totalEtoiles !== null) {
    pastille.replaceChildren(creerEtoile({ pleine: true, sombre: true, taille: taille('--taille-etoile-barre') }), document.createTextNode(String(totalEtoiles)));
    pastille.setAttribute('aria-label', `${totalEtoiles} étoiles`);
    pastille.hidden = false;
  } else {
    pastille.replaceChildren();
    pastille.removeAttribute('aria-label');
    pastille.hidden = true;
  }
}

function appliquerVisibilite() {
  if (!haut) return;
  haut.classList.toggle('barres-masquees', !visibles);
  bas.classList.toggle('barres-masquees', !visibles);
}

function changerVisibilite(valeur) {
  if (valeur === visibles) return;
  visibles = valeur;
  appliquerVisibilite();
  evenements.dispatchEvent(new CustomEvent('barres-change', { detail: { visibles } }));
}

// --- Pour le routeur et le démarrage ---

export function mettreAJourLaNavigation(onglets, courant, surChoix) {
  if (!haut) construire();
  ongletCourant = onglets.find((o) => o.id === courant) ?? ongletCourant;
  nav.replaceChildren(...onglets.map((onglet) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'onglet';
    b.dataset.onglet = onglet.id;
    const icone = document.createElement('span');
    icone.className = 'onglet-icone';
    icone.append(typeof onglet.icone === 'string' ? creerIcone(onglet.icone, taille('--taille-icone-onglet')) : onglet.icone.cloneNode(true));
    const libelle = document.createElement('span');
    libelle.className = 'onglet-libelle';
    libelle.textContent = onglet.libelle;
    b.append(icone, libelle);
    if (onglet.id === courant) b.setAttribute('aria-current', 'page');
    b.addEventListener('click', () => surChoix(onglet.id));
    return b;
  }));
  // Hors de la carte, les bandeaux restent affichés.
  if (courant !== ONGLET_D_ACCUEIL) {
    action = true;
    changerVisibilite(true);
  }
  rafraichirHaut();
}

export function insererLesBarres(conteneur) {
  if (!haut) construire();
  conteneurDesBarres = conteneur;
  if (!retirees) conteneur.append(haut, bas);
}

// Écran enfant : les bandeaux sortent de la page, puis reviennent dans l'état où ils étaient.
export function retirerLesBarres() {
  retirees = true;
  if (haut) { haut.remove(); bas.remove(); }
}

export function remettreLesBarres() {
  retirees = false;
  if (conteneurDesBarres && haut) conteneurDesBarres.append(haut, bas);
}

// --- Pour les lots suivants ---

export function definirTitreDeLaCarte(valeur) {
  titreDeLaCarte = valeur;
  rafraichirHaut();
}

export function definirTotalEtoiles(nombre) {
  if (nombre !== null && !(Number.isInteger(nombre) && nombre >= 0)) {
    const e = new Error('total_etoiles_invalide');
    e.code = 'total_etoiles_invalide';
    throw e;
  }
  totalEtoiles = nombre;
  rafraichirHaut();
}

const surLaCarte = () => ongletCourant.id === ONGLET_D_ACCUEIL;

export function montrerBarres() {
  if (!surLaCarte()) return;
  action = true;
  changerVisibilite(true);
}

export function cacherBarres() {
  if (!surLaCarte()) return;
  action = true;
  changerVisibilite(false);
}

export function basculerBarres() {
  if (!surLaCarte()) return;
  action = true;
  changerVisibilite(!visibles);
}

export function barresVisibles() {
  return visibles;
}

// Cache des barres après l'apparition de l'ouverture, sans compter comme une action de l'interne.
export function cacherApresLOuverture() {
  if (!surLaCarte() || action) return;
  changerVisibilite(false);
}
