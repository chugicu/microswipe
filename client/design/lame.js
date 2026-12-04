// Lame de microscope, une ligne de Profil (design system § 9.20 ; spec du lot 106 § 6.12) : ligne d'action (bouton) ou d'information.
import { creerIcone } from './icones.js';
import { lireJeton } from './mouvement.js';

const taille = (nom) => parseFloat(lireJeton(nom));

// Le chevron fait 18 px (design system § 9.20).
const TAILLE_CHEVRON = 18;

export function creerLame({ icone, texte, surAppui }) {
  const action = typeof surAppui === 'function';
  const lame = document.createElement(action ? 'button' : 'div');
  lame.className = action ? 'lame lame-action' : 'lame lame-information';
  if (action) {
    lame.type = 'button';
    lame.addEventListener('click', surAppui);
  }
  const depoli = document.createElement('span');
  depoli.className = 'lame-depoli';
  depoli.append(creerIcone(icone, taille('--taille-icone-lame')));
  const libelle = document.createElement('span');
  libelle.className = 'lame-texte';
  libelle.textContent = texte;
  lame.append(depoli, libelle);
  if (action) {
    const chevron = creerIcone('chevron', TAILLE_CHEVRON);
    chevron.classList.add('lame-chevron');
    lame.append(chevron);
  }
  return lame;
}
