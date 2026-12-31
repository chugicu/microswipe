// Branchements de l'action `synchroniser` : Suivi, Scores, questions connues et fonction d'essai (lot-308.md § 6.7 et 6.10).
// Écrit dans le journal, dans Suivi et, par signalements.js, à la fin de l'onglet Signalements ; rien d'autre du fichier Contenu n'est écrit.

const ENTETE_SUIVI_DE_DEPART = ['ID compte', 'Mis à jour le', 'État 1'];
const MOTIF_COLONNE_ETAT = /^État ([0-9]+)$/;

// Cellules d'état de la ligne, dans l'ordre des numéros, sans aucune coupure de texte.
function cellulesDEtatDuSuivi(valeurs) {
  return Object.keys(valeurs)
    .filter((nom) => MOTIF_COLONNE_ETAT.test(nom))
    .sort((a, b) => parseInt(a.match(MOTIF_COLONNE_ETAT)[1], 10) - parseInt(b.match(MOTIF_COLONNE_ETAT)[1], 10))
    .map((nom) => (valeurs[nom] === null || valeurs[nom] === undefined ? '' : String(valeurs[nom])));
}

function lireSuiviDuCompte(idCompte) {
  const idJoueurs = lirePropriete('ID_JOUEURS');
  if (!ongletExiste(idJoueurs, 'Suivi')) return [];
  const ligne = trouverLigne(idJoueurs, 'Suivi', 'ID compte', idCompte);
  if (ligne === null) return [];
  return cellulesDEtatDuSuivi(ligne.valeurs);
}

// `idFichier` : seulement pour l'essai du recalcul (lot 403), sur son classeur fictif.
function ecrireSuiviDuCompte(idCompte, recuLe, morceaux, idFichier) {
  const idJoueurs = idFichier || lirePropriete('ID_JOUEURS');
  if (!ongletExiste(idJoueurs, 'Suivi')) creerOnglet(idJoueurs, 'Suivi', ENTETE_SUIVI_DE_DEPART);
  let enTete = lireEnTete(idJoueurs, 'Suivi');
  const nombreEtats = enTete.filter((nom) => MOTIF_COLONNE_ETAT.test(nom)).length;
  if (morceaux.length > nombreEtats) {
    const nouvelles = [];
    for (let n = nombreEtats + 1; n <= morceaux.length; n++) nouvelles.push('État ' + n);
    ajouterEnTetes(idJoueurs, 'Suivi', nouvelles);
    enTete = lireEnTete(idJoueurs, 'Suivi');
  }
  // Les cellules d'état en trop sont vidées : un ancien état plus long ne doit pas se mêler au nouveau.
  const valeurs = { 'ID compte': idCompte, 'Mis à jour le': recuLe };
  enTete.filter((nom) => MOTIF_COLONNE_ETAT.test(nom)).forEach((nom, rang) => {
    valeurs[nom] = rang < morceaux.length ? morceaux[rang] : '';
  });
  const ligne = trouverLigne(idJoueurs, 'Suivi', 'ID compte', idCompte);
  if (ligne === null) {
    ajouterLignes(idJoueurs, 'Suivi', [enTete.map((nom) => (valeurs[nom] === undefined ? '' : valeurs[nom]))]);
  } else {
    ecrireLigne(idJoueurs, 'Suivi', ligne.numero, valeurs);
  }
}

function lireQuestionsConnuesDuContenu() {
  const lignes = lireColonnes(lirePropriete('ID_CONTENU'), 'Questions', ['ID']);
  return new Set(lignes.map((ligne) => texteDeCellule(ligne.valeurs['ID'])));
}

