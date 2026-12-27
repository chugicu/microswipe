// Fonctions lancées à la main depuis l'éditeur Apps Script : restauration d'une sauvegarde et essai des sauvegardes (lot-317.md § 6.6 et § 6.7).
// Hors du routeur. Jamais dans le journal d'exécution : un identifiant de fichier ni une valeur.

const SUITE_DE_LA_RESTAURATION = {
  Contenu: 'Les corrections, validations, signalements et lignes d\'Historique faits depuis la copie restent dans l\'ancien fichier. '
    + 'Les téléphones reçoivent le contenu restauré à leur prochaine demande.',
  Joueurs: 'Pseudos, accords, droits et dates des tests saisis depuis la copie sont à refaire. Progression et ELO attendent le recalcul. '
    + 'Un compte effacé depuis la copie réapparaît : efface-le de nouveau.',
  Journal: 'Les réponses reçues depuis la copie sont perdues.',
};

// Lancée par l'auteur seulement, après avoir saisi RESTAURATION_DEMANDEE.
function restaurerLaSauvegardeDemandee() {
  const resultat = restaurerUneSauvegarde(dependancesDesSauvegardes(cibleReelleDesSauvegardes()));
  const famille = resultat.famille.indexOf('Journal ') === 0 ? 'Journal' : resultat.famille;
  console.log('Restauration faite : ' + resultat.famille + (resultat.version === null ? '' : ', contenu.version = ' + resultat.version));
  console.log(SUITE_DE_LA_RESTAURATION[famille]);
  console.log('Partage de nouveau le fichier avec les comptes Google qui y avaient accès.');
}

// ---- Essai ----

const ESSAI_CLASSEURS_DES_SAUVEGARDES = {
  ID_CONTENU: {
    propriete: 'ID_ESSAI_SAUVEGARDE_CONTENU',
    nom: 'Microbio – essai – Contenu',
    onglets: [['Reglages', ['Clé', 'Valeur', 'Description', 'Modifié le', 'Modifié par']], ['Questions', ['ID', 'Texte fictif']], ['Niveaux', ['ID']]],
  },
  ID_JOUEURS: {
    propriete: 'ID_ESSAI_SAUVEGARDE_JOUEURS',
    nom: 'Microbio – essai – Joueurs',
    onglets: [['Profils', ['ID compte']]],
  },
};

const ESSAI_COPIES_ANCIENNES = ['Contenu 2020-01-05 03h00', 'Contenu 2020-01-06 03h00', 'Contenu 2020-01-07 03h00 a garder'];
const ESSAI_ATTENTE_MAX_DE_LA_DATE_MS = 60000;

// Les classeurs d'essai jouent le rôle du Contenu et de Joueurs ; aucune propriété en service n'est lue ni écrite.
function cibleDEssaiDesSauvegardes() {
  const proprietes = () => ({
    ENVIRONNEMENT: 'essai',
    ID_CONTENU: lirePropriete(ESSAI_CLASSEURS_DES_SAUVEGARDES.ID_CONTENU.propriete),
    ID_JOUEURS: lirePropriete(ESSAI_CLASSEURS_DES_SAUVEGARDES.ID_JOUEURS.propriete),
  });
  return {
    proprieteDossier: 'ID_DOSSIER_ESSAI_SAUVEGARDES',
    proprieteEtat: 'ESSAI_SAUVEGARDES_ETAT',
    proprieteDemande: 'ESSAI_SAUVEGARDES_DEMANDE',
    proprieteNumeros: 'ESSAI_SAUVEGARDES_NUMEROS',
    // Le nom d'une copie est à la minute près : une marge nulle ferait recopier un fichier inchangé.
    margeMs: -60000,
    lireToutesLesProprietes: proprietes,
    ecrirePropriete: (nom, valeur) => ecrirePropriete(ESSAI_CLASSEURS_DES_SAUVEGARDES[nom].propriete, valeur),
    idDossierDesDonnees: () => lirePropriete('ID_DOSSIER_ESSAI_SAUVEGARDES'),
    importEnApplication: () => false,
    lireVersionDesPaquets: () => null,
    noterRecalculs: () => {},
  };
}

