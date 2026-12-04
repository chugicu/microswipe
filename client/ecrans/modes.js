// Écran par défaut de Modes (spec du lot 106 § 6.11) : écran vide, remplacé par le lot 404.
import { creerEcranVide } from '../design/ecran-vide.js';
import { TEXTES_ECRANS_VIDES } from '../navigation/regles.js';

export function ecranModes(conteneur) {
  conteneur.append(creerEcranVide({ icone: 'modes', texte: TEXTES_ECRANS_VIDES.modes }));
}
