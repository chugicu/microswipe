// Écran par défaut de la carte (spec du lot 106 § 6.11) : la paillasse seule, dont un toucher bascule les bandeaux ; remplacé par le lot 202.
import { basculerBarres } from '../navigation/barres.js';

export function ecranCarte(conteneur) {
  // Un glissement ne produit pas de click : il ne bascule pas les bandeaux.
  conteneur.addEventListener('click', (evenement) => {
    if (evenement.target === conteneur) basculerBarres();
  });
}
