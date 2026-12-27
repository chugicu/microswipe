// Branchements des sauvegardes et de la restauration, sauvegarde de nuit et les deux actions de l'écran Admin (lot-317.md § 6.5).
// Jamais dans le journal d'exécution : un identifiant de fichier ni une valeur.

const DROIT_DES_SAUVEGARDES = 'contenu';

// La cible réelle. La fonction d'essai donne la sienne, avec les mêmes noms : rien d'autre ne change.
// Une fonction et non une constante : elle lit des constantes d'autres fichiers, dont l'ordre de chargement n'est pas garanti.
function cibleReelleDesSauvegardes() {
  return {
    proprieteDossier: 'ID_DOSSIER_SAUVEGARDES',
    proprieteEtat: 'SAUVEGARDES_ETAT',
    proprieteDemande: 'RESTAURATION_DEMANDEE',
    proprieteNumeros: 'NUMEROS_DEJA_DONNES',
    margeMs: MARGE_DE_MODIFICATION_MS,
    lireToutesLesProprietes: () => lireToutesLesProprietes(),
    ecrirePropriete: (nom, valeur) => ecrirePropriete(nom, valeur),
    // Sans `idDossier`, le dossier des données.
    idDossierDesDonnees: () => undefined,
    importEnApplication: () => lirePropriete(PROPRIETE_ETAT_DE_L_IMPORT) === IMPORT_EN_APPLICATION,
    lireVersionDesPaquets: () => lireEntierOuNull(() => versEntier(lirePropriete('PAQUETS_VERSION'))),
    noterRecalculs: (date) => {
      ecrirePropriete('PROGRESSION_A_RECALCULER', 'restauration;' + date);
      // Le recalcul de l'ELO arrive avec le lot 402.
      if (typeof noterRecalculElo === 'function') noterRecalculElo('restauration', date);
    },
  };
}

// Fichier supprimé ou abîmé : c'est le cas que la restauration doit savoir traiter.
function lireEntierOuNull(lire) {
  try {
    return lire();
  } catch (erreur) {
    return null;
  }
}

function lireIdentifiantsDuContenu(idFichier) {
  const identifiants = lireEntierOuNull(() => {
    const lus = {};
    ['Questions', 'Niveaux'].forEach((onglet) => {
      lus[onglet] = lireColonnes(idFichier, onglet, ['ID']).map((l) => texteDeCellule(l.valeurs['ID']));
    });
    return lus;
  });
  if (identifiants === null) console.log('Fichier en service illisible : les numéros déjà donnés ne sont pas retenus.');
  return identifiants;
}

function ecrireVersionDansLeContenu(idFichier, version, date) {
  const ligne = trouverLigne(idFichier, 'Reglages', 'Clé', 'contenu.version');
  if (ligne === null) throw creerErreur('reglage_invalide');
  ecrireLigne(idFichier, 'Reglages', ligne.numero, { 'Valeur': String(version), 'Modifié le': date, 'Modifié par': 'restauration' });
  forcerEcriture();
  oublierReglages();
}

function dependancesDesSauvegardes(cible) {
  const debut = Date.parse(maintenant());
  const dossier = () => lirePropriete(cible.proprieteDossier);
  return {
    margeMs: cible.margeMs,
    maintenant: maintenant,
    tempsEcouleMs: () => Date.parse(maintenant()) - debut,
    sousVerrou: sousVerrou,
    journaliserErreur: journaliserErreur,
    lireToutesLesProprietes: cible.lireToutesLesProprietes,
    listerSauvegardes: () => listerFichiersDuDossier(dossier()),
    dateDeModification: dateDeModification,
    mesurerClasseur: mesurerClasseur,
    copierVersSauvegardes: (id, nom) => copierFichier(id, nom, dossier()),
    mettreALaCorbeille: (id) => mettreALaCorbeille(id, dossier()),
    lireFichierTexte: lireFichierTexte,
    creerTexteDeSauvegarde: (nom, texte) => creerFichierTexte(nom, texte, dossier()),
    lireEtat: () => lirePropriete(cible.proprieteEtat),
    ecrireEtat: (texte) => ecrirePropriete(cible.proprieteEtat, texte),
    lireDemande: () => lirePropriete(cible.proprieteDemande),
    effacerDemande: () => effacerPropriete(cible.proprieteDemande),
    importEnApplication: cible.importEnApplication,
    copierVersDonnees: (id, nom) => copierFichier(id, nom, cible.idDossierDesDonnees()),
    lireVersionDuFichier: (id) => lireEntierOuNull(() => lireVersionDe(id)),
    lireVersionDesPaquets: cible.lireVersionDesPaquets,
    ecrireVersionDuFichier: ecrireVersionDansLeContenu,
    lireIdentifiants: lireIdentifiantsDuContenu,
    lireNumerosDejaDonnes: () => lirePropriete(cible.proprieteNumeros),
    ecrireNumerosDejaDonnes: (texte) => ecrirePropriete(cible.proprieteNumeros, texte),
    noterRecalculs: cible.noterRecalculs,
    ecrirePropriete: cible.ecrirePropriete,
    renommerFichier: renommerFichier,
  };
}

