// Règles pures du module de stockage (lot-301.md § 6.6) ; le lot 214 y avait écrit texteDeCellule.

// Toute comparaison de cellule passe par ce texte : une cellule Sheets peut rendre un nombre, un booléen ou une date.
function texteDeCellule(valeur) {
  if (valeur === null || valeur === undefined || valeur === '') return '';
  if (valeur instanceof Date) return valeur.toISOString();
  return String(valeur).trim();
}

// Positions (base 0) des colonnes demandées ; les colonnes se repèrent par leur nom exact, jamais par leur rang.
function indexDesColonnes(enTete, colonnes) {
  const propres = enTete.map((nom) => texteDeCellule(nom));
  return colonnes.map((colonne) => {
    const positions = [];
    propres.forEach((nom, rang) => {
      if (nom === colonne) positions.push(rang);
    });
    if (positions.length === 0) throw creerErreur('colonne_introuvable');
    if (positions.length > 1) throw creerErreur('en_tete_en_double');
    return positions[0];
  });
}

function lignesEnObjets(enTete, matrice, premierNumero) {
  const propres = enTete.map((nom) => texteDeCellule(nom));
  return matrice.map((ligne, rang) => {
    const valeurs = {};
    propres.forEach((nom, position) => {
      valeurs[nom] = ligne[position];
    });
    return { numero: premierNumero + rang, valeurs };
  });
}

// Garde-fou en dur : le fichier de Carnet Réa ne s'écrit jamais, quel que soit l'appelant.
function verifierEcritureAutorisee(idFichier, idCarnetRea) {
  if (typeof idCarnetRea === 'string' && idCarnetRea !== '' && idCarnetRea === idFichier) {
    throw creerErreur('ecriture_interdite');
  }
}

function verifierLignesAAjouter(lignes, largeur) {
  const valide = Array.isArray(lignes)
    && lignes.every((ligne) => Array.isArray(ligne) && ligne.length === largeur);
  if (!valide) throw creerErreur('ligne_invalide');
}

if (typeof module !== 'undefined') {
  module.exports = {
    texteDeCellule,
    indexDesColonnes,
    lignesEnObjets,
    verifierEcritureAutorisee,
    verifierLignesAAjouter,
  };
}
