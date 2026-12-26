// Fonctions lancées à la main depuis l'éditeur Apps Script pour le pré-test et le post-test (lot-313.md § 6.8).
// Hors du routeur. Aucune n'écrit un énoncé, une réponse ni une valeur du contenu dans le journal d'exécution.

const REGLAGES_DE_L_EVALUATION_A_POSER = [
  ['evaluation.post_test.ouvertures', '04-10;10-10', 'Post-test : jours d\'ouverture (MM-JJ), croissants'],
  ['evaluation.post_test.clotures', '04-20;10-20', 'Post-test : derniers jours avant blocage (MM-JJ)'],
  ['evaluation.post_test.delai_min_jours', '60', 'Post-test : un second si le pré-test est plus proche (jours)'],
];

function exigerTestDeLEvaluation(nom) {
  if (lirePropriete('ENVIRONNEMENT') !== 'test') throw new Error(nom + ' ne se lance qu\'en environnement de test.');
}

// Ajoute les clés qui manquent ; une clé présente n'est jamais modifiée.
function installerReglagesDeLEvaluation() {
  exigerTestDeLEvaluation('installerReglagesDeLEvaluation');
  const ajoutees = sousVerrou(() => {
    const idContenu = lirePropriete('ID_CONTENU');
    const presentes = new Set(lireColonnes(idContenu, 'Reglages', ['Clé']).map((l) => texteDeCellule(l.valeurs['Clé'])));
    const enTete = lireEnTete(idContenu, 'Reglages');
    const lignes = REGLAGES_DE_L_EVALUATION_A_POSER
      .filter(([cle]) => !presentes.has(cle))
      .map(([cle, valeur, description]) => {
        const champs = { 'Clé': cle, 'Valeur': valeur, 'Description': description, 'Modifié le': maintenant(), 'Modifié par': 'installation' };
        return enTete.map((nom) => champs[nom] || '');
      });
    if (lignes.length === 0) return 0;
    ajouterLignes(idContenu, 'Reglages', lignes);
    const version = trouverLigne(idContenu, 'Reglages', 'Clé', 'contenu.version');
    ecrireLigne(idContenu, 'Reglages', version.numero, { 'Valeur': String(versEntier(texteDeCellule(version.valeurs['Valeur'])) + 1) });
    return lignes.length;
  });
  oublierReglages();
  console.log('Réglages ajoutés : ' + ajoutees + ' ; contenu.version = ' + lireVersionContenu());
}

// Contenu fictif de l'essai : un niveau de test et une question par mécanique. Aucun contenu médical.
function contenuDEssaiDeLEvaluation() {
  const question = (numero, mecanique, fait, champ, propre, leurres) => ({
    'ID': 'Q-' + String(numero).padStart(6, '0'), 'Mécanique': mecanique, 'Fait': fait, 'Champ': champ,
    'Réponse propre': propre, 'Leurres': leurres, 'Simplifiée': 'non',
  });
  const tables = { v: 1, correspondances: { 'Faits_fictifs:Colonne A': { 'Valeur A1': 'Réponse 1', 'Valeur A2': 'Réponse 2' } } };
  return {
    niveaux: [{ valeurs: { 'ID': 'NIV-0900', 'Type': 'test', 'Titre': 'Essai 313', 'Consigne': '', 'Réglages': JSON.stringify(tables) } }],
    composition: [1, 2, 3, 4].map((n) => ({ valeurs: { 'ID': 'CMP-00090' + n, 'Niveau': 'NIV-0900', 'Question': 'Q-00090' + n, 'Ordre': String(n) } })),
    paquet: {
      versionContenu: 1,
      paquet: {
        questions: [
          question(901, 'swipe', 'Faits_fictifs:FF-01', 'Colonne A', '', ''),
          question(902, 'qcu', 'Faits_fictifs:FF-01', 'Colonne A', 'Réponse 1', 'Leurre 1'),
          question(903, 'qcm', 'Faits_fictifs:FF-01', 'Colonne A', 'Réponse 1;Réponse 2', 'Leurre 1'),
          question(904, 'tri', 'Faits_fictifs:FF-01;Faits_fictifs:FF-02', 'Colonne A', '', ''),
        ],
        faits: { Faits_fictifs: [{ 'ID': 'FF-01', 'Colonne A': 'Valeur A1' }, { 'ID': 'FF-02', 'Colonne A': 'Valeur A2' }] },
      },
    },
    reponses: ['Réponse 1', 'Réponse 1', ['Réponse 1', 'Réponse 2'], ['Réponse 1', 'Réponse 2']],
  };
}

const COMPTE_D_ESSAI_DE_L_EVALUATION = 'compte-essai-313';

