// Routeur de l'appli (spec du lot 106 § 6.8) : onglets gardés en mémoire, écran enfant, entrées ajoutées ; l'adresse de la page ne change jamais.
import { lireDuree, lireJeton, mouvementReduit } from '../design/mouvement.js';
import { memoriserLeFocus } from '../design/piege-focus.js';
import { pileDeRetour } from '../design/retour.js';
import { mettreAJourLaNavigation, retirerLesBarres, remettreLesBarres } from './barres.js';
import { carteVisible, listeDesOnglets, effetDuChangementDOnglet, ONGLET_D_ACCUEIL, ONGLETS_DE_BASE, signalDeLaCarte } from './regles.js';

export const evenements = new EventTarget();

function erreur(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

const fabriques = new Map();
const ecrans = new Map(); // id → { element, construit }
let entrees = [];
let racine = null;
let courant = ONGLET_D_ACCUEIL;
let retirerLOnglet = null; // entrée de la pile du Retour qui ramène à la carte
let enfant = null; // { fermerDUnCoup }
let enRemplacement = false; // un écran enfant en remplace un autre : la carte reste cachée, rien n'est émis

// Lot 212 § 6.10 : « carte-visible » et « carte-cachee » partent d'ici seulement.
const carteEstVisible = () => carteVisible({ onglet: courant, enfantOuvert: enfant !== null });
function signalerLaCarte(avant) {
  const signal = signalDeLaCarte(avant, carteEstVisible());
  if (signal) evenements.dispatchEvent(new Event(signal));
}

const onglets = () => listeDesOnglets(entrees);
const existe = (id) => onglets().some((o) => o.id === id);

function creerConteneur(id) {
  const element = document.createElement('div');
  element.className = id === ONGLET_D_ACCUEIL ? 'ecran-onglet ecran-carte' : 'ecran-onglet ecran-page paillasse-claire';
  element.dataset.onglet = id;
  element.classList.add('ecran-cache');
  element.inert = true;
  racine.append(element);
  ecrans.set(id, { element, construit: false });
}

function construire(id) {
  const ecran = ecrans.get(id);
  if (ecran.construit) return;
  ecran.construit = true;
  const fabrique = fabriques.get(id);
  if (fabrique) fabrique(ecran.element);
}

function majNavigation() {
  mettreAJourLaNavigation(onglets(), courant, (id) => ouvrirOnglet(id));
}

function afficher(id, { fondu = true } = {}) {
  const avant = carteEstVisible();
  courant = id;
  if (!racine) return;
  if (!ecrans.has(id)) creerConteneur(id);
  construire(id);
  for (const [cle, { element }] of ecrans) {
    const visible = cle === id;
    element.classList.toggle('ecran-cache', !visible);
    element.inert = !visible || enfant !== null;
  }
  if (fondu) {
    // Entre onglets : fondu court, sans déplacement (design system § 7.6).
    ecrans.get(id).element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-courte'), easing: lireJeton('--courbe-standard') });
  }
  majNavigation();
  evenements.dispatchEvent(new CustomEvent('onglet-change', { detail: { id } }));
  signalerLaCarte(avant);
}

// --- Démarrage (client/navigation/demarrage.js) ---

export function installerLeRouteur(conteneur) {
  racine = conteneur;
  for (const onglet of onglets()) if (!ecrans.has(onglet.id)) creerConteneur(onglet.id);
  afficher(ONGLET_D_ACCUEIL, { fondu: false });
}

export function definirEcranParDefaut(id, fabrique) {
  if (!fabriques.has(id)) fabriques.set(id, fabrique);
}

// --- Pour les lots suivants ---

export function definirEcran(id, fabrique) {
  fabriques.set(id, fabrique);
}

export function rafraichirEcran(id) {
  const ecran = ecrans.get(id);
  if (!ecran || !ecran.construit) return;
  ecran.element.replaceChildren();
  ecran.construit = false;
  construire(id);
}

export function ouvrirOnglet(id) {
  if (!existe(id)) throw erreur('onglet_inconnu');
  const effet = effetDuChangementDOnglet(courant, id);
  if (effet === 'empiler') {
    retirerLOnglet = pileDeRetour().ajouter(() => {
      retirerLOnglet = null;
      afficher(ONGLET_D_ACCUEIL);
    });
  } else if (effet === 'retirer' && retirerLOnglet) {
    const retirer = retirerLOnglet;
    retirerLOnglet = null;
    retirer();
  }
  if (id !== courant || !racine) afficher(id);
}

export function ongletCourant() {
  return courant;
}

export function ajouterEntree({ id, libelle, icone, fabrique }) {
  const entree = Object.freeze({ id, libelle, icone });
  listeDesOnglets([...entrees, entree]); // onglet_en_double
  entrees = [...entrees, entree];
  if (fabrique) fabriques.set(id, fabrique);
  if (racine) {
    creerConteneur(id);
    majNavigation();
  }
}

export function retirerEntree(id) {
  if (ONGLETS_DE_BASE.some((o) => o.id === id)) throw erreur('onglet_de_base');
  if (!entrees.some((e) => e.id === id)) throw erreur('onglet_inconnu');
  if (courant === id) ouvrirOnglet(ONGLET_D_ACCUEIL);
  entrees = entrees.filter((e) => e.id !== id);
  fabriques.delete(id);
  const ecran = ecrans.get(id);
  if (ecran) ecran.element.remove();
  ecrans.delete(id);
  if (racine) majNavigation();
}

// Lot 213 : ferme l'écran enfant ouvert, d'un coup, sans demander (sortie du mode test) ; sans écran enfant, ne fait rien.
export function fermerLEcranEnfant() {
  if (enfant) enfant.imposerLaFermeture();
}

// `sansEntree` : l'écran est là d'un coup, sans montée ni fondu (quand il prend la place d'une fiche retirée, pour ne rien laisser voir derrière).
export function ouvrirEcranEnfant({ libelle, contenu, surRetour, sansEntree = false } = {}) {
  const avant = carteEstVisible();
  if (enfant) {
    enRemplacement = true;
    try { enfant.fermerDUnCoup(); } finally { enRemplacement = false; }
  }
  const rendreLeFocus = memoriserLeFocus();
  const element = document.createElement('section');
  element.className = 'ecran-enfant';
  element.setAttribute('role', 'region');
  element.setAttribute('aria-label', libelle);
  element.tabIndex = -1;
  const corps = document.createElement('div');
  corps.className = 'ecran-enfant-corps';
  if (contenu) corps.append(contenu);
  element.append(corps);

  let ferme = false;
  let retire = false;
  const sortir = () => {
    if (retire) return;
    retire = true;
    const carteAvant = carteEstVisible();
    element.remove();
    if (enfant && enfant.element === element) enfant = null;
    for (const { element: e } of ecrans.values()) e.inert = e.classList.contains('ecran-cache');
    remettreLesBarres();
    rendreLeFocus();
    evenements.dispatchEvent(new CustomEvent('ecran-enfant-change', { detail: { ouvert: false } }));
    if (!enRemplacement) signalerLaCarte(carteAvant);
  };

  const retirerDuRetour = pileDeRetour().ajouter(() => {
    if (typeof surRetour === 'function' && surRetour() === 'garder') return 'garder';
    fermer();
    return undefined;
  });

  function fermer() {
    if (ferme) return;
    ferme = true;
    retirerDuRetour();
    for (const a of element.getAnimations()) a.cancel();
    const animation = mouvementReduit()
      ? element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: lireDuree('--duree-courte'), easing: 'linear', fill: 'forwards' })
      : element.animate(
        [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: `translateY(${lireJeton('--decalage-ecran-enfant')})` }],
        { duration: lireDuree('--duree-moyenne'), easing: lireJeton('--courbe-entree'), fill: 'forwards' },
      );
    animation.finished.then(sortir, sortir);
  }

  retirerLesBarres();
  for (const { element: e } of ecrans.values()) e.inert = true;
  (racine ?? document.body).append(element);
  if (sansEntree) {
    // rien à animer
  } else if (mouvementReduit()) {
    element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-courte'), easing: 'linear' });
  } else {
    element.animate(
      [{ opacity: 0, transform: `translateY(${lireJeton('--decalage-ecran-enfant')})` }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: lireDuree('--duree-moyenne'), easing: lireJeton('--courbe-sortie') },
    );
  }
  element.focus();
  const fermerDUnCoup = () => { if (!ferme) { ferme = true; retirerDuRetour(); } sortir(); };
  // Lot 213 : fermeture imposée (sortie du mode test) ; `surRetour` est appelé pour que l'écran se libère, sa réponse est ignorée.
  const imposerLaFermeture = () => {
    try { if (typeof surRetour === 'function' && !ferme) surRetour(); } catch (e) { console.error(e); }
    fermerDUnCoup();
  };
  enfant = { element, fermerDUnCoup, imposerLaFermeture };
  evenements.dispatchEvent(new CustomEvent('ecran-enfant-change', { detail: { ouvert: true } }));
  signalerLaCarte(avant);
  return { element, corps, fermer };
}
