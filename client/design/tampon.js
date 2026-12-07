// Tampon « Version simplifiée » (lot 203 § 6.5, design system § 9.17) : posé, jamais animé ; il ne dit pas quelles questions sont simplifiées.
import { TEXTES_DE_LA_FICHE } from '../fiche/regles-fiche.js';

export function creerTampon() {
  const tampon = document.createElement('div');
  tampon.className = 'tampon';
  tampon.setAttribute('role', 'img');
  tampon.setAttribute('aria-label', TEXTES_DE_LA_FICHE.tamponLibelle);
  for (const ligne of [TEXTES_DE_LA_FICHE.tamponLigne1, TEXTES_DE_LA_FICHE.tamponLigne2]) {
    const l = document.createElement('span');
    l.className = 'tampon-ligne';
    l.setAttribute('aria-hidden', 'true');
    l.textContent = ligne;
    tampon.append(l);
  }
  return tampon;
}
