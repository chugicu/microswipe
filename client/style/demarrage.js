// Démarrage du style des dessins (lot-216.md § 6.9) : crée le suivi et ajoute la ligne de Profil qui ouvre le menu.
import { evenementsDuStyle, styleDesDessins } from '../design/style-des-dessins.js';
import { ajouterLigneProfil, rafraichirProfil } from '../ecrans/profil.js';
import { creerDepotDesPreferences } from '../vibration/depot-indexeddb.js';
import { ouvrirMenuDuStyle } from './menu.js';
import { CLE_DU_STYLE, ligneDeProfil, ORDRE_DE_LA_LIGNE } from './regles.js';
import { creerSuiviDuStyle } from './suivi.js';

// Un choix recrée les lames de Profil pendant que le menu est ouvert : la fiche rend alors le focus à une lame retirée de la page.
function rendreLeFocusALaLame() {
  const lame = document.querySelector(`[data-ligne="${CLE_DU_STYLE}"]`);
  if (lame && !lame.parentElement.contains(document.activeElement)) lame.focus();
}

// Le paramètre ne sert qu'à la page de vérification ; l'appli appelle sans rien.
export function demarrerStyle({ depot = creerDepotDesPreferences() } = {}) {
  const suivi = creerSuiviDuStyle({ depot, maintenant: () => new Date().toISOString() });
  const ouvrir = () => ouvrirMenuDuStyle({ choisir: suivi.choisir, surFermeture: rendreLeFocusALaLame });
  ajouterLigneProfil({ id: CLE_DU_STYLE, ordre: ORDRE_DE_LA_LIGNE, lire: () => ({ ...ligneDeProfil(styleDesDessins()), surAppui: ouvrir }) });
  evenementsDuStyle.addEventListener('style-change', () => rafraichirProfil());
  return suivi;
}
