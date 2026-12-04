// Ressort amorti, fonctions pures (spec du lot 106 § 6.2) : position en px, temps en ms, vitesse en px/ms ; raideur et amortissement en secondes, comme le design system.
const SOUS_PAS_MAX = 4; // ms : précision du calcul, pas une valeur de design

export const RESSORTS = Object.freeze(['vif', 'doux']);

export function pasDuRessort(etat, cible, parametres, dt) {
  const { raideur, amortissement, arretEcart, arretVitesse } = parametres;
  let position = etat.position;
  let vitesse = etat.vitesse * 1000; // px/s
  let reste = dt;
  while (reste > 0) {
    const h = Math.min(SOUS_PAS_MAX, reste) / 1000;
    reste -= SOUS_PAS_MAX;
    vitesse += (-raideur * (position - cible) - amortissement * vitesse) * h; // la vitesse d'abord…
    position += vitesse * h; // … la position ensuite (semi-implicite)
  }
  const v = vitesse / 1000;
  if (Math.abs(position - cible) < arretEcart && Math.abs(v) < arretVitesse) {
    return { position: cible, vitesse: 0, auRepos: true };
  }
  return { position, vitesse: v, auRepos: false };
}

const DUREE_MAX = 10000;

export function simulerRessort(depart, cible, parametres, pas) {
  let etat = typeof depart === 'number' ? { position: depart, vitesse: 0 } : { position: depart.position, vitesse: depart.vitesse ?? 0 };
  const positions = [];
  let duree = 0;
  for (;;) {
    etat = pasDuRessort(etat, cible, parametres, pas);
    duree += pas;
    positions.push(etat.position);
    if (etat.auRepos) return { positions, duree };
    if (duree > DUREE_MAX) {
      const e = new Error('ressort_sans_fin');
      e.code = 'ressort_sans_fin';
      throw e;
    }
  }
}
