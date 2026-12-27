// Module de stockage unique : seul fichier du serveur à appeler SpreadsheetApp, DriveApp, PropertiesService et CacheService (lot-301.md § 6.6).
// Une opération qui manque s'ajoute ici, jamais à côté.

// Classeurs déjà ouverts, pour la durée de l'exécution.
const CLASSEURS_OUVERTS = {};

function classeurOuvert(idFichier) {
  if (!CLASSEURS_OUVERTS[idFichier]) CLASSEURS_OUVERTS[idFichier] = SpreadsheetApp.openById(idFichier);
  return CLASSEURS_OUVERTS[idFichier];
}

function feuilleOuverte(idFichier, onglet) {
  const feuille = classeurOuvert(idFichier).getSheetByName(onglet);
  if (!feuille) throw creerErreur('onglet_introuvable');
  return feuille;
}

function controlerEcriture(idFichier) {
  verifierEcritureAutorisee(idFichier, lirePropriete('ID_CARNET_REA'));
}

function controlerLecture(idFichier, demande) {
  verifierLectureAutorisee(idFichier, lirePropriete('ID_CARNET_REA'), demande);
}

// ---- Lecture ----

function ongletExiste(idFichier, onglet) {
  controlerLecture(idFichier, { fonction: 'ongletExiste', onglet });
  return classeurOuvert(idFichier).getSheetByName(onglet) !== null;
}

function lireEnTete(idFichier, onglet) {
  controlerLecture(idFichier, { fonction: 'lireEnTete', onglet });
  const feuille = feuilleOuverte(idFichier, onglet);
  const largeur = feuille.getLastColumn();
  if (largeur < 1) return [];
  return feuille.getRange(1, 1, 1, largeur).getValues()[0].map(texteDeCellule);
}

function lireOnglet(idFichier, onglet) {
  controlerLecture(idFichier, { fonction: 'lireOnglet', onglet });
  const feuille = feuilleOuverte(idFichier, onglet);
  const enTete = lireEnTete(idFichier, onglet);
  indexDesColonnes(enTete, enTete);
  const derniere = feuille.getLastRow();
  if (derniere < 2 || enTete.length === 0) return { enTete, lignes: [] };
  const matrice = feuille.getRange(2, 1, derniere - 1, enTete.length).getValues();
  return { enTete, lignes: lignesEnObjets(enTete, matrice, 2) };
}

// Noms des onglets, dans l'ordre du classeur (lot-305.md § 6.9). Refusée sur le fichier de comptes de Carnet Réa.
function listerOnglets(idFichier) {
  controlerLecture(idFichier, { fonction: 'listerOnglets' });
  return classeurOuvert(idFichier).getSheets().map((feuille) => feuille.getName());
}

// Toutes les cellules, de A1 à la dernière ligne et à la dernière colonne remplies, telles que Sheets les rend (lot-305.md § 6.9).
// Refusée sur le fichier de comptes de Carnet Réa.
function lireValeursBrutes(idFichier, onglet) {
  controlerLecture(idFichier, { fonction: 'lireValeursBrutes', onglet });
  return feuilleOuverte(idFichier, onglet).getDataRange().getValues();
}

// Une lecture par colonne demandée : les autres colonnes de la feuille ne sont jamais lues.
function lireColonnes(idFichier, onglet, colonnes) {
  controlerLecture(idFichier, { fonction: 'lireColonnes', onglet, colonnes });
  const feuille = feuilleOuverte(idFichier, onglet);
  const positions = indexDesColonnes(lireEnTete(idFichier, onglet), colonnes);
  const derniere = feuille.getLastRow();
  if (derniere < 2) return [];
  const lectures = positions.map((position) => feuille.getRange(2, position + 1, derniere - 1, 1).getValues());
  const matrice = [];
  for (let i = 0; i < derniere - 1; i++) matrice.push(lectures.map((colonne) => colonne[i][0]));
  return lignesEnObjets(colonnes, matrice, 2);
}

function trouverLigne(idFichier, onglet, colonneCle, valeurCle) {
  controlerLecture(idFichier, { fonction: 'trouverLigne', onglet, colonneCle, valeurCle });
  const feuille = feuilleOuverte(idFichier, onglet);
  const enTete = lireEnTete(idFichier, onglet);
  const position = indexDesColonnes(enTete, [colonneCle])[0];
  const derniere = feuille.getLastRow();
  if (derniere < 2) return null;
  const cles = feuille.getRange(2, position + 1, derniere - 1, 1).getValues();
  const cherchee = String(valeurCle);
  for (let i = 0; i < cles.length; i++) {
    if (String(cles[i][0]) === cherchee) {
      const numero = i + 2;
      const ligne = feuille.getRange(numero, 1, 1, enTete.length).getValues();
      return lignesEnObjets(enTete, ligne, numero)[0];
    }
  }
  return null;
}

