// Écran vide d'un onglet en attente de son lot (design system § 9.21 ; spec du lot 106 § 6.11).
import { creerIcone } from './icones.js';
import { lireJeton } from './mouvement.js';

// Trait plus fin que les autres icônes (design system § 9.21).
const TRAIT_ICONE_VIDE = 1.4;

export function creerEcranVide({ icone, texte }) {
  const ecran = document.createElement('div');
  ecran.className = 'ecran-vide colonne-de-lecture';
  const dessin = creerIcone(icone, parseFloat(lireJeton('--taille-icone-vide')), TRAIT_ICONE_VIDE);
  dessin.classList.add('ecran-vide-icone');
  const ligne = document.createElement('p');
  ligne.className = 'ecran-vide-texte';
  ligne.textContent = texte;
  ecran.append(dessin, ligne);
  return ecran;
}
