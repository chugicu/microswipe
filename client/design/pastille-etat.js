// Pastille d'état d'un monde (lot 202 § 6.11, design system § 9.6) : décorative, le libellé du bouton qui la porte dit l'état.
export const ETATS_DE_PASTILLE = Object.freeze(['maitrise', 'en-cours', 'ouvert', 'ferme']);

export function creerPastilleDEtat({ etat, texte }) {
  const pastille = document.createElement('span');
  pastille.className = `pastille-etat pastille-etat-${ETATS_DE_PASTILLE.includes(etat) ? etat : 'ouvert'}`;
  pastille.textContent = texte;
  pastille.setAttribute('aria-hidden', 'true');
  return pastille;
}