// Rend null tant que Scores n'existe pas ou que l'ELO du compte est vide.
function lireEloOfficielDuCompte(idCompte) {
  const idJoueurs = lirePropriete('ID_JOUEURS');
  if (!ongletExiste(idJoueurs, 'Scores')) return null;
  const ligne = trouverLigne(idJoueurs, 'Scores', 'ID compte', idCompte);
  if (ligne === null) return null;
  const texte = texteDeCellule(ligne.valeurs['ELO']);
  if (texte === '' || !Number.isFinite(Number(texte))) return null;
  const compte = texteDeCellule(ligne.valeurs['Réponses comptées']);
  return {
    valeur: Number(texte),
    provisoire: texteDeCellule(ligne.valeurs['Provisoire']) === 'oui',
    reponsesComptees: /^[0-9]+$/.test(compte) ? Number(compte) : null,
  };
}

function dependancesDeSynchronisation(verifierLaSession) {
  return {
    verifierSession: verifierLaSession,
    maintenant: maintenant,
    lireVersionContenu: lireVersionContenu,
    lireQuestionsConnues: lireQuestionsConnuesDuContenu,
    sousVerrou: sousVerrou,
    lireSuivi: lireSuiviDuCompte,
    ecrireSuivi: ecrireSuiviDuCompte,
    ajouterAuJournal: ajouterAuJournal,
    lireEloOfficiel: lireEloOfficielDuCompte,
    lireEtatDeLInterne: lireEtatDeLInterne,
    listerTraitementsDerives: listerTraitementsDerives,
    journaliserErreur: journaliserErreur,
    lireReferencesDesQuestions: lireReferencesDuContenu,
    lireEnTeteDesSignalements: lireEnTeteDesSignalements,
    lireSignalements: lireSignalementsDuCompte,
    ajouterSignalements: ajouterSignalements,
    noterSignalementsPerdus: noterSignalementsPerdus,
  };
}

// La session est déjà vérifiée par le routeur : l'ID compte ne vient jamais du message.
function actionSynchroniser(message, contexte) {
  return traiterSynchronisation(message, dependancesDeSynchronisation(() => contexte.idCompte));
}

// Identifiants de l'onglet Questions d'un fichier Contenu.
function questionsDuFichier(idFichier) {
  return lireColonnes(idFichier, 'Questions', ['ID']).map((ligne) => texteDeCellule(ligne.valeurs['ID'])).filter((id) => id !== '');
}

// Lancée à la main depuis l'éditeur Apps Script ; jamais enregistrée dans le routeur.
// Tant que le Contenu de test n'a aucune question, l'essai prend celles du Contenu fictif (lot 306) ; les deux fichiers ne sont que lus.
function essaiSynchronisation() {
  if (lirePropriete('ENVIRONNEMENT') !== 'test') throw new Error('essaiSynchronisation ne se lance qu\'en environnement de test.');
  let questions = questionsDuFichier(lirePropriete('ID_CONTENU'));
  if (questions.length === 0) {
    const idFictif = lirePropriete('ID_CONTENU_FICTIF');
    if (!idFictif) throw new Error('Aucune question dans le Contenu de test et pas de Contenu fictif : lance installerContenuFictif.');
    questions = questionsDuFichier(idFictif);
  }
  if (questions.length === 0) throw new Error('Aucune question disponible pour l\'essai.');
  const question = questions[0];
  const version = lireVersionContenu();
  const elements = [1, 2, 3, 4, 5, 6].map((numero) => ({
    type: 'reponse',
    id: 'essaiaaaa1-' + String(numero).padStart(6, '0'),
    question,
    mode: numero === 6 ? 'test' : 'entraînement',
    niveau: '',
    partie: 'pessai0001',
    questionsDeLaPartie: null,
    resultat: 1,
    reponseDonnee: 'Réponse A',
    temps: 1500,
    certitude: '',
    reTest: false,
    dateTelephone: maintenant(),
    versionContenu: version,
    reponsesProposees: 2,
  }));
  const reponse = traiterSynchronisation(
    { action: 'synchroniser', session: 'essai', installation: 'essaiaaaa1', elements },
    Object.assign(dependancesDeSynchronisation(() => 'compte-essai-A'), { lireQuestionsConnues: () => new Set(questions) }),
  );
  console.log(JSON.stringify(reponse));
}
