// Ligne temporaire de Profil qui ouvre la page de vérification du lot 108 dans l'appli installée (sans barre d'adresse, l'ancre ne se tape pas) ; à retirer à la recette (lot 319).
import { ajouterLigneProfil } from '../ecrans/profil.js';

export const ORDRE_LIGNE_VERIFICATION = 90; // loin des ordres 10, 20 et 30 (installation, 309, 402)

function ouvrirLaPage() {
  // Changer seulement l'ancre ne recharge pas la page : on la remplace, puis on recharge.
  location.replace(`${location.pathname}${location.search}#verifications-108`);
  location.reload();
}

export function ajouterLigneDeVerification() {
  ajouterLigneProfil({
    id: 'verifications-108',
    ordre: ORDRE_LIGNE_VERIFICATION,
    lire: () => ({ icone: 'fleche', texte: 'Vérifications 108', surAppui: ouvrirLaPage }),
  });
}
