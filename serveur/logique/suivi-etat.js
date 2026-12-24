// Lecture et écriture pures de l'état de l'onglet Suivi : un texte JSON réparti sur des cellules d'état (lot-308.md § 6.5).

const TAILLE_MAX_CELLULE_SUIVI = 45000;

function etatDeDepartSuivi() {
  return { v: 1, installations: {} };
}

// Ne remet jamais l'état à zéro en silence : un état remis à zéro ferait accepter des doublons.
function lireEtatSuivi(cellules) {
  const texte = (Array.isArray(cellules) ? cellules : [])
    .map((cellule) => (cellule === null || cellule === undefined ? '' : String(cellule)))
    .join('');
  if (texte.trim() === '') return etatDeDepartSuivi();
  let etat;
  try {
    etat = JSON.parse(texte);
  } catch (erreur) {
    throw creerErreur('suivi_illisible');
  }
  const estObjet = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);
  if (!estObjet(etat) || !estObjet(etat.installations)) throw creerErreur('suivi_illisible');
  return etat;
}

// Une clé inconnue est conservée telle quelle : d'autres lots rangent leur part dans le même état.
function ecrireEtatSuivi(etat) {
  const texte = JSON.stringify(etat);
  const morceaux = [];
  for (let debut = 0; debut < texte.length; debut += TAILLE_MAX_CELLULE_SUIVI) {
    morceaux.push(texte.slice(debut, debut + TAILLE_MAX_CELLULE_SUIVI));
  }
  return morceaux;
}

if (typeof module !== 'undefined') {
  module.exports = { TAILLE_MAX_CELLULE_SUIVI, etatDeDepartSuivi, lireEtatSuivi, ecrireEtatSuivi };
}