function essaiEvaluation() {
  exigerTestDeLEvaluation('essaiEvaluation');
  const compte = COMPTE_D_ESSAI_DE_L_EVALUATION;
  const idJoueurs = lirePropriete('ID_JOUEURS');
  sousVerrou(() => {
    const lignes = lireColonnes(idJoueurs, 'Profils', ['ID compte']);
    if (ligneDuCompteDansProfils(lignes, compte).ligne === null) {
      const accord = { 'ID compte': compte, 'Consentement le': maintenant(), 'Créé le': maintenant() };
      ajouterLignes(idJoueurs, 'Profils', [lireEnTete(idJoueurs, 'Profils').map((nom) => accord[nom] || '')]);
    }
  });

  const essai = contenuDEssaiDeLEvaluation();
  const reglages = lireReglagesDeLEvaluation(reglagesBrutsDeLEvaluation());
  if (reglages === null) throw new Error('Réglages de l\'évaluation absents : lance installerReglagesDeLEvaluation.');
  let instant = maintenant();
  let jour = jourEnGuadeloupe(instant);
  let ajoutees = 0;
  const dependances = Object.assign(dependancesDeLEvaluation(), {
    estInterne: () => true,
    lireNiveaux: () => essai.niveaux,
    lireComposition: () => essai.composition,
    lirePaquetInternes: () => essai.paquet,
    aujourdhui: () => jour,
    maintenant: () => instant,
    // Le jour est simulé, le fichier du journal reste celui de l'année en cours.
    ajouterAuJournal: (annee, lignes) => {
      ajouterAuJournal(anneeDuJournal(maintenant()), lignes);
      ajoutees += lignes.length;
    },
  });
  const rendre = (etape, mode, partie) => {
    const avant = ajoutees;
    let resume;
    try {
      const reponse = traiterRenduDEvaluation({
        action: 'rendreEvaluation', session: 'essai', mode, partie, niveau: 'NIV-0900', versionContenu: 1,
        reponses: essai.paquet.paquet.questions.map((q, i) => ({
          question: q['ID'], reponse: essai.reponses[i], temps: 1500, reponsesProposees: 2, dateTelephone: maintenant(),
        })),
        ecartees: [],
      }, compte, dependances);
      resume = { ok: true, bilan: reponse.bilan !== null };
    } catch (erreur) {
      resume = { ok: false, erreur: codeDeLErreur(erreur) || 'erreur_interne' };
    }
    resume.lignesAjoutees = ajoutees - avant;
    console.log(etape + ' : ' + JSON.stringify(resume));
  };

  rendre('1. pré-test', 'pré-test', 'pessai3131');
  rendre('2. renvoi', 'pré-test', 'pessai3131');
  const pre = lireEvaluationsDuSuivi(lireEtatSuivi(lireSuiviDuCompte(compte))).pre;
  jour = echeancesDuPostTest(jourEnGuadeloupe(pre.recuLe), reglages)[0].ouverture;
  instant = jour + 'T12:00:00.000Z';
  rendre('3. post-test', 'post-test', 'pessai3132');
  rendre('4. second post-test le même jour', 'post-test', 'pessai3133');
}

// Refait le passage B : seulement les comptes de EVALUATION_COMPTES_D_ESSAI. Le journal n'est jamais touché.
function oublierLesTestsDEssai() {
  exigerTestDeLEvaluation('oublierLesTestsDEssai');
  const comptes = lireListe(lirePropriete('EVALUATION_COMPTES_D_ESSAI') || '');
  let oublies = 0;
  sousVerrou(() => {
    const idJoueurs = lirePropriete('ID_JOUEURS');
    comptes.forEach((compte) => {
      const etat = lireEtatSuivi(lireSuiviDuCompte(compte));
      if (etat.evaluations !== undefined) {
        delete etat.evaluations;
        ecrireSuiviDuCompte(compte, maintenant(), ecrireEtatSuivi(etat));
      }
      const ligne = ligneDuCompteDansProfils(lireColonnes(idJoueurs, 'Profils', ['ID compte']), compte).ligne;
      if (ligne !== null) {
        ecrireLigne(idJoueurs, 'Profils', ligne.numero, { 'Pré-test le': '', 'Post-test le': '' });
        oublies += 1;
      }
    });
  });
  console.log('Comptes remis à zéro : ' + oublies);
}

// Places offertes aux leurres par un QCU ou un QCM ; null si le réglage est illisible.
function placesDesLeurresDuTest(question, preparee, reglagesDuNiveau) {
  const mecanique = texteDeCellule(question['Mécanique']);
  let choix = null;
  try {
    choix = Number(JSON.parse(reglagesDuNiveau)[mecanique].choix);
  } catch (erreur) {
    return null;
  }
  return Number.isInteger(choix) ? choix - preparee.attendu.length : null;
}

// Lecture seule, permise aussi en production.
function controlerLeNiveauDeTest() {
  const contenu = lireContenuDe(lirePropriete('ID_CONTENU'));
  const niveaux = contenu.niveaux.lignes;
  const choix = niveauDuPreTest(niveaux);
  if (choix.niveau === null) {
    console.log('Niveau de test : ' + choix.motif);
    return;
  }
  const idNiveau = celluleDuFiltre(choix.niveau, 'ID');
  const reglages = celluleDuFiltre(choix.niveau, 'Réglages');
  const paquet = construirePaquet(contenu, 'internes', lireVersionContenu(), maintenant());
  const ids = idsDuNiveau(contenu.composition.lignes, idNiveau);
  const tri = trierLesQuestionsDuTest({ ids, paquet, reglages });
  const parMecanique = {};
  const tropDeLeurres = [];
  tri.retenues.forEach((id) => {
    const question = paquet.questions.find((q) => texteDeCellule(q['ID']) === id);
    const mecanique = texteDeCellule(question['Mécanique']);
    parMecanique[mecanique] = (parMecanique[mecanique] || 0) + 1;
    if (mecanique !== 'qcu' && mecanique !== 'qcm') return;
    const places = placesDesLeurresDuTest(question, tri.preparees.get(id), reglages);
    if (places !== null && new Set(lireListe(question['Leurres'])).size > places) tropDeLeurres.push(id);
  });
  console.log(JSON.stringify({
    niveau: idNiveau,
    prevues: ids.length,
    retenues: tri.retenues.length,
    ecartees: tri.ecartees,
    parMecanique,
    leurresEnTrop: tropDeLeurres,
  }));
}