function preparerLEssaiDesSauvegardes(cible) {
  if (!lirePropriete(cible.proprieteDossier)) ecrirePropriete(cible.proprieteDossier, creerDossier('Microbio – essai – sauvegardes'));
  const idDossier = lirePropriete(cible.proprieteDossier);
  Object.keys(ESSAI_CLASSEURS_DES_SAUVEGARDES).forEach((role) => {
    const classeur = ESSAI_CLASSEURS_DES_SAUVEGARDES[role];
    if (lirePropriete(classeur.propriete)) return;
    const [premier, ...autres] = classeur.onglets;
    const id = creerClasseur(classeur.nom, premier[0], premier[1], idDossier);
    mettreAuFormatTexte(id, premier[0], 'toutes');
    autres.forEach(([onglet, enTete]) => creerOnglet(id, onglet, enTete));
    if (role === 'ID_CONTENU') {
      ajouterLignes(id, 'Reglages', [['contenu.version', '1', 'Version du contenu', maintenant(), 'essai']]);
      ajouterLignes(id, 'Questions', [['Q-000002', 'départ']]);
      ajouterLignes(id, 'Niveaux', [['NIV-0001']]);
    }
    ecrirePropriete(classeur.propriete, id);
  });
  effacerPropriete(cible.proprieteDemande);
  forcerEcriture();
}

// Rend le délai, en millisecondes, avant que Drive montre la modification.
function essaiEcrireEtAttendreLaDate(idContenu, texte) {
  const avant = dateDeModification(idContenu);
  const debut = Date.parse(maintenant());
  ecrireLigne(idContenu, 'Questions', 2, { 'Texte fictif': protegerTexte(texte) });
  forcerEcriture();
  while (Date.parse(dateDeModification(idContenu)) <= Date.parse(avant)) {
    essaiExiger(Date.parse(maintenant()) - debut < ESSAI_ATTENTE_MAX_DE_LA_DATE_MS, 'la date de modification n\'avance pas');
    Utilities.sleep(2000);
  }
  return Date.parse(maintenant()) - debut;
}

function essaiTexteFictif(idContenu) {
  return texteDeCellule(trouverLigne(idContenu, 'Questions', 'ID', 'Q-000002').valeurs['Texte fictif']);
}

function essaiSauvegarder(cible) {
  const resultat = sauvegarderEtMesurer(dependancesDesSauvegardes(cible));
  ecrireLeBilanAuJournal(resultat);
  essaiExiger(resultat.erreurs.length === 0, 'sauvegarde : ' + resultat.erreurs.map((e) => e.code).join(', '));
  return resultat;
}

