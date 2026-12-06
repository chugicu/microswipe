// Mouvement : lecture des jetons, mouvement réduit, ressort animé image par image (spec du lot 106 § 6.3). Aucune valeur de design écrite ici.
import { pasDuRessort, RESSORTS } from './ressort.js';

function erreur(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

export function lireJeton(nom) {
  const valeur = getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
  if (valeur === '') throw erreur('jeton_absent');
  return valeur;
}

export function lireNombre(nom) {
  const n = Number(lireJeton(nom));
  if (Number.isNaN(n)) throw erreur('jeton_illisible');
  return n;
}

export function lireDuree(nom) {
  const m = /^(-?[\d.]+)(ms|s)$/.exec(lireJeton(nom));
  if (!m) throw erreur('jeton_illisible');
  return m[2] === 's' ? Number(m[1]) * 1000 : Number(m[1]);
}

// Nombre de pixels d'un jeton écrit en px (« 600px » → 600).
export function lireLongueur(nom) {
  const m = /^(-?[\d.]+)px$/.exec(lireJeton(nom));
  if (!m) throw erreur('jeton_illisible');
  return Number(m[1]);
}

export function parametresDuRessort(nom) {
  if (!RESSORTS.includes(nom)) throw erreur('ressort_inconnu');
  return {
    raideur: lireNombre(`--ressort-${nom}-raideur`),
    amortissement: lireNombre(`--ressort-${nom}-amortissement`),
    arretEcart: lireNombre('--ressort-arret-ecart'),
    arretVitesse: lireNombre('--ressort-arret-vitesse'),
  };
}

const REQUETE = '(prefers-reduced-motion: reduce)';
export const mouvementReduit = () => window.matchMedia(REQUETE).matches;

export function surMouvementReduit(fn) {
  const liste = window.matchMedia(REQUETE);
  const ecouteur = (e) => fn(e.matches);
  liste.addEventListener('change', ecouteur);
  return () => liste.removeEventListener('change', ecouteur);
}

const IMAGE_MAX = 64; // ms : un onglet qui revient d'arrière-plan ne fait pas sauter le ressort

export function animerRessort({ appliquer, depuis, vers, vitesse = 0, ressort }) {
  if (mouvementReduit()) {
    appliquer(vers);
    return { termine: Promise.resolve(), arreter() {} };
  }
  const parametres = parametresDuRessort(ressort);
  let etat = { position: depuis, vitesse };
  let identifiant = 0;
  let fini = false;
  let resoudre;
  const termine = new Promise((r) => { resoudre = r; });
  const finir = () => { if (!fini) { fini = true; resoudre(); } };
  let dernier = null;
  const image = (t) => {
    if (fini) return;
    const dt = dernier === null ? 16 : Math.min(IMAGE_MAX, t - dernier);
    dernier = t;
    etat = pasDuRessort(etat, vers, parametres, dt);
    appliquer(etat.position);
    if (etat.auRepos) finir();
    else identifiant = requestAnimationFrame(image);
  };
  identifiant = requestAnimationFrame(image);
  return { termine, arreter() { cancelAnimationFrame(identifiant); finir(); } };
}
