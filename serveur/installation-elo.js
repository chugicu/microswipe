// Fonctions lancées à la main depuis l'éditeur Apps Script pour l'ELO : clés de Reglages, classeur fictif, essai, état du calcul (lot-402.md § 6.7).
// Hors du routeur. Le journal d'exécution ne reçoit jamais une valeur de réglage.

// Crée les clés manquantes, sans aucune valeur ; une clé présente n'est jamais modifiée.
function installerReglagesElo() {
  exigerEnvironnementDeTest('installerReglagesElo');
  const ajoutees = sousVerrou(() => {
    exigerEcritureDeContenuPermise();
    const idContenu = lirePropriete('ID_CONTENU');
    const presentes = new Set(lireColonnes(idContenu, 'Reglages', ['Clé']).map((ligne) => texteDeCellule(ligne.valeurs['Clé'])));
    const manquantes = DESCRIPTIONS_DES_REGLAGES_ELO.filter(({ cle }) => !presentes.has(cle));
    if (manquantes.length === 0) return 0;
    const date = maintenant();
    const enTete = lireEnTete(idContenu, 'Reglages');
    ajouterLignes(idContenu, 'Reglages', manquantes.map(({ cle, description }) => ligneSelonEnTete(enTete, {
      'Clé': cle, 'Valeur': '', 'Description': description, 'Modifié le': date, 'Modifié par': 'installation',
    })));
    augmenterVersionDuContenu(idContenu, date, 'installation');
    return manquantes.length;
  });
  console.log('Clés ELO ajoutées, sans valeur : ' + ajoutees + ' ; contenu.version = ' + lireVersionContenu());
}

function installerEssaiElo() {
  exigerEnvironnementDeTest('installerEssaiElo');
  if (lirePropriete('ID_ELO_FICTIF')) throw new Error('Le classeur fictif de l\'ELO existe déjà. Rien n\'a été créé.');
  const { reglages, questions } = donneesDEssaiElo();
  const nom = 'Microbio – test – ELO fictif';
  const idFichier = creerClasseur(nom, 'Reglages', EN_TETES_DES_REGLAGES);
  mettreAuFormatTexte(idFichier, 'Reglages', 'toutes');
  creerOnglet(idFichier, 'Questions', COLONNES_ELO_DES_QUESTIONS);
  ajouterLignes(idFichier, 'Reglages', DESCRIPTIONS_DES_REGLAGES_ELO.map(({ cle, description }) => ligneSelonEnTete(EN_TETES_DES_REGLAGES, {
    'Clé': cle, 'Valeur': reglages[cle], 'Description': description, 'Modifié le': maintenant(), 'Modifié par': 'installation',
  })));
  ajouterLignes(idFichier, 'Questions', questions.map((question) => ligneSelonEnTete(COLONNES_ELO_DES_QUESTIONS, question)));
  ecrirePropriete('ID_ELO_FICTIF', idFichier);
  console.log(nom + ' : ' + idFichier);
}

function essaiElo() {
  exigerEnvironnementDeTest('essaiElo');
  const idFichier = lirePropriete('ID_ELO_FICTIF');
  if (!idFichier) throw new Error('Lance d\'abord installerEssaiElo.');
  sousVerrou(() => {
    const dependances = dependancesDuTraitementElo(CIBLE_ELO_ESSAI);
    const compte = 'compte-essai-' + maintenant();
    const reponse = (numero, resultat) => ({ question: idDeQuestion(numero), mode: 'classé', reTest: false, resultat, reponsesProposees: 2 });
    const passer = (reponses, etatSuivi) => {
      const debut = Date.now();
      const rendu = executerTraitementElo({ idCompte: compte, recuLe: maintenant(), reponses, etatSuivi }, dependances);
      return { etat: rendu === undefined ? etatSuivi : rendu, duree: Date.now() - debut };
    };
    const scores = () => trouverLigne(idFichier, 'Scores', 'ID compte', compte).valeurs;
    const etalonnage = () => (ongletExiste(idFichier, 'Etalonnage') ? lireOnglet(idFichier, 'Etalonnage').lignes : []);
    const ligneDe = (id) => etalonnage().find((ligne) => texteDeCellule(ligne.valeurs['Question']) === id);

    const etalonnageAvant = JSON.stringify(etalonnage());
    const un = passer([1, 1, 0, 1, 1].map((resultat, rang) => reponse(rang + 1, resultat)), etatDeDepartSuivi());
    const cellules = ['ELO', 'Provisoire', 'Réponses comptées', 'Étoiles', 'Records'].map((nom) => texteDeCellule(scores()[nom]));
    essaiExiger(essaiEgal(cellules, ['1009.47', 'non', '5', '', '']), 'étape 1 : ligne Scores inattendue');
    essaiExiger(JSON.stringify(etalonnage()) === etalonnageAvant, 'étape 1 : Etalonnage a changé');
    essaiExiger(essaiEgal(un.etat[CLE_VUES_DU_SUIVI], [1, 2, 3, 4, 5]), 'étape 1 : vues inattendues');
    console.log('1 : interne provisoire, réussie, ' + un.duree + ' ms');

    const comptees = () => {
      const ligne = ligneDe('Q-000006');
      return ligne === undefined ? 0 : Number(texteDeCellule(ligne.valeurs['Réponses comptées']));
    };
    const avant = comptees();
    const deux = passer([reponse(6, 1)], un.etat);
    essaiExiger(texteDeCellule(scores()['Réponses comptées']) === '6', 'étape 2 : Scores inattendu');
    essaiExiger(comptees() === avant + 1, 'étape 2 : Etalonnage inattendu');
    essaiExiger(essaiEgal(deux.etat[CLE_VUES_DU_SUIVI], [1, 2, 3, 4, 5, 6]), 'étape 2 : vues inattendues');
    console.log('2 : question étalonnée, réussie, ' + deux.duree + ' ms');

    const ligneAvant = JSON.stringify(ligneDe('Q-000006'));
    const trois = passer([reponse(6, 1)], deux.etat);
    essaiExiger(texteDeCellule(scores()['Réponses comptées']) === '7', 'étape 3 : Scores inattendu');
    essaiExiger(JSON.stringify(ligneDe('Q-000006')) === ligneAvant, 'étape 3 : Etalonnage a changé');
    console.log('3 : question déjà vue, réussie, ' + trois.duree + ' ms');
  });
  console.log('4 : état du calcul réel');
  etatDuCalculElo();
}

// Lecture seule, permise aussi en production.
function etatDuCalculElo() {
  const bruts = lireReglagesBrutsElo(CIBLE_ELO_REELLE);
  const lus = lireReglagesElo(bruts);
  console.log(JSON.stringify({
    reglagesValides: lus.valide,
    defauts: lus.valide ? [] : lus.defauts,
    empreinteAJour: lirePropriete(CIBLE_ELO_REELLE.proprieteEmpreinte) === empreinteDesReglagesElo(bruts),
    aRecalculer: lirePropriete(CIBLE_ELO_REELLE.proprieteARecalculer),
  }));
}
