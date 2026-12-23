// Règles pures du style des dessins (lot-216.md § 6.6) : textes, lecture de la préférence, ligne de Profil, choix du menu.
import { STYLE_CARTOON, STYLE_PAR_DEFAUT, STYLE_SERIEUX, STYLES_DES_DESSINS } from '../design/style-des-dessins.js';

export const TEXTES_DU_STYLE = Object.freeze({
  ligneSerieux: 'Style des dessins : sérieux',
  ligneCartoon: 'Style des dessins : cartoon',
  titre: 'Style des dessins',
  serieux: 'Sérieux',
  cartoon: 'Cartoon',
  explication: 'Change les objets posés sur la paillasse. Le jeu et la collection restent les mêmes.',
  fermer: 'Fermer',
});

// Clé de la préférence et `id` de la ligne de Profil.
export const CLE_DU_STYLE = 'style-des-dessins';
export const ORDRE_DE_LA_LIGNE = 45;
export const OBJETS_DE_L_APERCU = Object.freeze(['tube', 'tasse']);

export function lireStyle(ligne) {
  return STYLES_DES_DESSINS.includes(ligne?.style) ? ligne.style : STYLE_PAR_DEFAUT;
}

export function ligneDePreference(style, maintenant) {
  return { cle: CLE_DU_STYLE, style, modifieeLe: maintenant };
}

export function ligneDeProfil(style) {
  return { icone: 'style', texte: style === STYLE_SERIEUX ? TEXTES_DU_STYLE.ligneSerieux : TEXTES_DU_STYLE.ligneCartoon };
}

export function choixDuMenu(style) {
  return [
    { valeur: STYLE_SERIEUX, libelle: TEXTES_DU_STYLE.serieux, choisi: style === STYLE_SERIEUX },
    { valeur: STYLE_CARTOON, libelle: TEXTES_DU_STYLE.cartoon, choisi: style === STYLE_CARTOON },
  ];
}
