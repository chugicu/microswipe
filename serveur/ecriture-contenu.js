// Pièces communes de toute écriture de contenu et les trois actions sur une question (lot-315.md § 6.2 et § 6.4). Les lots 316, 402, 501 à 504 et 506 les réutilisent.

const PROPRIETE_ETAT_DE_L_IMPORT = 'IMPORT_ETAT';
const IMPORT_EN_APPLICATION = 'en_application';

// Un appel hors verrou est un défaut du code.
function exigerVerrouTenu() {
  if (!ETAT_DU_VERROU.tenu) throw creerErreur('erreur_interne');
}

function exigerEcritureDeContenuPermise() {
  exigerVerrouTenu();
  if (lirePropriete(PROPRIETE_ETAT_DE_L_IMPORT) === IMPORT_EN_APPLICATION) throw creerErreur('import_en_cours');
}

// Relit la feuille : la version gardée en mémoire peut être périmée.
function augmenterVersionDuContenu(idFichier, date, auteur) {
  exigerVerrouTenu();
  const ligne = trouverLigne(idFichier, 'Reglages', 'Clé', 'contenu.version');
  if (ligne === null) throw creerErreur('reglage_invalide');
  const version = versEntier(texteDeCellule(ligne.valeurs['Valeur'])) + 1;
  ecrireLigne(idFichier, 'Reglages', ligne.numero, { 'Valeur': String(version), 'Modifié le': date, 'Modifié par': auteur });
  oublierReglages();
  return version;
}

function assurerOngletHistorique(idFichier) {
  if (!ongletExiste(idFichier, 'Historique')) {
    creerOnglet(idFichier, 'Historique', EN_TETE_HISTORIQUE);
    return;
  }
  if (JSON.stringify(lireEnTete(idFichier, 'Historique')) !== JSON.stringify(EN_TETE_HISTORIQUE)) throw creerErreur('historique_inattendu');
}

function ajouterAHistorique(idFichier, lignes) {
  if (lignes.length === 0) return;
  ajouterLignes(idFichier, 'Historique', lignes.map((ligne) => ligne.map(protegerTexte)));
}

function lireQuestionDe(idFichier, idQuestion) {
  const ligne = trouverLigne(idFichier, 'Questions', 'ID', idQuestion);
  return ligne === null ? null : { numero: ligne.numero, enTete: lireEnTete(idFichier, 'Questions'), valeurs: ligne.valeurs };
}

// `proprieteContenu` : nom de la propriété qui désigne le fichier Contenu (la fonction d'essai donne le fictif).
function dependancesDEcriture(proprieteContenu) {
  const fichier = () => lirePropriete(proprieteContenu);
  return {
    exigerDroit: exigerDroit,
    sousVerrou: sousVerrou,
    exigerEcritureDeContenuPermise: exigerEcritureDeContenuPermise,
    lireQuestion: (id) => lireQuestionDe(fichier(), id),
    maintenant: maintenant,
    lireVersion: () => lireVersionDe(fichier()),
    assurerOngletHistorique: () => assurerOngletHistorique(fichier()),
    augmenterVersionDuContenu: (date, auteur) => augmenterVersionDuContenu(fichier(), date, auteur),
    ajouterAHistorique: (lignes) => ajouterAHistorique(fichier(), lignes),
    ecrireQuestion: (numero, cellules) => ecrireLigneEntiere(fichier(), 'Questions', numero, cellules),
    forcerEcriture: forcerEcriture,
    journaliserErreur: journaliserErreur,
  };
}

function idDeQuestionDuMessage(message) {
  if (typeof message.question !== 'string' || !MOTIF_QUESTION.test(message.question)) throw creerErreur('message_invalide');
  return message.question;
}

function actionCorrigerQuestion(message, contexte) {
  const question = idDeQuestionDuMessage(message);
  const changements = lireDemandeDeCorrection(message);
  return ecrireUneQuestion(contexte.idCompte, question, CANAL_DU_MODE_TEST,
    (valeurs, trace) => planDeCorrection(valeurs, changements, trace), dependancesDEcriture('ID_CONTENU'));
}

function actionArchiverQuestion(message, contexte) {
  return ecrireUneQuestion(contexte.idCompte, idDeQuestionDuMessage(message), CANAL_DU_MODE_TEST,
    planDArchivage, dependancesDEcriture('ID_CONTENU'));
}

function actionRetablirQuestion(message, contexte) {
  const question = idDeQuestionDuMessage(message);
  if (typeof message.archiveLe !== 'string' || message.archiveLe === '') throw creerErreur('message_invalide');
  return ecrireUneQuestion(contexte.idCompte, question, CANAL_DU_MODE_TEST,
    (valeurs, trace) => planDeRetablissement(valeurs, message.archiveLe, trace), dependancesDEcriture('ID_CONTENU'));
}
