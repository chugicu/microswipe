// Fond de page (spec du lot 109 § 6.3) : la matière continue de part et d'autre de la colonne.

// `paillasse` sur la carte seule ; la paillasse claire partout ailleurs.
export function matiereDuFond({ onglet, ecranEnfantOuvert } = {}) {
  return onglet === 'carte' && !ecranEnfantOuvert ? 'carte' : 'claire';
}

let installe = false;

// `evenements` : ceux du routeur ; `ongletCourant` : sa fonction. Appelée une seule fois.
export function installerFondDePage({ evenements, ongletCourant }) {
  if (installe) return;
  installe = true;
  const fond = document.createElement('div');
  fond.className = 'fond-de-page';
  fond.setAttribute('aria-hidden', 'true');
  document.body.prepend(fond);
  let ecranEnfantOuvert = false;
  const mettreAJour = () => { fond.dataset.matiere = matiereDuFond({ onglet: ongletCourant(), ecranEnfantOuvert }); };
  evenements.addEventListener('onglet-change', mettreAJour);
  evenements.addEventListener('ecran-enfant-change', (e) => { ecranEnfantOuvert = Boolean(e.detail?.ouvert); mettreAJour(); });
  mettreAJour();
}
