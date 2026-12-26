// Démarrage de l'export (lot-314.md § 6.10) : la ligne « Résultats des tests » de Profil, avec le droit « résultats ». Le serveur revérifie le droit.
import { ajouterLigneProfil } from '../ecrans/profil.js';
import { lireDroits } from '../mode-test/acces.js';
import { ouvrirEcranEnfant } from '../navigation/routeur.js';
import { appelerServeur } from '../reseau/appel-serveur.js';
import { creerEcranDeLExport } from './ecran.js';
import { ORDRE_LIGNE_EXPORT, TEXTES_DE_L_EXPORT as T } from './regles.js';

let demarre = false;

// `appel` ne sert qu'à la page de vérification ; l'appli appelle sans rien.
export async function demarrerExport({ appel = appelerServeur } = {}) {
  if (demarre) return;
  demarre = true;
  const droits = await lireDroits();
  if (droits.resultats !== true) return;
  const ouvrir = () => {
    let enfant = null;
    const ecran = creerEcranDeLExport({
      appelerServeur: appel,
      surFermer: () => {
        ecran.abandonner();
        enfant?.fermer();
      },
    });
    // Le bouton Retour ferme aussi l'écran : la réponse attendue est alors ignorée.
    enfant = ouvrirEcranEnfant({ libelle: T.titre, contenu: ecran.racine, surRetour: () => ecran.abandonner() });
  };
  ajouterLigneProfil({ id: 'export', ordre: ORDRE_LIGNE_EXPORT, lire: () => ({ icone: 'partager', texte: T.ligneProfil, surAppui: ouvrir }) });
}