// Toutes les lignes dont la colonne vaut exactement `valeur` : { numeroDeLigne, cellules } en textes (lot-310.md § 6.7).
// Cherche dans la seule colonne, puis lit d'un coup de la première à la dernière ligne trouvée : deux lectures, quel que soit leur nombre.
function lireLignesOuColonneVaut(idFichier, onglet, colonne, valeur) {
  controlerLecture(idFichier, { fonction: 'lireLignesOuColonneVaut', onglet });
  if (!ongletExiste(idFichier, onglet)) return [];
  const feuille = feuilleOuverte(idFichier, onglet);
  const enTete = lireEnTete(idFichier, onglet);
  const position = indexDesColonnes(enTete, [colonne])[0];
  const derniere = feuille.getLastRow();
  if (derniere < 2) return [];
  const cles = feuille.getRange(2, position + 1, derniere - 1, 1).getValues().map((ligne) => texteDeCellule(ligne[0]));
  const premiere = cles.indexOf(valeur);
  if (premiere === -1) return [];
  const nombre = cles.lastIndexOf(valeur) - premiere + 1;
  const matrice = feuille.getRange(premiere + 2, 1, nombre, enTete.length).getValues()
    .map((ligne) => ligne.map(texteDeCellule));
  return lignesEnObjets(enTete, matrice, premiere + 2)
    .filter((ligne) => ligne.valeurs[colonne] === valeur)
    .map((ligne) => ({ numeroDeLigne: ligne.numero, cellules: ligne.valeurs }));
}

// Les lignes `premiereLigne` à `premiereLigne + nombre - 1`, bornées à la dernière ligne remplie, en objets nom de colonne → valeur (lot-314.md § 6.2).
// Une seule lecture de plage, de la première à la dernière colonne demandée.
function lireIntervalle(idFichier, onglet, colonnes, premiereLigne, nombre) {
  controlerLecture(idFichier, { fonction: 'lireIntervalle', onglet, colonnes });
  const feuille = feuilleOuverte(idFichier, onglet);
  const positions = indexDesColonnes(lireEnTete(idFichier, onglet), colonnes);
  if (!Number.isInteger(premiereLigne) || premiereLigne < 2 || !Number.isInteger(nombre) || nombre < 1) throw creerErreur('ligne_invalide');
  const derniere = Math.min(feuille.getLastRow(), premiereLigne + nombre - 1);
  if (derniere < premiereLigne) return [];
  const gauche = Math.min(...positions);
  const largeur = Math.max(...positions) - gauche + 1;
  return feuille.getRange(premiereLigne, gauche + 1, derniere - premiereLigne + 1, largeur).getValues().map((ligne) => {
    const valeurs = {};
    colonnes.forEach((nom, i) => {
      valeurs[nom] = ligne[positions[i] - gauche];
    });
    return valeurs;
  });
}

// ---- Écriture ----

function ecrireLigne(idFichier, onglet, numero, valeurs) {
  controlerEcriture(idFichier);
  if (!Number.isInteger(numero) || numero < 2) throw creerErreur('ligne_invalide');
  const feuille = feuilleOuverte(idFichier, onglet);
  const enTete = lireEnTete(idFichier, onglet);
  const noms = Object.keys(valeurs);
  const positions = indexDesColonnes(enTete, noms);
  noms.forEach((nom, i) => {
    feuille.getRange(numero, positions[i] + 1).setValue(valeurs[nom]);
  });
}

// Remplace une ligne entière en une seule écriture ; `cellules` dans l'ordre de l'en-tête (lot-310.md § 6.7).
function ecrireLigneEntiere(idFichier, onglet, numero, cellules) {
  controlerEcriture(idFichier);
  if (!Number.isInteger(numero) || numero < 2) throw creerErreur('ligne_invalide');
  verifierLignesAAjouter([cellules], lireEnTete(idFichier, onglet).length);
  feuilleOuverte(idFichier, onglet).getRange(numero, 1, 1, cellules.length).setValues([cellules]);
}

