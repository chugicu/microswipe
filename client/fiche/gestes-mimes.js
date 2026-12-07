// Gestes mimés de la fiche (lot 203 § 6.8) : un registre par mécanique ; ce lot enregistre celui du Swipe, les lots de mécanique ajoutent le leur.
// Le tracé (parts du cycle) est une donnée de dessin ; les tailles, durées et angles viennent des jetons.
import { lireDuree, lireJeton, lireLongueur, lireNombre, mouvementReduit } from '../design/mouvement.js';
import { TEXTES_DE_LA_FICHE } from './regles-fiche.js';

const registre = new Map();

// fabrique() → { element, lancer() } ; lancer() → { arreter() }.
export function definirGesteMime(mecanique, fabrique) {
  registre.set(mecanique, fabrique);
}

export function gesteMimeDe(mecanique) {
  return registre.get(mecanique) ?? null;
}

// Parts du cycle du Swipe (tableau du § 6.8) : [part, position (−1 gauche, 0 centre, 1 droite), opacité de la carte, « Oui » allumée, « Non » allumée].
export const PARTS_DU_SWIPE = Object.freeze([
  Object.freeze([0, 0, 1, 0, 0]),
  Object.freeze([0.3, 1, 0, 1, 0]),
  Object.freeze([0.4, 0, 0, 0, 0]),
  Object.freeze([0.5, 0, 1, 0, 0]),
  Object.freeze([0.8, -1, 0, 0, 1]),
  Object.freeze([0.9, 0, 0, 0, 0]),
  Object.freeze([1, 0, 1, 0, 0]),
]);

// Images clés des trois éléments : seuls `transform`, `opacity`, `offset` et `easing`.
export function imagesClesDuSwipe({ deplacement, rotation, courbe }) {
  const carte = PARTS_DU_SWIPE.map(([offset, position, opacity]) => ({
    offset,
    transform: `translateX(${position * deplacement}px) rotate(${position * rotation}deg)`,
    opacity,
    easing: courbe,
  }));
  const cible = (colonne) => PARTS_DU_SWIPE.map((part) => ({ offset: part[0], opacity: part[colonne], easing: courbe }));
  return { carte, oui: cible(3), non: cible(4) };
}

function noeud(classe, parent, nom = 'span') {
  const e = document.createElement(nom);
  e.className = classe;
  if (parent) parent.append(e);
  return e;
}

function creerCible(classe, libelle, parent) {
  const cible = noeud(`geste-cible ${classe}`, parent);
  const eteinte = noeud('geste-cible-eteinte', cible);
  eteinte.textContent = libelle;
  const allumee = noeud('geste-cible-allumee', cible);
  allumee.textContent = libelle;
  return { cible, allumee };
}

function fabriqueDuSwipe() {
  const element = noeud('geste-mime', null, 'div');
  element.setAttribute('aria-hidden', 'true');
  const non = creerCible('geste-cible-non', TEXTES_DE_LA_FICHE.gesteNon, element);
  const oui = creerCible('geste-cible-oui', TEXTES_DE_LA_FICHE.gesteOui, element);
  const carte = noeud('geste-carte', element);
  return {
    element,
    lancer() {
      if (mouvementReduit()) return { arreter() {} };
      const images = imagesClesDuSwipe({
        deplacement: lireLongueur('--geste-deplacement'),
        rotation: parseFloat(lireJeton('--geste-rotation')),
        courbe: lireJeton('--courbe-standard'),
      });
      const options = { duration: lireDuree('--duree-geste-mime'), iterations: lireNombre('--repetitions-geste-mime') };
      const animations = [
        carte.animate(images.carte, options),
        oui.allumee.animate(images.oui, options),
        non.allumee.animate(images.non, options),
      ];
      // À la fin des cycles, l'animation est retirée : la carte reste au centre, les cibles éteintes.
      animations.forEach((a) => { a.onfinish = () => a.cancel(); });
      return { arreter() { animations.forEach((a) => a.cancel()); } };
    },
  };
}

definirGesteMime('swipe', fabriqueDuSwipe);
