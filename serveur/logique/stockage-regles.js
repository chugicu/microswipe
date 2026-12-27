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

// Liste fermée des seules lectures permises dans le fichier de comptes de Carnet Réa (lot-302.md § 6.3).
// Elle ne s'élargit qu'avec l'accord de l'auteur.
const LECTURES_CARNET_REA = {
  onglets: ['Sessions', 'Utilisateurs', 'Config'],
  // Lot 312 : « role » et « sem » pour l'origine du compte.
  colonnesUtilisateurs: ['id', 'del', 'actif', 'anon', 'role', 'sem'],
  cleSessions: 'jeton (empreinte)',
  cleConfig: { colonne: 'id', valeur: 'securite' },
};

// demande : { fonction, onglet, colonnes, colonneCle, valeurCle } ; les champs sans objet sont absents.
function verifierLectureAutorisee(idFichier, idCarnetRea, demande) {
  if (typeof idCarnetRea !== 'string' || idCarnetRea === '' || idCarnetRea !== idFichier) return;
  const { fonction, onglet, colonnes, colonneCle, valeurCle } = demande;
  const L = LECTURES_CARNET_REA;
  let permise = false;
  if (!L.onglets.includes(onglet)) permise = false;
  else if (fonction === 'ongletExiste' || fonction === 'lireEnTete') permise = true;
  else if (fonction === 'trouverLigne' && onglet === 'Sessions') permise = colonneCle === L.cleSessions;
  else if (fonction === 'lireColonnes' && onglet === 'Utilisateurs') {
    permise = Array.isArray(colonnes) && colonnes.every((c) => L.colonnesUtilisateurs.includes(c));
  } else if (fonction === 'trouverLigne' && onglet === 'Config') {
    permise = colonneCle === L.cleConfig.colonne && valeurCle === L.cleConfig.valeur;
  }
  if (!permise) throw creerErreur('lecture_interdite');
}

function verifierLignesAAjouter(lignes, largeur) {
  const valide = Array.isArray(lignes)
    && lignes.every((ligne) => Array.isArray(ligne) && ligne.length === largeur);
  if (!valide) throw creerErreur('ligne_invalide');
}

// Numéros de lignes triés et regroupés en suites consécutives, pour une écriture par bloc (lot-506.md § 6.7). Un numéro en double est refusé.
function grouperEnBlocs(numeros) {
  const tries = [...numeros].sort((a, b) => a - b);
  const blocs = [];
  tries.forEach((numero, rang) => {
    if (rang > 0 && numero === tries[rang - 1]) throw creerErreur('ligne_invalide');
    if (rang > 0 && numero === tries[rang - 1] + 1) blocs[blocs.length - 1].push(numero);
    else blocs.push([numero]);
  });
  return blocs;
}

// Un fichier ne part à la corbeille que s'il n'est rangé que dans un dossier de sauvegardes et n'est pas en service (lot-317.md § 6.3).
function verifierMiseALaCorbeille({ idFichier, idsDesParents, idDossier, dossiersPermis, idsEnService }) {
  const permise = Boolean(idDossier) && dossiersPermis.includes(idDossier)
    && idsDesParents.length === 1 && idsDesParents[0] === idDossier
    && !idsEnService.includes(idFichier);
  if (!permise) throw creerErreur('suppression_interdite');
}

if (typeof module !== 'undefined') {
  module.exports = {
    texteDeCellule,
    indexDesColonnes,
    lignesEnObjets,
    verifierEcritureAutorisee,
    LECTURES_CARNET_REA,
    verifierLectureAutorisee,
    verifierLignesAAjouter,
    grouperEnBlocs,
    verifierMiseALaCorbeille,
  };
}
