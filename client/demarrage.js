// Démarrage de l'appli : branche l'installation, la mise à jour et les démarrages des lots suivants, puis affiche la navigation.
import { demarrerInstallation } from './coquille/installation.js';
import { demarrerMiseAJour } from './coquille/mise-a-jour.js';
import { annoncerAppliPrete } from './coquille/accueil.js';
import { demarrerContenu } from './contenu/demarrage.js';
import { demarrerIndexEnCours } from './contenu/index-en-cours.js';
import { demarrerCarte } from './carte/carte.js';
import { demarrerFiche } from './fiche/fiche-du-niveau.js';
import { demarrerJeu } from './jeu/ecran/lancement.js';
import { demarrerFin } from './jeu/fin/fin.js';
import { demarrerProgression } from './progression/demarrage.js';
import { demarrerReprise } from './reprise/demarrage.js';
import { demarrerBestiaire } from './bestiaire/demarrage.js';
import { demarrerRevelation } from './revelation/demarrage.js';
import { demarrerAnimationsDeLaCarte } from './carte/animations.js';
import { demarrerVibration } from './vibration/demarrage.js';
import { installerMatieres } from './design/matieres.js';
import { demarrerOrientation } from './coquille/orientation.js';
import { afficherLaNavigation } from './navigation/demarrage.js';
import { brancherAccesProvisoire } from './mode-test/acces-provisoire.js';
import { demarrerModeTest } from './mode-test/demarrage.js';

// Chaque lot suivant ajoute ici son propre démarrage (lot 105 : installerMatieres, en tête ; lot 109 : demarrerOrientation ; lot 107 : demarrerContenu ; lot 202 : demarrerIndexEnCours puis demarrerCarte ; lot 203 : demarrerFiche ; lot 204 : demarrerJeu, juste après ; lot 207 : demarrerFin, juste après demarrerJeu ; lot 208 : demarrerProgression ; lot 209 : demarrerReprise ; lot 210 : demarrerBestiaire ; lot 211 : demarrerRevelation ; lot 212 : demarrerAnimationsDeLaCarte ; lot 215 : demarrerVibration, en dernier), sans l'attendre.
const DEMARRAGES_BRANCHES = [installerMatieres, demarrerOrientation, demarrerContenu, demarrerIndexEnCours, demarrerCarte, demarrerFiche, demarrerJeu, demarrerFin, demarrerProgression, demarrerReprise, demarrerBestiaire, demarrerRevelation, demarrerAnimationsDeLaCarte, demarrerVibration];

// Une erreur d'un démarrage est écrite et n'empêche ni les autres ni l'affichage.
function lancer(demarrage) {
  try {
    const suite = demarrage();
    if (suite && typeof suite.catch === 'function') suite.catch((erreur) => console.error(erreur));
  } catch (erreur) {
    console.error(erreur);
  }
}

// Safari sur iPhone ignore user-scalable=no : on coupe le pincement à la main.
document.addEventListener('gesturestart', (evenement) => evenement.preventDefault());

lancer(demarrerInstallation);
lancer(() => demarrerMiseAJour({ pendantLAccueil: true }));
DEMARRAGES_BRANCHES.forEach(lancer);
// Lot 213 : fournisseurs provisoires du droit et du paquet « admin » (phase 2 ; lots 303 et 307 : remplacés), puis le mode test, après la progression dont il reprend la source et les options.
lancer(brancherAccesProvisoire);
lancer(demarrerModeTest);
// Page de vérification du lot 108 (réservée à l'auteur, retirée à la recette, lot 319) : l'ancre exacte l'affiche à la place de la navigation.
if (location.hash === '#verifications-108') {
  import('./verifications/page-108.js')
    .then((page) => page.afficherLaPageDeVerification(document.getElementById('appli')))
    .catch((erreur) => console.error(erreur));
} else {
  lancer(() => afficherLaNavigation(document.getElementById('appli')));
  // Ligne de Profil qui ouvre cette page dans l'appli installée ; import dynamique : hors ligne, elle manque sans rien casser.
  lancer(() => import('./verifications/ligne-profil.js').then((ligne) => ligne.ajouterLigneDeVerification()));
}
annoncerAppliPrete();
