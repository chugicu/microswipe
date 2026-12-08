// Construction d'un choix pour les trois aspects partagés par le QCU et le QCM : « ardoises » (bande d'encre, rond à gauche), « cartes » (carte d'encre et forme), « petri » (boîte de Petri). Aucun accès au hasard ni au réseau.

import { balisageDeLaBoite, balisageDeLaCarte } from './dessins-cartes.js';

function noeud(nom, classe, parent) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (parent) parent.append(e);
  return e;
}

// Classe du groupe de choix : la grille des cartes et des boîtes se règle sur `data-nombre`.
export const classeDuGroupe = (aspect) => (aspect === 'cartes' ? 'qcu-choix qcu-cartes' : aspect === 'petri' ? 'qcu-choix qcu-petri' : 'qcu-choix');

export function creerChoix({ groupe, aspect, texte, rang }) {
  const classe = aspect === 'cartes' ? 'choix-qcu choix-carte' : aspect === 'petri' ? 'choix-qcu choix-petri' : 'choix-qcu choix-ardoise';
  const bouton = noeud('button', classe, groupe);
  bouton.type = 'button';
  const place = noeud('span', 'choix-qcu-icone', bouton);
  place.setAttribute('aria-hidden', 'true');
  if (aspect === 'cartes') noeud('span', 'choix-carte-dessin', bouton).innerHTML = balisageDeLaCarte(rang);
  if (aspect === 'petri') noeud('span', 'choix-petri-dessin', bouton).innerHTML = balisageDeLaBoite(rang);
  noeud('span', 'choix-qcu-texte', bouton).textContent = texte;
  const marque = noeud('span', 'choix-qcu-marque', bouton);
  return { bouton, place, marque };
}
