// Balisage de l'étiquette et de la case de chaque aspect du Tri (lot-206.md § 6.6) : lames, Petri, tubes. La vue n'en connaît pas le dessin.
// Tout dessin est décoratif (aria-hidden) ; le dessin lui-même est dans tri.css, à partir des jetons.

import { creerScotch } from '../../design/scotch.js';
import { poserMilieu } from '../../design/milieux.js';

const ANGLE_MIN = -4;
const ANGLE_MAX = 3;

function noeud(nom, classe, parent) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (parent) parent.append(e);
  return e;
}

const decor = (classe, parent) => {
  const e = noeud('span', classe, parent);
  e.setAttribute('aria-hidden', 'true');
  return e;
};

// Angle tiré entre -4° et +3° par `aleatoire`, à la construction.
const angleAleatoire = (aleatoire) => ANGLE_MIN + aleatoire() * (ANGLE_MAX - ANGLE_MIN);

// Un vrai <button> ; la vue pose les libellés accessibles et l'état.
export function creerEtiquette({ aspect, texte, aleatoire }) {
  const bouton = noeud('button', `tri-etiquette tri-etiquette-${aspect}`);
  bouton.type = 'button';
  if (aspect === 'petri') {
    bouton.append(creerScotch({ texte, angle: angleAleatoire(aleatoire) }));
  } else if (aspect === 'tubes') {
    decor('tri-bouchon', bouton);
    const corps = decor('tri-tube-corps', bouton);
    decor('tri-tube-fond', corps);
    const papier = noeud('span', 'tri-tube-etiquette', corps);
    decor('tri-tube-bande', papier);
    noeud('span', 'tri-etiquette-texte', papier).textContent = texte;
    decor('tri-tube-reflet', corps);
  } else {
    // Le nom est écrit au feutre sur le bout dépoli de la lame ; le reste est le verre, avec une trace de prélèvement.
    const depoli = noeud('span', 'tri-lame-depoli', bouton);
    noeud('span', 'tri-etiquette-texte', depoli).textContent = texte;
    decor('tri-lame-trace', bouton);
  }
  return bouton;
}

// Une case : un bouton qui la couvre (cible du toucher), son libellé, la place des étiquettes posées et le calque allumé.
export function creerCase({ aspect, texte, aleatoire }) {
  const element = noeud('div', `tri-case tri-case-${aspect}`);
  const bouton = noeud('button', 'tri-case-bouton', element);
  bouton.type = 'button';
  if (aspect === 'petri') {
    const plateau = decor('tri-petri-plastique-fond', element);
    const gelose = noeud('span', 'gelose tri-petri-gelose', plateau);
    gelose.setAttribute('aria-hidden', 'true');
    poserMilieu(gelose, 'neutre');
    decor('tri-petri-reflet', element);
    noeud('span', 'tri-case-libelle', element).append(creerScotch({ texte, revision: true, angle: angleAleatoire(aleatoire) }));
  } else if (aspect === 'tubes') {
    noeud('span', 'tri-case-libelle', element).append(creerScotch({ texte, revision: true, angle: angleAleatoire(aleatoire) }));
    const portoir = decor('tri-portoir', element);
    decor('tri-portoir-barre', portoir);
    decor('tri-portoir-pied tri-portoir-pied-gauche', portoir);
    decor('tri-portoir-pied tri-portoir-pied-droit', portoir);
    decor('tri-portoir-socle', portoir);
    decor('tri-portoir-avant', element);
  } else {
    noeud('span', 'tri-case-libelle', element).textContent = texte;
    decor('tri-case-fentes', element);
  }
  const place = noeud('div', 'tri-case-place', element);
  const allumee = decor('tri-case-allumee', element);
  return { element, bouton, place, allumee };
}
