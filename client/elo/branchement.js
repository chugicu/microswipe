// Branche l'estimation de l'ELO sur le synchroniseur et sa ligne sur l'écran Profil (lot-402.md § 6.9 et § 6.10). N'enregistre rien.
import { evenementsDeLIndex, indexEnCours } from '../contenu/index-en-cours.js';
import { ajouterLigneProfil, rafraichirProfil } from '../ecrans/profil.js';
import { demarrerSynchronisation } from '../sync/declencheurs.js';
import { estimerElo, texteElo } from './estimation.js';

const ORDRE_LIGNE_ELO = 30;

export function demarrerElo({ synchroniseur = demarrerSynchronisation() } = {}) {
  // Jeu fictif : pas de synchroniseur, donc aucun ELO.
  if (!synchroniseur) return;
  // Le paquet est relu à chaque appel, pour suivre un rechargement du contenu.
  synchroniseur.definirEstimateur((valeurDeBase, reponses, base) => {
    const index = indexEnCours();
    return estimerElo(base, reponses, index?.questionsParId ?? null, index?.reglages ?? null);
  });

  let texte = '';
  let derniereDemande = 0;
  const relire = async () => {
    derniereDemande += 1;
    const demande = derniereDemande;
    try {
      const lu = texteElo(await synchroniseur.lireElo());
      // Une lecture plus récente est partie entre-temps : la sienne l'emporte.
      if (demande !== derniereDemande || lu === texte) return;
      texte = lu;
      rafraichirProfil();
    } catch (erreur) {
      console.error(erreur);
    }
  };
  ajouterLigneProfil({ id: 'elo', ordre: ORDRE_LIGNE_ELO, lire: () => (texte === '' ? null : { icone: 'elo', texte }) });
  synchroniseur.evenements.addEventListener('file-changee', relire);
  synchroniseur.evenements.addEventListener('sync-terminee', relire);
  // Le contenu peut arriver après le démarrage, ou changer : l'estimation en dépend.
  evenementsDeLIndex.addEventListener('index-change', relire);
  relire();
}
