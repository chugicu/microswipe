// Écran par défaut de la carte : délègue à creerCarte (lot 202), qui remplace la paillasse seule du lot 106.
import { creerCarte } from '../carte/carte.js';

export function ecranCarte(conteneur) {
  return creerCarte(conteneur);
}
