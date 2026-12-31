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
import { demarrerSon } from './son/demarrage.js';
import { demarrerStyle } from './style/demarrage.js';
import { demarrerSynchronisation } from './sync/declencheurs.js';
import { demarrerElo } from './elo/branchement.js';
import { demarrerEtatDeLInterne } from './etat/demarrage.js';
import { demarrerSignalement } from './signalement/signalement.js';
import { installerMatieres } from './design/matieres.js';
import { demarrerOrientation } from './coquille/orientation.js';
import { afficherLaNavigation } from './navigation/demarrage.js';
import { demarrerModeTest } from './mode-test/demarrage.js';
import { demarrerArrivee } from './arrivee/arrivee.js';
import { demarrerEvaluation } from './evaluation/demarrage.js';
import { reglerLEvaluation } from './evaluation/attente.js';
import { brancherLesDroits, creerSecondTemps, demarrerCompte, effacerLesLignesLocalesReelles } from './compte/demarrage.js';

// Chaque lot suivant ajoute ici son propre démarrage (lot 105 : installerMatieres, en tête ; lot 109 : demarrerOrientation ; lot 107 : demarrerContenu ; lot 202 : demarrerIndexEnCours puis demarrerCarte ; lot 203 : demarrerFiche ; lot 204 : demarrerJeu, juste après ; lot 207 : demarrerFin, juste après demarrerJeu ; lot 208 : demarrerProgression ; lot 209 : demarrerReprise ; lot 210 : demarrerBestiaire ; lot 211 : demarrerRevelation ; lot 212 : demarrerAnimationsDeLaCarte ; lot 215 : demarrerVibration ; lot 216 : demarrerStyle ; lot 309 : demarrerSynchronisation ; lot 310 : demarrerEtatDeLInterne ; lot 311 : demarrerSignalement, en dernier), sans l'attendre.
const DEMARRAGES_BRANCHES = [installerMatieres, demarrerOrientation, demarrerContenu, demarrerIndexEnCours, demarrerCarte, demarrerFiche, demarrerJeu, demarrerFin, demarrerProgression, demarrerReprise, demarrerBestiaire, demarrerRevelation, demarrerAnimationsDeLaCarte, demarrerVibration, demarrerStyle, demarrerSynchronisation, demarrerEtatDeLInterne, demarrerSignalement];
// Lot 303 : les deux premiers se font sans compte (premier temps) ; tout le reste attend la session (second temps), dans le même ordre.
const DEMARRAGES_DU_PREMIER_TEMPS = DEMARRAGES_BRANCHES.slice(0, 2);
const DEMARRAGES_DU_SECOND_TEMPS = DEMARRAGES_BRANCHES.slice(2);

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
DEMARRAGES_DU_PREMIER_TEMPS.forEach(lancer);
// Lot 713 : le son n'a besoin ni du compte ni du contenu ; il se branche avant que la carte ne signale son premier monde.
lancer(() => demarrerSon());

const surLaPageDeVerification = location.hash === '#verifications-108';

// Après la session (lot 303) et l'arrivée du compte (lot 312) : les démarrages ci-dessus, puis le mode test, après la progression dont il reprend la source et les options, puis la navigation et le pré-test ou post-test (lot 313).
const secondTemps = creerSecondTemps({
  demarrages: DEMARRAGES_DU_SECOND_TEMPS,
  lancer,
  effacerLesLignesLocales: effacerLesLignesLocalesReelles,
  brancherLesDroits,
  suite: () => {
    lancer(demarrerElo); // lot 402 : après demarrerSynchronisation, dont il reprend le synchroniseur
    lancer(demarrerModeTest);
    if (!surLaPageDeVerification) {
      lancer(() => afficherLaNavigation(document.getElementById('appli')));
      // Lot 313 : juste après la navigation, donc après l'arrivée du compte ; la reprise attend qu'il soit réglé.
      lancer(demarrerEvaluation);
      // Ligne de Profil qui ouvre la page du lot 108 dans l'appli installée ; import dynamique : hors ligne, elle manque sans rien casser.
      lancer(() => import('./verifications/ligne-profil.js').then((ligne) => ligne.ajouterLigneDeVerification()));
    } else {
      reglerLEvaluation();
    }
  },
});
lancer(() => demarrerCompte({ secondTemps, arrivee: demarrerArrivee }));

// Page de vérification du lot 108 (réservée à l'auteur, retirée à la recette, lot 319) : l'ancre exacte l'affiche à la place de la navigation, avec ou sans session.
if (surLaPageDeVerification) {
  import('./verifications/page-108.js')
    .then((page) => page.afficherLaPageDeVerification(document.getElementById('appli')))
    .catch((erreur) => console.error(erreur));
}
annoncerAppliPrete();
