// Icônes à trait de l'appli (spec du lot 106 § 6.13) : tracés de la toile, sans couleur (elles prennent celle du texte).
export const ICONES = Object.freeze({
  carte: '<circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="12" r="6.6" opacity=".45"/><path d="M7.6 14.6q2.2 2.2 4.4.4t1.6-3.6q-.2-2.2 2.6-3"/><circle cx="15.9" cy="8.2" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="9.6" r=".9" fill="currentColor" stroke="none"/>',
  modes: '<g transform="rotate(-14 7 12)"><path d="M4.5 3v12.5a2.5 2.5 0 0 0 5 0V3M3.5 3h7"/><path d="M4.5 11h5" opacity=".55"/><circle cx="6.3" cy="14" r=".9" fill="currentColor" stroke="none"/><circle cx="7.8" cy="16.3" r=".7" fill="currentColor" stroke="none"/></g><g transform="rotate(14 17 12)"><path d="M14.5 3v12.5a2.5 2.5 0 0 0 5 0V3M13.5 3h7"/><path d="M14.5 9h5" opacity=".55"/><circle cx="16.2" cy="12.4" r=".8" fill="currentColor" stroke="none"/><circle cx="17.7" cy="15" r=".9" fill="currentColor" stroke="none"/></g><path d="M4 21h16"/>',
  collection: '<path d="M7 3h10M8 3v3.5L5.5 9.5v9a2.5 2.5 0 0 0 2.5 2.5h8a2.5 2.5 0 0 0 2.5-2.5v-9L16 6.5V3"/><path d="M5.5 12h13" opacity=".55"/><circle cx="9.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="14" cy="17" r="1" fill="currentColor" stroke="none"/><circle cx="12.5" cy="14.5" r=".8" fill="currentColor" stroke="none"/>',
  profil: '<path d="M8.5 3L4.5 5.5V21h15V5.5L15.5 3"/><path d="M8.5 3L12 8.5 15.5 3"/><path d="M12 8.5V21"/><path d="M8.5 3L7 9.5l3.2-1.6M15.5 3L17 9.5l-3.2-1.6"/><path d="M14.5 14h3"/>',
  installer: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.4"/><path d="M12 7v6.5M9.3 10.8L12 13.5l2.7-2.7"/><path d="M10.5 18.5h3"/>',
  envoi: '<path d="M12 16V5M8 9l4-4 4 4"/><path d="M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14"/>',
  elo: '<path d="M4 18l5-6 4 3 7-9"/><path d="M15 6h5v5"/>',
  partager: '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.5v7A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H16"/>',
  ajouter: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  vibration: '<rect x="8" y="4" width="8" height="16" rx="1.6"/><path d="M5 9v6M2.5 10.5v3M19 9v6M21.5 10.5v3"/>',
  son: '<path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a7.8 7.8 0 0 1 0 11"/>',
  'son-coupe': '<path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  fleche: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'telephone-tourne': '<rect x="8" y="3" width="8" height="15" rx="1.8"/><path d="M10.8 15.5h2.4"/><path d="M4.5 15a8.5 8.5 0 0 1 1-8"/><path d="M3.6 8.6l1.9-1.6 1.6 1.9"/><path d="M19.5 9a8.5 8.5 0 0 1-1 8"/><path d="M20.4 15.4l-1.9 1.6-1.6-1.9"/>',
  'tous-les-mondes': '<ellipse cx="12" cy="6.5" rx="7.5" ry="2.7"/><path d="M4.5 11.6c0 1.5 3.4 2.7 7.5 2.7s7.5-1.2 7.5-2.7M4.5 16.7c0 1.5 3.4 2.7 7.5 2.7s7.5-1.2 7.5-2.7"/>',
  bouclier: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
  loupe: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  fermer: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  cadenas: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7"/><path d="M12 14.5v2.2"/>',
  compte: '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 19.5c0-3.6 3.1-5.6 7-5.6s7 2 7 5.6"/>',
  style: '<path d="M4.5 19.5l1-4L16 5l3 3L8.5 18.5z"/><path d="M13.5 7.5l3 3"/><path d="M13 20h7"/>',
  podium: '<path d="M3 20h18M4 20v-6h5v6M9 20V9h6v11M15 20v-8h5v8"/>',
  notice: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
  coche: '<path d="M5.5 12.5l4.2 4.2L18.5 7.8"/>',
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
