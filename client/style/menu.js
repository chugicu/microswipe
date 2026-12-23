// Menu du style des dessins (lot-216.md § 6.8) : une fiche à deux cartes illustrées ; elle reste ouverte après un choix.
import { ouvrirFiche } from '../design/fiche.js';
import { creerIcone } from '../design/icones.js';
import { lireLongueur } from '../design/mouvement.js';
import { creerObjet } from '../design/objets.js';
import { creerScotch } from '../design/scotch.js';
import { styleDesDessins } from '../design/style-des-dessins.js';
import { choixDuMenu, OBJETS_DE_L_APERCU, TEXTES_DU_STYLE } from './regles.js';

const ANGLE_DU_TITRE = -2;

function element(nom, classe, parent) {
  const e = document.createElement(nom);
  e.className = classe;
  parent?.append(e);
  return e;
}

// L'aperçu montre le style de la carte, pas celui en cours. La taille passe par la largeur du dessin : une mise à l'échelle par transform garderait sa grande place.
function dessinerLApercu(style, parent) {
  const apercu = element('span', 'style-apercu', parent);
  apercu.setAttribute('aria-hidden', 'true');
  for (const nom of OBJETS_DE_L_APERCU) {
    const objet = creerObjet(nom, style);
    objet.style.setProperty('--objet-largeur', `${objet.getAttribute('width')}px`);
    objet.style.setProperty('--objet-hauteur', `${objet.getAttribute('height')}px`);
    apercu.append(objet);
  }
}

export function ouvrirMenuDuStyle({ choisir, surFermeture }) {
  const contenu = element('div', 'style-menu');

  const titre = element('h2', 'style-titre', contenu);
  titre.append(creerScotch({ texte: TEXTES_DU_STYLE.titre, angle: ANGLE_DU_TITRE, lu: true }));

  const cartes = element('div', 'style-cartes', contenu);
  const boutons = new Map();
  const marquerLeChoix = () => {
    for (const { valeur, choisi } of choixDuMenu(styleDesDessins())) boutons.get(valeur).setAttribute('aria-pressed', String(choisi));
  };
  for (const { valeur, libelle } of choixDuMenu(styleDesDessins())) {
    const carte = element('button', 'style-carte', cartes);
    carte.type = 'button';
    carte.dataset.style = valeur;
    dessinerLApercu(valeur, carte);
    const pied = element('span', 'style-pied', carte);
    element('span', 'style-pastille', pied).append(creerIcone('coche', lireLongueur('--style-coche-taille')));
    element('span', 'style-libelle', pied).textContent = libelle;
    carte.addEventListener('click', () => {
      choisir(valeur);
      marquerLeChoix();
    });
    boutons.set(valeur, carte);
  }
  marquerLeChoix();

  element('p', 'style-explication', contenu).textContent = TEXTES_DU_STYLE.explication;

  const fermer = element('button', 'bouton-principal style-fermer', contenu);
  fermer.type = 'button';
  fermer.textContent = TEXTES_DU_STYLE.fermer;

  const fiche = ouvrirFiche({ libelle: TEXTES_DU_STYLE.titre, contenu, surFermeture });
  fiche.element.classList.add('style-fiche');
  fermer.addEventListener('click', () => fiche.fermer());
  return fiche;
}
