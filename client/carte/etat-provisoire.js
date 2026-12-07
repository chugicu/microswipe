// État provisoire « tout ouvert » (lot 202 § 6.7, décision 2) : tous les mondes et tous les niveaux jouables ouverts, sans progression.
// À supprimer par le lot 208, qui donne la vraie progression ; ce n'est qu'un état d'attente et aucune règle du lot 208.
import { lireEntier, texte } from '../jeu/moteur/lecture.js';

// Classement par Ordre croissant ; un Ordre illisible passe après les autres ; à égalité, l'ordre du paquet (le tri est stable).
function trierParOrdre(lignes) {
  return lignes
    .map((ligne) => ({ ligne, ordre: lireEntier(ligne.Ordre) }))
    .sort((a, b) => {
      if (a.ordre === null && b.ordre === null) return 0;
      if (a.ordre === null) return 1;
      if (b.ordre === null) return -1;
      return a.ordre - b.ordre;
    })
    .map(({ ligne }) => ligne);
}

// `preparer(idNiveau)` : le résultat de preparerNiveau (lot 201), au moins { jouable }.
export function etatProvisoire(index, preparer) {
  const lignesDeMondes = trierParOrdre(index?.mondes ?? []);
  const lignesDeNiveaux = index?.niveaux ?? [];
  let niveauCourant = null;
  const mondes = lignesDeMondes.map((ligneDuMonde) => {
    const id = texte(ligneDuMonde.ID);
    const duMonde = lignesDeNiveaux.filter((l) => texte(l.Monde) === id);
    const niveaux = trierParOrdre(duMonde.filter((l) => ['normal', 'révélation'].includes(texte(l.Type)))).map((l) => {
      const jouable = preparer(texte(l.ID)).jouable === true;
      return { niveau: texte(l.ID), type: texte(l.Type), etat: jouable ? 'ouvert' : 'verrouille', jouable, etoiles: 0, meilleurScore: null };
    });
    const ligneDuBoss = trierParOrdre(duMonde.filter((l) => texte(l.Type) === 'boss'))[0] ?? null;
    let boss = null;
    if (ligneDuBoss) {
      const jouable = preparer(texte(ligneDuBoss.ID)).jouable === true;
      boss = { niveau: texte(ligneDuBoss.ID), etat: jouable ? 'ouvert' : 'verrouille', jouable, raisons: [], meilleurScore: null };
    }
    return { monde: id, ouvert: true, etoiles: 0, etoilesRequises: null, niveaux, boss, bossReussi: false, maitrise: false, anomalies: [] };
  });
  // Le premier niveau (ou boss) ouvert et jouable, monde après monde, niveaux avant boss.
  for (const monde of mondes) {
    const noeuds = [...monde.niveaux, ...(monde.boss ? [monde.boss] : [])];
    const trouve = noeuds.find((n) => n.etat === 'ouvert' && n.jouable);
    if (trouve) {
      niveauCourant = trouve.niveau;
      break;
    }
  }
  return { mondes, totalEtoiles: 0, niveauCourant };
}
