// Écran Admin du lot 213 (§ 6.4 ; design system § 13.1) : réduit au bouton d'entrée dans le mode test, et l'icône de son entrée de navigation.
// Les lots 315, 316 et 501 le complètent.
import { lireLongueur } from '../design/mouvement.js';
import { TEXTES_DU_MODE_TEST } from './regles.js';

const NS = 'http://www.w3.org/2000/svg';

// Clé de labo, trait 1,8 px comme les autres icônes de la navigation (choix de l'auteur du 11 décembre 2026 ; tracé « (proposé) », le lot 501 peut le remplacer).
export const TRACE_ICONE_ADMIN = '<circle cx="7.5" cy="12" r="4.3"/><circle cx="7.5" cy="12" r="1.5" opacity=".55"/><path d="M11.8 12H21M17 12v3.2M20 12v2.4"/>';

export function creerIconeAdmin(taille = lireLongueur('--taille-icone-onglet')) {
  const svg = document.createElementNS(NS, 'svg');
  for (const [cle, valeur] of Object.entries({
    viewBox: '0 0 24 24', width: taille, height: taille, fill: 'none', stroke: 'currentColor',
    'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false',
  })) svg.setAttribute(cle, String(valeur));
  svg.innerHTML = TRACE_ICONE_ADMIN;
  return svg;
}

// Message affiché pour chaque code de rejet de entrer() ; un code inconnu prend celui du paquet.
export function messageDuRefus(code) {
  return code === 'droit_refuse' ? TEXTES_DU_MODE_TEST.droitRefuse : TEXTES_DU_MODE_TEST.paquetIndisponible;
}

// entrer() → promesse ; rejet portant `code`. La réussite est traitée par l'appelant (la carte du mode test s'affiche).
export function creerEcranAdmin({ entrer }) {
  return (conteneur) => {
    const colonne = document.createElement('div');
    colonne.className = 'colonne-de-lecture ecran-admin';
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'bouton-principal';
    bouton.textContent = TEXTES_DU_MODE_TEST.boutonEntrer;
    const encadre = document.createElement('p');
    encadre.className = 'encadre-erreur';
    encadre.setAttribute('role', 'alert');
    encadre.hidden = true;
    bouton.addEventListener('click', () => {
      if (bouton.disabled) return;
      bouton.disabled = true;
      encadre.hidden = true;
      Promise.resolve()
        .then(() => entrer())
        .catch((erreur) => {
          encadre.textContent = messageDuRefus(erreur?.code);
          encadre.hidden = false;
        })
        .finally(() => { bouton.disabled = false; });
    });
    colonne.append(bouton, encadre);
    conteneur.append(colonne);
  };
}
