// Écran par défaut de Collection (spec du lot 106 § 6.11) : écran vide, remplacé par le lot 210.
import { creerEcranVide } from '../design/ecran-vide.js';
import { TEXTES_ECRANS_VIDES } from '../navigation/regles.js';

export function ecranCollection(conteneur) {
  conteneur.append(creerEcranVide({ icone: 'collection', texte: TEXTES_ECRANS_VIDES.collection }));
}
