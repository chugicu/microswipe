// Séquences passables d'un toucher (spec du lot 106 § 6.4) : pour les célébrations, la carte après une partie, l'écran de fin.
import { preparerSequence } from './regles-sequence.js';
import { lireDuree, lireJeton, mouvementReduit } from './mouvement.js';

export function jouerSequence(etapes) {
  const { passable } = preparerSequence(etapes, {
    maximum: lireDuree('--duree-celebration-max'),
    seuilPassable: lireDuree('--duree-longue'),
  });
  const animations = etapes.map((etape) => etape.element.animate(etape.images, {
    delay: etape.debut,
    duration: etape.duree,
    easing: lireJeton(etape.courbe.startsWith('--') ? etape.courbe : `--${etape.courbe}`),
    fill: 'both',
  }));
  const passer = () => animations.forEach((a) => { if (a.playState !== 'finished') a.finish(); });
  // Le toucher qui passe n'est ni arrêté ni absorbé : un bouton touché agit aussi.
  const surToucher = () => passer();
  const finir = () => document.removeEventListener('pointerdown', surToucher, true);
  const termine = Promise.all(animations.map((a) => a.finished.catch(() => {}))).then(finir);
  if (mouvementReduit()) passer();
  else if (passable) document.addEventListener('pointerdown', surToucher, true);
  return { termine, passer };
}
