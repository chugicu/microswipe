// Revue des explications (lot-207.md § 6.7) : une feuille qui reprend chaque question de la partie qui a une explication, juste ou non, avec sa source.

import { ouvrirFiche } from '../../design/fiche.js';
import { creerCorpsDExplication } from './explication.js';
import { TEXTES_DE_LA_FIN } from './regles-fin.js';

const LIBELLES_DES_MARQUES = Object.freeze({
  juste: TEXTES_DE_LA_FIN.revueJuste,
  faux: TEXTES_DE_LA_FIN.revueFaux,
  partielle: TEXTES_DE_LA_FIN.revuePartielle,
});

export function creerContenuDeLaRevue(entrees) {
  const contenu = document.createElement('div');
  contenu.className = 'colonne-de-lecture revue';
  const liste = document.createElement('ol');
  liste.className = 'revue-liste';
  for (const entree of entrees) {
    const li = document.createElement('li');
    li.className = 'revue-entree';
    const tete = document.createElement('div');
    tete.className = 'revue-tete';
    const titre = document.createElement('p');
    titre.className = 'revue-titre';
    titre.textContent = entree.titre;
    const marque = document.createElement('span');
    marque.className = `revue-marque revue-marque-${entree.marque}`;
    marque.textContent = LIBELLES_DES_MARQUES[entree.marque];
    tete.append(titre, marque);
    li.append(tete, creerCorpsDExplication({ explication: entree.explication, sources: entree.sources, avecSuite: false }));
    liste.append(li);
  }
  contenu.append(liste);
  return contenu;
}

// Retour ou un glissement ferme la feuille et rend le focus au lien qui l'a ouverte (c'est celui de la fiche).
export function ouvrirLaRevue({ entrees, surFermeture, dependances = {} }) {
  const ouvrir = dependances.ouvrirFiche ?? ouvrirFiche;
  return ouvrir({ libelle: TEXTES_DE_LA_FIN.revueTitre, contenu: creerContenuDeLaRevue(entrees), surFermeture });
}
