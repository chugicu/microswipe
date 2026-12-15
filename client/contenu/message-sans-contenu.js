// Message de la carte tant que le paquet « internes » n'est pas là (lot-307.md § 6.9) : chargement, réseau, ou contenu indisponible, avec « Réessayer ».
import { creerEcranVide } from '../design/ecran-vide.js';
import { etatDuMessage, TEXTES_DU_CONTENU } from './regles-source.js';

export function creerMessageSansContenu({ chargeur, surReessayer }) {
  const element = document.createElement('div');
  element.setAttribute('role', 'status');
  let bouton = null;
  let dernierEtat;

  function mettreAJour() {
    const info = chargeur.etat('internes');
    const enCours = chargeur.enCours('internes');
    const etat = etatDuMessage({ present: info.present, enCours, dernierResultat: info.dernierResultat });
    if (etat === null) {
      element.replaceChildren();
      bouton = null;
      dernierEtat = null;
      return;
    }
    if (etat !== dernierEtat) {
      const avaitLeFocus = bouton !== null && document.activeElement === bouton;
      element.replaceChildren(creerEcranVide({ icone: 'tous-les-mondes', texte: TEXTES_DU_CONTENU[etat] }));
      bouton = null;
      if (etat !== 'chargement') {
        bouton = document.createElement('button');
        bouton.type = 'button';
        bouton.className = 'bouton-secondaire';
        bouton.textContent = TEXTES_DU_CONTENU.boutonReessayer;
        bouton.addEventListener('click', () => {
          bouton.disabled = true;
          surReessayer();
        });
        element.firstChild.append(bouton);
      }
      // Le focus suit l'état : un bouton remplacé le reprend, jamais perdu dans le vide.
      if (avaitLeFocus && bouton) bouton.focus();
      dernierEtat = etat;
    }
    if (bouton) bouton.disabled = enCours;
  }

  function detruire() {
    chargeur.evenements.removeEventListener('chargement-change', mettreAJour);
    chargeur.evenements.removeEventListener('contenu-change', mettreAJour);
    element.remove();
  }

  chargeur.evenements.addEventListener('chargement-change', mettreAJour);
  chargeur.evenements.addEventListener('contenu-change', mettreAJour);
  mettreAJour();
  return { element, mettreAJour, detruire };
}
