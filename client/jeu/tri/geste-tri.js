// Geste mimé du Tri sur la fiche du niveau (lot-206.md § 6.8) : une petite étiquette glisse dans l'une de deux cases, qui s'allume ; trois cycles, puis immobile.
// Les positions sont des données de dessin ; les tailles, durées et couleurs viennent des jetons. Aucune couleur de juste ou de faux.

import { definirGesteMime } from '../../fiche/gestes-mimes.js';
import { lireDuree, lireJeton, lireLongueur, lireNombre, mouvementReduit } from '../../design/mouvement.js';

// [part du cycle, x, y (parts de la zone, centre de l'étiquette et du doigt), doigt visible (0 ou 1, × opacité maximale), échelle de l'étiquette, case de droite allumée].
export const IMAGES_DU_GESTE_TRI = Object.freeze([
  Object.freeze([0, 0.3, 0.28, 0, 1, 0]),
  Object.freeze([0.15, 0.3, 0.28, 1, 1.04, 0]),
  Object.freeze([0.55, 0.7, 0.74, 1, 1.04, 1]),
  Object.freeze([0.65, 0.7, 0.74, 0, 1, 1]),
  Object.freeze([0.9, 0.7, 0.74, 0, 1, 0]),
  Object.freeze([1, 0.3, 0.28, 0, 1, 0]),
]);

function noeud(classe, parent, nom = 'span') {
  const e = document.createElement(nom);
  e.className = classe;
  if (parent) parent.append(e);
  return e;
}

// Images clés de l'étiquette et du doigt (transform, opacity) et de la case allumée (opacity). L'étiquette et le doigt sont posés en (0, 0) et déplacés par translate.
export function imagesClesDuGesteTri({ largeur, hauteur, taille, etiquetteLargeur, etiquetteHauteur, opaciteMax, courbe }) {
  const etiquette = IMAGES_DU_GESTE_TRI.map(([offset, x, y, , echelle]) => ({
    offset,
    transform: `translate(${x * largeur - etiquetteLargeur / 2}px, ${y * hauteur - etiquetteHauteur / 2}px) scale(${echelle})`,
    easing: courbe,
  }));
  const doigt = IMAGES_DU_GESTE_TRI.map(([offset, x, y, visible]) => ({
    offset,
    transform: `translate(${x * largeur - taille / 2}px, ${y * hauteur - taille / 2}px)`,
    opacity: visible * opaciteMax,
    easing: courbe,
  }));
  const allumee = IMAGES_DU_GESTE_TRI.map((image) => ({ offset: image[0], opacity: image[5], easing: courbe }));
  return { etiquette, doigt, allumee };
}

export function fabriqueDuGesteTri() {
  const element = noeud('geste-mime geste-tri', null, 'div');
  element.setAttribute('aria-hidden', 'true');
  const cases = noeud('geste-tri-cases', element);
  noeud('geste-tri-case', cases); // case de gauche, éteinte
  const droite = noeud('geste-tri-case', cases);
  const allumee = noeud('geste-tri-case-allumee', droite);
  const etiquette = noeud('geste-tri-etiquette', element);
  const doigt = noeud('geste-tri-doigt', element);
  return {
    element,
    lancer() {
      if (mouvementReduit()) return { arreter() {} };
      const images = imagesClesDuGesteTri({
        largeur: lireLongueur('--geste-largeur'),
        hauteur: lireLongueur('--geste-hauteur'),
        taille: lireLongueur('--geste-doigt-taille'),
        etiquetteLargeur: lireLongueur('--geste-tri-etiquette-largeur'),
        etiquetteHauteur: lireLongueur('--geste-tri-etiquette-hauteur'),
        opaciteMax: lireNombre('--geste-doigt-opacite'),
        courbe: lireJeton('--courbe-standard'),
      });
      const options = { duration: lireDuree('--duree-geste-mime'), iterations: lireNombre('--repetitions-geste-mime') };
      const animations = [etiquette.animate(images.etiquette, options), doigt.animate(images.doigt, options), allumee.animate(images.allumee, options)];
      // À la fin des cycles, les animations sont retirées : étiquette en haut à gauche, doigt invisible, cases éteintes.
      animations.forEach((a) => { a.onfinish = () => a.cancel(); });
      return { arreter() { animations.forEach((a) => a.cancel()); } };
    },
  };
}

definirGesteMime('tri', fabriqueDuGesteTri);
