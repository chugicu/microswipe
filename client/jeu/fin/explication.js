// Corps du bandeau « Faux » déplié et entrée de la revue (lot-207.md § 6.3) : l'explication, sa source et, au bandeau, la mention « Touche pour continuer ».
// Tout texte passe par `textContent` : rien du contenu n'est écrit en HTML.

import { TEXTES_DE_LA_FIN, texteDesSources } from './regles-fin.js';

function paragraphe(classe, contenu, parent) {
  const p = document.createElement('p');
  p.className = classe;
  p.textContent = contenu;
  parent.append(p);
  return p;
}

export function creerCorpsDExplication({ explication, sources = [], avecSuite = true }) {
  const corps = document.createElement('div');
  corps.className = 'explication-corps paillasse-claire';
  paragraphe('explication-texte', explication, corps);
  const mentions = texteDesSources(sources);
  if (mentions !== '') paragraphe('explication-source', mentions, corps);
  if (avecSuite) paragraphe('explication-suite', TEXTES_DE_LA_FIN.touchePourContinuer, corps);
  return corps;
}
