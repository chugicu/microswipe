// Bannière du mode test (lot 213 § 6.4 ; design system § 12.1) : en haut de tous les écrans tant que le mode est actif ; les écrans se décalent de sa hauteur.
// Elle n'affiche que des identifiants, des nombres et des codes : jamais un énoncé, une réponse ni une valeur.
import { TEXTES_DES_OUTILS } from './outils/regles-outils.js';
import { TEXTES_DU_MODE_TEST } from './regles.js';

function noeud(nom, classe, parent) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (parent) parent.append(e);
  return e;
}

// surQuitter : appelé à l'appui sur « Quitter ». conteneur : où la poser (le corps de la page par défaut).
export function creerBanniere({ surQuitter, surOutils, conteneur = document.body, racine = document.documentElement } = {}) {
  const element = noeud('div', 'banniere-test');
  element.setAttribute('role', 'region');
  element.setAttribute('aria-label', TEXTES_DU_MODE_TEST.banniere);
  const ligne1 = noeud('div', 'banniere-test-ligne', element);
  noeud('span', 'banniere-test-titre', ligne1).textContent = TEXTES_DU_MODE_TEST.banniere;
  const actions = noeud('div', 'banniere-test-actions', ligne1);
  // data-hors-appui : sans cela, Entrée sur « Outils » ferait aussi passer à la question suivante (lot 315).
  const outils = noeud('button', 'banniere-test-outils', actions);
  outils.type = 'button';
  outils.textContent = TEXTES_DES_OUTILS.bouton;
  outils.hidden = true;
  outils.setAttribute('data-hors-appui', '');
  outils.addEventListener('click', () => {
    // Safari ne donne pas le focus à un bouton touché : sans cela, la fiche ne saurait pas où le rendre.
    outils.focus();
    if (typeof surOutils === 'function') surOutils();
  });
  const quitter = noeud('button', 'banniere-test-quitter', actions);
  quitter.type = 'button';
  quitter.textContent = TEXTES_DU_MODE_TEST.quitter;
  quitter.addEventListener('click', () => { if (typeof surQuitter === 'function') surQuitter(); });
  // Seconde ligne : vide hors d'une question ; un toucher la déplie en entier, un second la replie.
  const etat = noeud('button', 'banniere-test-etat', element);
  etat.type = 'button';
  etat.setAttribute('aria-expanded', 'false');
  etat.hidden = true;
  etat.addEventListener('click', () => {
    const deplie = etat.getAttribute('aria-expanded') !== 'true';
    etat.setAttribute('aria-expanded', String(deplie));
  });

  let visible = false;
  return {
    element,
    montrer() {
      if (visible) return;
      visible = true;
      conteneur.append(element);
      // Les écrans lisent ce jeton (lot 106) : barre du haut, pages, écran de jeu, annonce.
      racine.style.setProperty('--decalage-bandeau-test', getComputedStyle(element).getPropertyValue('--hauteur-banniere-test').trim() || '0px');
      racine.classList.add('mode-test-actif');
    },
    cacher() {
      if (!visible) return;
      visible = false;
      element.remove();
      racine.style.removeProperty('--decalage-bandeau-test');
      racine.classList.remove('mode-test-actif');
      this.definirEtat('');
      this.montrerOutils(false);
    },
    definirEtat(texte) {
      etat.textContent = typeof texte === 'string' ? texte : '';
      etat.setAttribute('aria-expanded', 'false');
      etat.hidden = etat.textContent === '';
    },
    montrerOutils(montrer) {
      outils.hidden = !montrer;
    },
    visible: () => visible,
  };
}