function essaiSauvegardes() {
  if (lirePropriete('ENVIRONNEMENT') !== 'test') throw new Error('essaiSauvegardes ne se lance qu\'en environnement de test.');
  const cible = cibleDEssaiDesSauvegardes();
  preparerLEssaiDesSauvegardes(cible);
  const idDossier = lirePropriete(cible.proprieteDossier);
  const lesFichiers = () => listerFichiersDuDossier(idDossier);
  // Un reste d'un essai coupé fausserait les comptes.
  essaiNettoyerLeDossier(cible);

  const idContenu = cible.lireToutesLesProprietes().ID_CONTENU;
  const delai = essaiEcrireEtAttendreLaDate(idContenu, '=avant ' + maintenant());
  console.log('1. date de modification : réussie, délai ' + delai + ' ms');
  ecrireLigne(idContenu, 'Questions', 2, { 'Texte fictif': protegerTexte('=1+1') });
  ajouterLignes(idContenu, 'Niveaux', [['007']]);
  forcerEcriture();

  const premiere = essaiSauvegarder(cible);
  essaiExiger(premiere.bilan.every((b) => b.resultat === 'copie'), '2 : tout devait être copié');
  const copie = lesFichiers().find((f) => f.nom.indexOf('Contenu ') === 0);
  essaiExiger(essaiTexteFictif(copie.id) === '=1+1', '2 : texte commençant par = changé');
  essaiExiger(lireColonnes(copie.id, 'Niveaux', ['ID']).some((l) => texteDeCellule(l.valeurs['ID']) === '007'), '2 : 007 changé');
  essaiExiger(lesFichiers().some((f) => f.nom.indexOf('Proprietes ') === 0), '2 : fichier Proprietes absent');
  console.log('2. première sauvegarde : réussie');

  const seconde = essaiSauvegarder(cible);
  essaiExiger(seconde.bilan.every((b) => b.resultat === 'inchange'), '3 : un fichier inchangé a été recopié');
  console.log('3. seconde sauvegarde : réussie, inchange partout');

  ESSAI_COPIES_ANCIENNES.forEach((nom) => creerFichierTexte(nom, '', idDossier));
  essaiSauvegarder(cible);
  const noms = lesFichiers().map((f) => f.nom);
  essaiExiger(!noms.includes(ESSAI_COPIES_ANCIENNES[0]) && !noms.includes(ESSAI_COPIES_ANCIENNES[1]), '4 : copie périmée restée');
  essaiExiger(noms.includes(ESSAI_COPIES_ANCIENNES[2]), '4 : copie renommée supprimée');
  console.log('4. ménage : réussie');

  let code = null;
  try {
    mettreALaCorbeille(idContenu, idDossier);
  } catch (erreur) {
    code = codeDeLErreur(erreur);
  }
  essaiExiger(code === 'suppression_interdite', '5 : le fichier en service n\'est pas protégé');
  console.log('5. fichier en service : ' + code);

  const versionAvant = lireVersionDe(idContenu);
  ecrireLigne(idContenu, 'Questions', 2, { 'Texte fictif': 'changé après la copie' });
  forcerEcriture();
  ecrirePropriete(cible.proprieteDemande, copie.nom);
  const restauration = restaurerUneSauvegarde(dependancesDesSauvegardes(cible));
  const idRestaure = cible.lireToutesLesProprietes().ID_CONTENU;
  essaiExiger(idRestaure !== idContenu && essaiTexteFictif(idRestaure) === '=1+1', '6 : anciennes valeurs absentes');
  essaiExiger(restauration.version > versionAvant && restauration.version > lireVersionDe(copie.id), '6 : version trop basse');
  essaiExiger(essaiTexteFictif(idContenu) === 'changé après la copie', '6 : ancien fichier illisible ou modifié');
  essaiExiger(lesFichiers().some((f) => f.id === idContenu && f.nom.indexOf('(remplace le ') !== -1), '6 : ancien fichier non renommé');
  console.log('6. restauration : réussie, version ' + restauration.version);

  essaiNettoyerLeDossier(cible);
  essaiExiger(lesFichiers().length === Object.keys(ESSAI_CLASSEURS_DES_SAUVEGARDES).length, '7 : dossier non nettoyé');
  console.log('7. dossier au propre : réussie');
}

// Ne garde que les deux classeurs en service ; mettreALaCorbeille refuserait de toute façon de les prendre.
function essaiNettoyerLeDossier(cible) {
  const idDossier = lirePropriete(cible.proprieteDossier);
  const enService = Object.values(cible.lireToutesLesProprietes());
  listerFichiersDuDossier(idDossier)
    .filter((f) => !enService.includes(f.id))
    .forEach((f) => mettreALaCorbeille(f.id, idDossier));
  effacerPropriete(cible.proprieteEtat);
  effacerPropriete(cible.proprieteNumeros);
}