// `lignes` : [{ numero, valeurs }], `valeurs` dans l'ordre de l'en-tête. Tout est contrôlé avant la première écriture (lot-506.md § 6.7).
function ecrireLignesEntieres(idFichier, onglet, lignes) {
  controlerEcriture(idFichier);
  if (lignes.some((l) => !Number.isInteger(l.numero) || l.numero < 2)) throw creerErreur('ligne_invalide');
  const largeur = lireEnTete(idFichier, onglet).length;
  verifierLignesAAjouter(lignes.map((l) => l.valeurs), largeur);
  const parNumero = new Map(lignes.map((l) => [l.numero, l.valeurs]));
  const blocs = grouperEnBlocs(lignes.map((l) => l.numero));
  const feuille = feuilleOuverte(idFichier, onglet);
  blocs.forEach((bloc) => feuille.getRange(bloc[0], 1, bloc.length, largeur).setValues(bloc.map((numero) => parNumero.get(numero))));
}

function ajouterLignes(idFichier, onglet, lignes) {
  controlerEcriture(idFichier);
  const feuille = feuilleOuverte(idFichier, onglet);
  const largeur = lireEnTete(idFichier, onglet).length;
  verifierLignesAAjouter(lignes, largeur);
  const premiere = feuille.getLastRow() + 1;
  if (lignes.length === 0) return premiere;
  const manquantes = premiere + lignes.length - 1 - feuille.getMaxRows();
  if (manquantes > 0) feuille.insertRowsAfter(feuille.getMaxRows(), manquantes);
  feuille.getRange(premiere, 1, lignes.length, largeur).setValues(lignes);
  return premiere;
}

function creerOnglet(idFichier, onglet, enTete) {
  controlerEcriture(idFichier);
  const classeur = classeurOuvert(idFichier);
  if (classeur.getSheetByName(onglet) !== null) throw creerErreur('onglet_existant');
  const feuille = classeur.insertSheet(onglet);
  feuille.getRange(1, 1, feuille.getMaxRows(), feuille.getMaxColumns()).setNumberFormat('@');
  feuille.getRange(1, 1, 1, enTete.length).setValues([enTete]);
}

// Sans `idDossier`, le dossier des données ; la fonction d'essai des sauvegardes donne le sien (lot-317.md § 6.7).
function creerClasseur(nom, premierOnglet, enTete, idDossier) {
  const classeur = SpreadsheetApp.create(nom);
  const fichier = DriveApp.getFileById(classeur.getId());
  fichier.moveTo(DriveApp.getFolderById(idDossier || lirePropriete('ID_DOSSIER_DONNEES')));
  const feuille = classeur.getSheets()[0];
  feuille.setName(premierOnglet);
  feuille.getRange(1, 1, 1, enTete.length).setValues([enTete]);
  CLASSEURS_OUVERTS[classeur.getId()] = classeur;
  return classeur.getId();
}

function mettreAuFormatTexte(idFichier, onglet, colonnes) {
  controlerEcriture(idFichier);
  const feuille = feuilleOuverte(idFichier, onglet);
  if (colonnes === 'toutes') {
    feuille.getRange(1, 1, feuille.getMaxRows(), feuille.getMaxColumns()).setNumberFormat('@');
    return;
  }
  const positions = indexDesColonnes(lireEnTete(idFichier, onglet), colonnes);
  positions.forEach((position) => {
    feuille.getRange(1, position + 1, feuille.getMaxRows(), 1).setNumberFormat('@');
  });
}

// Supprime les colonnes au-delà de `derniere` (rang à partir de 1) ; sans effet s'il n'y en a pas (lot-308.md § 6.8).
function supprimerColonnesApres(idFichier, onglet, derniere) {
  controlerEcriture(idFichier);
  const feuille = feuilleOuverte(idFichier, onglet);
  const reste = feuille.getMaxColumns() - derniere;
  if (reste > 0) feuille.deleteColumns(derniere + 1, reste);
}

// Ajoute des en-têtes à la suite de ceux de l'onglet, au format texte (lot-308.md § 6.5).
function ajouterEnTetes(idFichier, onglet, noms) {
  controlerEcriture(idFichier);
  const feuille = feuilleOuverte(idFichier, onglet);
  const debut = lireEnTete(idFichier, onglet).length + 1;
  const manquantes = debut + noms.length - 1 - feuille.getMaxColumns();
  if (manquantes > 0) feuille.insertColumnsAfter(feuille.getMaxColumns(), manquantes);
  feuille.getRange(1, debut, feuille.getMaxRows(), noms.length).setNumberFormat('@');
  feuille.getRange(1, debut, 1, noms.length).setValues([noms]);
}

function creerDossier(nom) {
  return DriveApp.createFolder(nom).getId();
}

// Fichiers texte du dossier des données (paquets de contenu, lot-306.md § 6.8) : jamais partagés, privés au compte du serveur.
function creerFichierTexte(nom, texte, idDossier) {
  const dossier = DriveApp.getFolderById(idDossier || lirePropriete('ID_DOSSIER_DONNEES'));
  return dossier.createFile(nom, texte, MimeType.PLAIN_TEXT).getId();
}

