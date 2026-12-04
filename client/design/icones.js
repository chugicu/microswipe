// Icônes à trait de l'appli (spec du lot 106 § 6.13) : tracés de la toile, sans couleur (elles prennent celle du texte).
export const ICONES = Object.freeze({
  carte: '<circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="12" r="6.6" opacity=".45"/><path d="M7.6 14.6q2.2 2.2 4.4.4t1.6-3.6q-.2-2.2 2.6-3"/><circle cx="15.9" cy="8.2" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="9.6" r=".9" fill="currentColor" stroke="none"/>',
  modes: '<path d="M7 3.5v13.5a2 2 0 0 0 4 0V3.5M13 3.5v13.5a2 2 0 0 0 4 0V3.5"/><path d="M5.5 3.5h7M11.5 3.5h7"/><path d="M3 9h18"/><path d="M7.3 14h3.4M13.3 12h3.4" opacity=".55"/>',
  collection: '<rect x="3" y="6" width="16" height="6" rx="1" transform="rotate(-10 11 9)"/><rect x="5" y="13" width="16" height="6" rx="1"/><path d="M16 13v6"/><circle cx="10.5" cy="16" r="1.3" fill="currentColor" stroke="none"/>',
  profil: '<path d="M8.5 3L4.5 5.5V21h15V5.5L15.5 3"/><path d="M8.5 3L12 8.5 15.5 3"/><path d="M12 8.5V21"/><path d="M8.5 3L7 9.5l3.2-1.6M15.5 3L17 9.5l-3.2-1.6"/><path d="M14.5 14h3"/>',
  installer: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.4"/><path d="M12 7v6.5M9.3 10.8L12 13.5l2.7-2.7"/><path d="M10.5 18.5h3"/>',
  envoi: '<path d="M12 16V5M8 9l4-4 4 4"/><path d="M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14"/>',
  elo: '<path d="M4 18l5-6 4 3 7-9"/><path d="M15 6h5v5"/>',
  partager: '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.5v7A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H16"/>',
  ajouter: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  fleche: '<path d="M5 12h14M13 6l6 6-6 6"/>',
});

const NS = 'http://www.w3.org/2000/svg';

export function creerIcone(nom, taille, trait = 1.8) {
  if (!Object.hasOwn(ICONES, nom)) {
    const e = new Error('icone_inconnue');
    e.code = 'icone_inconnue';
    throw e;
  }
  const svg = document.createElementNS(NS, 'svg');
  for (const [cle, valeur] of Object.entries({
    viewBox: '0 0 24 24', width: taille, height: taille, fill: 'none', stroke: 'currentColor',
    'stroke-width': trait, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false',
  })) svg.setAttribute(cle, String(valeur));
  svg.innerHTML = ICONES[nom];
  return svg;
}
