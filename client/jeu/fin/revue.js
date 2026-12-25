// Revue des explications (lot-207.md § 6.7) : une feuille qui reprend chaque question de la partie qui a une explication, juste ou non, avec sa source.

import { ouvrirFiche } from '../../design/fiche.js';
import { creerCorpsDExplication } from './explication.js';
import { TEXTES_DE_LA_FIN } from './regles-fin.js';

const LIBELLES_DES_MARQUES = Object.freeze({
  juste: TEXTES_DE_LA_FIN.revueJuste,
  faux: TEXTES_DE_LA_FIN.revueFaux,
  partielle: TEXTES_DE_LA_FIN.revuePartielle,
});

// Point de branchement du signalement (lot-311.md § 6.12) : fn({ entree, etat, index, contexte, deplier }) → un nœud ou `null`. Un second appel remplace le premier.
let lienDeLaRevue = () => null;

export function definirLienDeLaRevue(fn) {
  if (typeof fn === 'function') lienDeLaRevue = fn;
}

function lienSansErreur(arguments_) {
  try {
    return lienDeLaRevue(arguments_) ?? null;
  } catch (erreur) {
    console.error(erreur);
    return null;
  }
}

export function creerContenuDeLaRevue(entrees, { etat, index, contexte } = {}) {
  const contenu = document.createElement('div');
  contenu.className = 'colonne-de-lecture revue';
  const liste = document.createElement('ol');
  liste.className = 'revue-liste';
  // Un seul élément déplié à la fois dans la revue ; `deplier` rend la fonction qui le replie.
  let deplie = null;
  const deplierSous = (li) => (element) => {
    deplie?.remove();
    deplie = element;
    li.append(element);
    return () => element.remove();
  };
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
    const lien = lienSansErreur({ entree, etat, index, contexte, deplier: deplierSous(li) });
    if (lien) li.append(lien);
    liste.append(li);
  }
  contenu.append(liste);
  return contenu;
}

// Retour ou un glissement ferme la feuille et rend le focus au lien qui l'a ouverte (c'est celui de la fiche).
export function ouvrirLaRevue({ entrees, etat, index, contexte, surFermeture, dependances = {} }) {
  const ouvrir = dependances.ouvrirFiche ?? ouvrirFiche;
  return ouvrir({ libelle: TEXTES_DE_LA_FIN.revueTitre, contenu: creerContenuDeLaRevue(entrees, { etat, index, contexte }), surFermeture });
}
