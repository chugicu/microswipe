// Écran « Tourne ton téléphone » (spec du lot 109 § 6.6) : recouvre l'appli sur un téléphone en paysage. Seul fichier de client/ qui lit `screen`.
import { creerIcone } from '../design/icones.js';
import { lireLongueur } from '../design/mouvement.js';
import { TEXTE_ORIENTATION, orientationBloquee as calculerBlocage } from './regles-orientation.js';

export const evenements = new EventTarget();

const TRAIT_ICONE = 1.4;
let bloquee = false;
let ecran = null;
let dejaDemarre = false;
let avantFocus = null;
const rendusInertes = [];

export const orientationBloquee = () => bloquee;

function mesuresDuNavigateur() {
  return {
    largeurEcran: screen.width,
    hauteurEcran: screen.height,
    typeOrientation: screen.orientation?.type,
    largeurFenetre: window.innerWidth,
    hauteurFenetre: window.innerHeight,
  };
}

function ecouterLeNavigateur(fn) {
  screen.orientation?.addEventListener('change', fn);
  window.addEventListener('resize', fn);
}

function creerEcran() {
  const e = document.createElement('div');
  e.className = 'ecran-orientation';
  e.setAttribute('role', 'alertdialog');
  e.setAttribute('aria-modal', 'true');
  e.setAttribute('aria-labelledby', 'ecran-orientation-texte');
  e.tabIndex = -1;
  e.hidden = true;
  const icone = creerIcone('telephone-tourne', lireLongueur('--taille-icone-vide'), TRAIT_ICONE);
  icone.classList.add('ecran-orientation-icone');
  const texte = document.createElement('p');
  texte.id = 'ecran-orientation-texte';
  texte.className = 'ecran-orientation-texte';
  texte.textContent = TEXTE_ORIENTATION;
  e.append(icone, texte);
  document.body.append(e);
  return e;
}

function montrer() {
  avantFocus = document.activeElement;
  ecran.hidden = false;
  for (const enfant of document.body.children) {
    if (enfant === ecran || enfant.inert) continue;
    enfant.inert = true;
    rendusInertes.push(enfant);
  }
  ecran.focus();
}

function cacher() {
  ecran.hidden = true;
  for (const enfant of rendusInertes.splice(0)) enfant.inert = false;
  const element = avantFocus;
  avantFocus = null;
  if (element && element !== document.body && document.contains(element) && !element.inert && typeof element.focus === 'function') element.focus();
}

// `dependances` (facultatif) : { lireMesures, ecouter } ; par défaut, les valeurs du navigateur.
export function demarrerOrientation(dependances = {}) {
  if (dejaDemarre) return;
  dejaDemarre = true;
  const lireMesures = dependances.lireMesures ?? mesuresDuNavigateur;
  const ecouter = dependances.ecouter ?? ecouterLeNavigateur;
  ecran = creerEcran();
  const seuil = lireLongueur('--seuil-large');
  const recalculer = () => {
    const nouvelle = calculerBlocage({ ...lireMesures(), seuil });
    if (nouvelle === bloquee) return;
    bloquee = nouvelle;
    if (bloquee) montrer();
    else cacher();
    evenements.dispatchEvent(new CustomEvent('orientation-change', { detail: { bloquee } }));
  };
  ecouter(recalculer);
  recalculer();
}
