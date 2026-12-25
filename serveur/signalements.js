// Branchements des signalements d'erreur sur le module de stockage, et fonction d'essai (lot-311.md § 6.6 et § 6.7).
// Dans le fichier Contenu, n'ajoute que des lignes à la fin de Signalements : aucune ligne modifiée, ni Historique, ni contenu.version (seule exception à la règle 11).

const PROPRIETE_SIGNALEMENTS_PERDUS = 'SIGNALEMENTS_PERDUS';

// Map question → { fait, champ } : les cellules telles quelles, pour les seules questions demandées.
function lireReferencesDuFichier(idFichier, ids) {
  const demandees = new Set(ids);
  const references = new Map();
  lireColonnes(idFichier, 'Questions', ['ID', 'Fait', 'Champ']).forEach(({ valeurs }) => {
    const id = texteDeCellule(valeurs['ID']);
    if (demandees.has(id)) references.set(id, { fait: String(valeurs['Fait']), champ: String(valeurs['Champ']) });
  });
  return references;
}

function lireReferencesDuContenu(ids) {
  return lireReferencesDuFichier(lirePropriete('ID_CONTENU'), ids);
}

function lireEnTeteDesSignalements() {
  const idContenu = lirePropriete('ID_CONTENU');
  return ongletExiste(idContenu, 'Signalements') ? lireEnTete(idContenu, 'Signalements') : null;
}

function lireSignalementsDuCompte(idCompte) {
  const idContenu = lirePropriete('ID_CONTENU');
  if (!ongletExiste(idContenu, 'Signalements')) return { ids: [], existants: [] };
  return {
    ids: lireColonnes(idContenu, 'Signalements', ['ID']).map((ligne) => texteDeCellule(ligne.valeurs['ID'])),
    existants: lireLignesOuColonneVaut(idContenu, 'Signalements', 'Auteur', idCompte).map(({ cellules }) => ({
      auteur: cellules['Auteur'],
      question: cellules['Question'],
      message: cellules['Message'],
      reponseProposee: cellules['Réponse proposée'],
    })),
  };
}

// `creerOnglet` met déjà toutes les cellules au format texte.
function ajouterSignalements(lignes) {
  const idContenu = lirePropriete('ID_CONTENU');
  if (!ongletExiste(idContenu, 'Signalements')) creerOnglet(idContenu, 'Signalements', EN_TETE_SIGNALEMENTS);
  ajouterLignes(idContenu, 'Signalements', lignes);
  forcerEcriture();
}

// « <total cumulé>;<date du dernier> » : jamais effacée ici.
function noterSignalementsPerdus(nombre, recuLe) {
  const avant = parseInt(lirePropriete(PROPRIETE_SIGNALEMENTS_PERDUS) || '0', 10);
  ecrirePropriete(PROPRIETE_SIGNALEMENTS_PERDUS, (avant + nombre) + ';' + recuLe);
}

// Lancée à la main depuis l'éditeur Apps Script ; jamais enregistrée dans le routeur.
// Sans question dans le Contenu de test, la question, son Fait et son Champ viennent du Contenu fictif (lot 306), seulement lu ; le signalement s'écrit toujours dans le Contenu de test.
function essaiSignalement() {
  if (lirePropriete('ENVIRONNEMENT') !== 'test') throw new Error('essaiSignalement ne se lance qu\'en environnement de test.');
  let idQuestions = lirePropriete('ID_CONTENU');
  let questions = questionsDuFichier(idQuestions);
  if (questions.length === 0) {
    idQuestions = lirePropriete('ID_CONTENU_FICTIF');
    if (!idQuestions) throw new Error('Aucune question dans le Contenu de test et pas de Contenu fictif : lance installerContenuFictif.');
    questions = questionsDuFichier(idQuestions);
  }
  if (questions.length === 0) throw new Error('Aucune question disponible pour l\'essai.');

  const compte = 'compte-essai-C';
  const installation = 'essaicccc1';
  const question = questions[0];
  const elements = [{
    type: 'reponse',
    id: installation + '-000001',
    question,
    mode: 'sprint',
    niveau: '',
    partie: 'pessai0001',
    questionsDeLaPartie: null,
    resultat: 0,
    reponseDonnee: 'Réponse A',
    temps: 1500,
    certitude: '',
    reTest: false,
    dateTelephone: maintenant(),
    versionContenu: lireVersionContenu(),
    reponsesProposees: 2,
  }, {
    type: TYPE_SIGNALEMENT_INTERNE,
    id: installation + '-000002',
    question,
    message: 'Message d\'essai',
    reponseProposee: '',
  }];
  const dependances = Object.assign(dependancesDeSynchronisation(() => compte), {
    lireQuestionsConnues: () => new Set(questions),
    lireReferencesDesQuestions: (ids) => lireReferencesDuFichier(idQuestions, ids),
  });
  const identifiants = () => lireSignalementsDuCompte(compte).ids;
  // Les réglages sont gardés en mémoire pendant l'exécution : sans les oublier, la version relue serait toujours la première.
  const versionRelue = () => {
    oublierReglages();
    return lireVersionContenu();
  };
  ['1. envoi', '2. renvoi'].forEach((etape) => {
    const lignesAvant = identifiants().length;
    const versionAvant = versionRelue();
    const reponse = traiterSynchronisation({ action: 'synchroniser', session: 'essai', installation, elements }, dependances);
    const apres = identifiants();
    console.log(etape + ' : ' + JSON.stringify({
      statuts: reponse.ok ? reponse.resultats.map((r) => r.statut) : 'échec ' + reponse.erreur,
      lignesAvant,
      lignesApres: apres.length,
      dernierId: apres.length === 0 ? null : apres[apres.length - 1],
      versionAvant,
      versionApres: versionRelue(),
    }));
  });
}
