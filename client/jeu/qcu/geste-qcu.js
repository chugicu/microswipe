// Geste mimé du QCU sur la fiche du niveau (lot-205.md § 6.7) : trois barres empilées, un doigt touche celle du milieu, qui s'allume ; trois cycles, puis immobile.
// Les positions sont des données de dessin ; les tailles, durées et couleurs viennent des jetons. Aucune couleur de juste ou de faux.

import { definirGesteMime } from '../../fiche/gestes-mimes.js';
import { lireDuree, lireJeton, lireLongueur, lireNombre, mouvementReduit } from '../../design/mouvement.js';

// [part du cycle, doigt x, doigt y (parts de la zone, centre du doigt), doigt visible (0 ou 1, × opacité maximale), échelle du doigt, barre du milieu allumée].
export const IMAGES_DU_GESTE_QCU = Object.freeze([
  Object.freeze([0, 0.8, 0.95, 0, 1, 0]),
  Object.freeze([0.3, 0.62, 0.5, 1, 1, 0]),
  Object.freeze([0.4, 0.62, 0.5, 1, 0.85, 1]),
  Object.freeze([0.5, 0.62, 0.5, 1, 1, 1]),
  Object.freeze([0.75, 0.8, 0.95, 0, 1, 1]),
  Object.freeze([0.9, 0.8, 0.95, 0, 1, 0]),
  Object.freeze([1, 0.8, 0.95, 0, 1, 0]),
]);

function noeud(classe, parent, nom = 'span') {
  const e = document.createElement(nom);
  e.className = classe;
  if (parent) parent.append(e);
  return e;
}

// Images clés du doigt (transform, opacity) et de la barre allumée (opacity).
export function imagesClesDuGesteQcu({ largeur, hauteur, taille, opaciteMax, courbe }) {
  const doigt = IMAGES_DU_GESTE_QCU.map(([offset, x, y, visible, echelle]) => ({
    offset,
    transform: `translate(${x * largeur - taille / 2}px, ${y * hauteur - taille / 2}px) scale(${echelle})`,
    opacity: visible * opaciteMax,
    easing: courbe,
  }));
  const allumee = IMAGES_DU_GESTE_QCU.map((image) => ({ offset: image[0], opacity: image[5], easing: courbe }));
  return { doigt, allumee };
}

export function fabriqueDuGesteQcu() {
  const element = noeud('geste-mime geste-qcu', null, 'div');
  element.setAttribute('aria-hidden', 'true');
  const barres = noeud('geste-qcu-barres', element);
  let allumee = null;
  for (let i = 0; i < 3; i += 1) {
    const barre = noeud('geste-qcu-barre', barres);
    if (i === 1) allumee = noeud('geste-qcu-barre-allumee', barre);
  }
  const doigt = noeud('geste-qcu-doigt', element);
  return {
    element,
    lancer() {
      if (mouvementReduit()) return { arreter() {} };
      const images = imagesClesDuGesteQcu({
        largeur: lireLongueur('--geste-largeur'),
        hauteur: lireLongueur('--geste-hauteur'),
        taille: lireLongueur('--geste-doigt-taille'),
        opaciteMax: lireNombre('--geste-doigt-opacite'),
        courbe: lireJeton('--courbe-standard'),
      });
      const options = { duration: lireDuree('--duree-geste-mime'), iterations: lireNombre('--repetitions-geste-mime') };
      const animations = [doigt.animate(images.doigt, options), allumee.animate(images.allumee, options)];
      // À la fin des cycles, les animations sont retirées : doigt invisible, barres éteintes.
      animations.forEach((a) => { a.onfinish = () => a.cancel(); });
      return { arreter() { animations.forEach((a) => a.cancel()); } };
    },
  };
}

definirGesteMime('qcu', fabriqueDuGesteQcu);