function ecrireFichierTexte(idFichier, texte) {
  controlerEcriture(idFichier);
  DriveApp.getFileById(idFichier).setContent(texte);
}

// Refusée sur le fichier de comptes : la demande n'a ni onglet, donc aucune lecture de la liste fermée ne la couvre.
function lireFichierTexte(idFichier) {
  controlerLecture(idFichier, { fonction: 'lireFichierTexte' });
  return DriveApp.getFileById(idFichier).getBlob().getDataAsString('UTF-8');
}

function forcerEcriture() {
  SpreadsheetApp.flush();
}

// ---- Sauvegardes (lot-317.md § 6.3) ----

// Sans `idDossier`, le dossier des données. Aussi attendue par les lots 505 et 506.
function copierFichier(idFichier, nom, idDossier) {
  controlerLecture(idFichier, { fonction: 'copierFichier' });
  const dossier = DriveApp.getFolderById(idDossier || lirePropriete('ID_DOSSIER_DONNEES'));
  return DriveApp.getFileById(idFichier).makeCopy(nom, dossier).getId();
}

function dateDeModification(idFichier) {
  controlerLecture(idFichier, { fonction: 'dateDeModification' });
  return DriveApp.getFileById(idFichier).getLastUpdated().toISOString();
}

// [nom, dernière ligne, dernière colonne] de chaque onglet : de quoi comparer une copie sans lire une cellule.
function mesurerClasseur(idFichier) {
  controlerLecture(idFichier, { fonction: 'mesurerClasseur' });
  return classeurOuvert(idFichier).getSheets().map((feuille) => [feuille.getName(), feuille.getLastRow(), feuille.getLastColumn()]);
}

// Les fichiers à la corbeille sont laissés de côté.
function listerFichiersDuDossier(idDossier) {
  controlerLecture(idDossier, { fonction: 'listerFichiersDuDossier' });
  let dossier = null;
  try {
    dossier = DriveApp.getFolderById(idDossier);
    if (dossier.isTrashed()) dossier = null;
  } catch (erreur) {
    dossier = null;
  }
  if (dossier === null) throw creerErreur('dossier_introuvable');
  const fichiers = [];
  const iterateur = dossier.getFiles();
  while (iterateur.hasNext()) {
    const fichier = iterateur.next();
    if (!fichier.isTrashed()) fichiers.push({ id: fichier.getId(), nom: fichier.getName() });
  }
  return fichiers;
}

// Seule suppression du serveur, jamais définitive : un fichier d'un dossier de sauvegardes, qui n'est pas en service.
function mettreALaCorbeille(idFichier, idDossier) {
  controlerEcriture(idFichier);
  const fichier = DriveApp.getFileById(idFichier);
  const idsDesParents = [];
  const parents = fichier.getParents();
  while (parents.hasNext()) idsDesParents.push(parents.next().getId());
  verifierMiseALaCorbeille({
    idFichier,
    idsDesParents,
    idDossier,
    dossiersPermis: [lirePropriete('ID_DOSSIER_SAUVEGARDES'), lirePropriete('ID_DOSSIER_ESSAI_SAUVEGARDES')],
    idsEnService: Object.values(lireToutesLesProprietes()),
  });
  fichier.setTrashed(true);
}

function renommerFichier(idFichier, nom) {
  controlerEcriture(idFichier);
  DriveApp.getFileById(idFichier).setName(nom);
}

// ---- Propriétés et cache ----

// Relit le service à chaque appel : une autre exécution a pu écrire la propriété.
function lirePropriete(nom) {
  return PropertiesService.getScriptProperties().getProperty(nom);
}

// Les noms seuls, jamais les valeurs (lot-314.md § 6.2).
function listerNomsDeProprietes() {
  return PropertiesService.getScriptProperties().getKeys();
}

// Avec les valeurs : pour la sauvegarde des propriétés et le garde-fou de la corbeille seulement (lot-317.md § 6.3).
function lireToutesLesProprietes() {
  return PropertiesService.getScriptProperties().getProperties();
}

function ecrirePropriete(nom, valeur) {
  PropertiesService.getScriptProperties().setProperty(nom, valeur);
}

function effacerPropriete(nom) {
  PropertiesService.getScriptProperties().deleteProperty(nom);
}

function lireCache(cle) {
  return CacheService.getScriptCache().get(cle);
}

function ecrireCache(cle, valeur, dureeSecondes) {
  CacheService.getScriptCache().put(cle, valeur, dureeSecondes);
}

function effacerCache(cle) {
  CacheService.getScriptCache().remove(cle);
}
