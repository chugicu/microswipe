// Démarrage de la navigation (spec du lot 106 § 6.14) : écrans des onglets, carte ouverte derrière l'écran d'ouverture, bandeaux après lui.
import { accueilTermine as accueilTermineDeLaCoquille } from '../coquille/accueil.js';
import { etatDeLInstallation, lancerInstallationNative, evenements as evenementsDeLInstallation } from '../coquille/installation.js';
import { lireDuree } from '../design/mouvement.js';
import { ecranCarte } from '../ecrans/carte.js';
import { ecranModes } from '../ecrans/modes.js';
import { ecranCollection } from '../ecrans/collection.js';
import { creerEcranProfil, rafraichirProfil } from '../ecrans/profil.js';
import { cacherApresLOuverture, insererLesBarres } from './barres.js';
import { definirEcranParDefaut, installerLeRouteur, ongletCourant, evenements as evenementsDuRouteur } from './routeur.js';
import { installerFondDePage } from './fond.js';

export function afficherLaNavigation(conteneur, dependances = {}) {
  if (!conteneur) return;
  const deps = {
    etatDeLInstallation,
    lancerInstallationNative,
    evenementsDInstallation: evenementsDeLInstallation,
    accueilTermine: accueilTermineDeLaCoquille,
    ...dependances,
  };
  // Les lots suivants ont pu définir leurs écrans avant : les nôtres ne les remplacent pas.
  definirEcranParDefaut('carte', ecranCarte);
  definirEcranParDefaut('modes', ecranModes);
  definirEcranParDefaut('collection', ecranCollection);
  definirEcranParDefaut('profil', creerEcranProfil(deps));
  // Profil est relu à chaque affichage.
  evenementsDuRouteur.addEventListener('onglet-change', (e) => { if (e.detail.id === 'profil') rafraichirProfil(); });
  installerFondDePage({ evenements: evenementsDuRouteur, ongletCourant });
  installerLeRouteur(conteneur);
  deps.accueilTermine.then(() => {
    insererLesBarres(conteneur);
    setTimeout(cacherApresLOuverture, lireDuree('--duree-barres-a-l-ouverture'));
  });
}
