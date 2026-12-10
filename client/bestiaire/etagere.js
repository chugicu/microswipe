// Étagère de fioles (lot-210.md § 6.12) : une section par famille, des rangées de fioles posées sur une planche, étiquettes décalées. Commune à la Collection et à la petite étagère.
import { creerScotch } from '../design/scotch.js';
import { formater } from '../jeu/ecran/regles-ecran.js';
import { creerFiole } from './fioles.js';
import { TEXTES_DU_BESTIAIRE } from './regles.js';

// Chaque case porte son tronçon de planche : bout à bout, ils font la planche de la rangée, juste sous les fioles.
function tronconDePlanche() {
  const planche = document.createElement('span');
  planche.className = 'etagere-planche';
  planche.setAttribute('aria-hidden', 'true');
  return planche;
}

function placerAuBord(element, rang, fiolesParRangee) {
  if (rang === 0) element.classList.add('bord-gauche');
  if (rang === fiolesParRangee - 1) element.classList.add('bord-droit');
}

// Case sans fiole qui complète la dernière rangée : la planche court sous toute la rangée.
function creerCaseDeComplement(rang, fiolesParRangee) {
  const caseVide = document.createElement('div');
  caseVide.className = 'fiole-case fiole-complement';
  caseVide.setAttribute('aria-hidden', 'true');
  const place = document.createElement('span');
  place.className = 'fiole-place';
  caseVide.append(place, tronconDePlanche());
  placerAuBord(caseVide, rang, fiolesParRangee);
  return caseVide;
}

function creerCase(entree, rang, fiolesParRangee, surOuvrir) {
  const fiole = creerFiole({ type: entree.fiole.type, couleur: entree.fiole.couleur, pleine: entree.debloquee, detail: false });
  fiole.setAttribute('preserveAspectRatio', 'xMidYMax meet');
  if (!entree.debloquee) {
    const vide = document.createElement('div');
    vide.className = 'fiole-case';
    vide.setAttribute('role', 'img');
    vide.setAttribute('aria-label', TEXTES_DU_BESTIAIRE.fioleVide);
    vide.append(fiole, tronconDePlanche());
    placerAuBord(vide, rang, fiolesParRangee);
    return vide;
  }
  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = 'fiole-case fiole-bouton';
  bouton.dataset.espece = entree.espece;
  bouton.setAttribute('aria-label', formater(TEXTES_DU_BESTIAIRE.fiolePleine, { nom: entree.nom }));
  // Une étiquette sur deux est basse ; aux deux bords de la rangée, elle s'aligne sur le bord pour ne pas déborder.
  if (rang % 2 === 1) bouton.classList.add('etiquette-basse');
  placerAuBord(bouton, rang, fiolesParRangee);
  const etiquette = document.createElement('span');
  etiquette.className = 'fiole-etiquette';
  etiquette.setAttribute('aria-hidden', 'true');
  etiquette.textContent = entree.nom;
  bouton.append(fiole, tronconDePlanche(), etiquette);
  bouton.addEventListener('click', () => surOuvrir(entree.espece, fiole));
  return bouton;
}

export function creerEtagere({ etageres, fiolesParRangee, surOuvrir }) {
  const n = Math.max(1, Math.round(fiolesParRangee));
  const racine = document.createElement('div');
  racine.className = 'etageres';
  racine.style.setProperty('--fioles-de-la-rangee', String(n));
  for (const etagere of etageres) {
    const section = document.createElement('section');
    section.className = 'etagere';
    section.dataset.famille = etagere.cle;
    if (etagere.titre) {
      const titre = document.createElement('h2');
      titre.className = 'etagere-titre';
      titre.append(creerScotch({ texte: etagere.titre, lu: true }));
      section.append(titre);
    }
    for (let debut = 0; debut < etagere.especes.length; debut += n) {
      const rangee = document.createElement('div');
      rangee.className = 'etagere-rangee';
      const especes = etagere.especes.slice(debut, debut + n);
      especes.forEach((entree, rang) => rangee.append(creerCase(entree, rang, n, surOuvrir)));
      for (let rang = especes.length; rang < n; rang += 1) rangee.append(creerCaseDeComplement(rang, n));
      section.append(rangee);
    }
    racine.append(section);
  }
  return racine;
}
