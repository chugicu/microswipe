// Annonce (lot 202 § 6.11, design system § 9.9) : une pastille en haut de la colonne, une seule à la fois, lue par les lecteurs d'écran sans prendre le focus.
// « Au plus 32 caractères » est une règle de rédaction des lots qui l'appellent, pas un contrôle.
import { lireDuree, lireJeton, mouvementReduit } from './mouvement.js';

let courante = null;

function retirer(annonce) {
  if (annonce.minuterie) clearTimeout(annonce.minuterie);
  if (annonce.animation) annonce.animation.cancel();
  annonce.element.remove();
  if (courante === annonce) courante = null;
}

export function annoncer(texte) {
  if (courante) retirer(courante);
  const element = document.createElement('div');
  element.className = 'annonce';
  element.setAttribute('role', 'status');
  element.setAttribute('aria-live', 'polite');
  element.textContent = texte;
  const colonne = document.getElementById('appli') ?? document.body;
  colonne.append(element);

  const annonce = { element, minuterie: null, animation: null };
  courante = annonce;
  const reduit = mouvementReduit();
  const entree = reduit ? lireDuree('--duree-courte') : lireDuree('--duree-moyenne');
  const decalage = reduit ? 0 : -lireDecalage();
  annonce.animation = element.animate(
    [{ opacity: 0, transform: `translateY(${decalage}px)` }, { opacity: 1, transform: 'translateY(0)' }],
    { duration: entree, easing: lireJeton('--courbe-sortie'), fill: 'both' },
  );
  annonce.minuterie = setTimeout(() => {
    if (courante !== annonce) return;
    const sortie = element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduit ? lireDuree('--duree-courte') : lireDuree('--duree-moyenne'), easing: lireJeton('--courbe-entree'), fill: 'both' });
    annonce.animation = sortie;
    sortie.onfinish = () => retirer(annonce);
  }, lireDuree('--duree-annonce'));
  return element;
}

// Montée de 12 px à l'entrée : la spec ne donne pas de jeton propre, celui du dialogue vaut aussi 12 px (noté dans PROGRESS.md).
function lireDecalage() {
  return parseFloat(lireJeton('--montee-dialogue'));
}
