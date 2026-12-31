// Démarrage du son (lot 713) : relie le moteur, les réglages et l'écoute de l'appli ; déverrouille l'audio au premier toucher.
// Sur iPhone, l'audio d'une page suit l'interrupteur silencieux du téléphone : rien à régler ici.
import { indexEnCours } from '../contenu/index-en-cours.js';
import { lireDuree, mouvementReduit } from '../design/mouvement.js';
import { ajouterLigneProfil, rafraichirProfil } from '../ecrans/profil.js';
import { evenementsDuJeu } from '../jeu/ecran/ecran-de-jeu.js';
import { evenements as evenementsDeNavigation } from '../navigation/routeur.js';
import { creerDepotDesPreferences } from '../vibration/depot-indexeddb.js';
import { BRUITS } from './catalogue.js';
import { creerChargeur } from './chargeur.js';
import { creerEcoute } from './ecoute.js';
import { creerMoteur } from './moteur.js';
import { creerReglagesDuSon } from './reglages.js';
import { ambianceDeLHeure, CLES_DES_PREFERENCES, ORDRES_DES_LIGNES } from './regles.js';
import { evenementsDuSon } from './signal.js';

// Décodés dès le premier toucher : ce sont eux qui doivent répondre sans délai.
const BRUITS_IMMEDIATS = Object.keys(BRUITS).filter((n) => /^(toucher|valider|retour|onglet|juste|faux|glisse|carte-arrive|fiche-)/.test(n));
const ATTENTE_AVANT_DE_GARDER_MS = 6000;

const lireDurees = () => ({
  colonie: lireDuree('--fin-colonie-debut'),
  etoiles: [lireDuree('--fin-etoile-gauche-debut'), lireDuree('--fin-etoile-droite-debut'), lireDuree('--fin-etoile-milieu-debut')],
});

let instance = null;
export const sonDeLAppli = () => instance;

export function demarrerSon({ page = document, depot = creerDepotDesPreferences(), fabrique = window.AudioContext ?? window.webkitAudioContext } = {}) {
  if (instance || typeof fabrique !== 'function') return instance;
  const chargeur = creerChargeur();
  const moteur = creerMoteur({ creerContexte: () => new fabrique({ latencyHint: 'interactive' }), chargeur, ambiance: () => ambianceDeLHeure(new Date().getHours()) });
  const ecoute = creerEcoute({
    moteur, jeu: evenementsDuJeu, navigation: evenementsDeNavigation, son: evenementsDuSon, lireIndex: indexEnCours, lireDurees, mouvementReduit,
  });
  const reglages = creerReglagesDuSon({
    depot,
    maintenant: () => new Date().toISOString(),
    surChangement: (actifs) => { moteur.regler(actifs); rafraichirProfil(); },
  });

  let reveille = false;
  const reveiller = () => {
    moteur.deverrouiller();
    if (reveille) return;
    reveille = true;
    moteur.preparer(BRUITS_IMMEDIATS);
    ecoute.commencer();
    // Tous les bruitages serviront hors ligne ; ils passent après l'ouverture de l'appli, et jamais en économie de données.
    if (!navigator.connection?.saveData) setTimeout(() => chargeur.garder(Object.keys(BRUITS).map((n) => `bruits/${n}`)), ATTENTE_AVANT_DE_GARDER_MS);
  };
  // « pointerup » et « click » en plus : Safari n'accepte pas toujours « pointerdown » pour ouvrir l'audio.
  for (const nom of ['pointerdown', 'pointerup', 'click', 'keydown']) page.addEventListener(nom, reveiller, { capture: true, passive: true });
  page.addEventListener('click', (evenement) => {
    const bouton = evenement.target?.closest?.('button, [role="button"], [role="checkbox"], [role="radio"]');
    // Après les écouteurs de l'écran : une case cochée a déjà son nouvel état.
    if (bouton) queueMicrotask(() => ecoute.toucher(bouton));
  });
  page.addEventListener('visibilitychange', () => moteur.definirVisible(page.visibilityState !== 'hidden'));

  for (const sorte of ['musique', 'bruitages']) {
    ajouterLigneProfil({ id: CLES_DES_PREFERENCES[sorte], ordre: ORDRES_DES_LIGNES[sorte], lire: () => reglages.ligneDeProfil(sorte) });
  }
  instance = { moteur, ecoute, reglages };
  return instance;
}
