// Démarrage de la vibration (lot-215.md § 6.6) : crée le suivi et ajoute la ligne de Profil, seulement là où le téléphone peut vibrer.
import { lireDuree } from '../design/mouvement.js';
import { evenementsDuJeu } from '../jeu/ecran/ecran-de-jeu.js';
import { ajouterLigneProfil, rafraichirProfil } from '../ecrans/profil.js';
import { creerDepotDesPreferences } from './depot-indexeddb.js';
import { CLE_DE_LA_VIBRATION, ORDRE_DE_LA_LIGNE } from './regles.js';
import { creerVibration } from './vibration.js';

// Les paramètres ne servent qu'à la page de vérification (doublures) ; l'appli appelle sans rien.
export function demarrerVibration({ evenements = evenementsDuJeu, navigateur = navigator, depot = creerDepotDesPreferences() } = {}) {
  const suivi = creerVibration({
    evenements,
    navigateur,
    depot,
    duree: lireDuree('--duree-vibration'),
    maintenant: () => new Date().toISOString(),
  });
  if (suivi.disponible) {
    ajouterLigneProfil({ id: CLE_DE_LA_VIBRATION, ordre: ORDRE_DE_LA_LIGNE, lire: () => suivi.ligneDeProfil() });
    suivi.evenements.addEventListener('vibration-change', () => rafraichirProfil());
    suivi.pret.then(() => rafraichirProfil());
  }
  return suivi;
}