// Dossier créé à la première sauvegarde seulement : introuvable ensuite, il n'est jamais recréé.
function assurerLeDossierDesSauvegardes(cible) {
  if (lirePropriete(cible.proprieteDossier)) return;
  sousVerrou(() => {
    if (lirePropriete(cible.proprieteDossier)) return;
    const environnement = cible.lireToutesLesProprietes().ENVIRONNEMENT;
    ecrirePropriete(cible.proprieteDossier, creerDossier('Microbio – ' + environnement + ' – sauvegardes'));
  });
}

// Le service appelle `tempsEcouleMs` au début de chaque famille, puis liste ou écrit : de ces instants viennent les durées.
function sauvegarderEtMesurer(dependances) {
  const debuts = [];
  let fin = null;
  const finir = () => {
    if (debuts.length > 0 && fin === null) fin = dependances.tempsEcouleMs();
  };
  const resultat = faireLesSauvegardes(Object.assign({}, dependances, {
    tempsEcouleMs: () => {
      const ecoule = dependances.tempsEcouleMs();
      debuts.push(ecoule);
      return ecoule;
    },
    listerSauvegardes: () => {
      finir();
      return dependances.listerSauvegardes();
    },
    ecrireEtat: (texte) => {
      finir();
      dependances.ecrireEtat(texte);
    },
  }));
  resultat.durees = debuts.map((debut, i) => (i + 1 < debuts.length ? debuts[i + 1] : fin) - debut);
  return resultat;
}

function ecrireLeBilanAuJournal(resultat) {
  resultat.bilan.forEach((b, i) => {
    console.log(b.famille + ' : ' + b.resultat + (b.code ? ' (' + b.code + ')' : '') + ', ' + resultat.durees[i] + ' ms');
  });
  console.log('Copies mises à la corbeille : ' + resultat.perimees);
}

// Lancée par le déclencheur ou à la main, en test comme en production. Hors du routeur.
function sauvegarderLesFichiers() {
  const cible = cibleReelleDesSauvegardes();
  assurerLeDossierDesSauvegardes(cible);
  const resultat = sauvegarderEtMesurer(dependancesDesSauvegardes(cible));
  ecrireLeBilanAuJournal(resultat);
  // Cette exception fait partir l'e-mail d'échec de Google.
  if (resultat.erreurs.length > 0) {
    throw new Error('Sauvegarde incomplète : ' + resultat.erreurs.map((e) => e.famille + ' (' + e.code + ')').join(', '));
  }
}

function actionEtatDesSauvegardes(message, contexte) {
  exigerDroit(contexte.idCompte, DROIT_DES_SAUVEGARDES);
  return resumeDesSauvegardes(
    lireEtatDesSauvegardes(lirePropriete('SAUVEGARDES_ETAT')), lirePropriete('SAUVEGARDES_TELECHARGEES_LE'), maintenant(),
  );
}

function actionNoterTelechargement(message, contexte) {
  exigerDroit(contexte.idCompte, DROIT_DES_SAUVEGARDES);
  return sousVerrou(() => {
    exigerDroit(contexte.idCompte, DROIT_DES_SAUVEGARDES);
    ecrirePropriete('SAUVEGARDES_TELECHARGEES_LE', maintenant());
    return { ok: true };
  });
}
