// Fonctions lancées à la main depuis l'éditeur Apps Script pour le recalcul de l'ELO : secours, installation et essai (lot-403.md § 6.8).
// Hors du routeur. Le journal d'exécution ne reçoit que des codes, des nombres, des identifiants fictifs et des noms de colonnes.

const TAILLE_DES_PAQUETS_D_ESSAI = 10;
const APPELS_MAX_DE_L_ESSAI = 100;

// Secours, permis dans tous les environnements. Sans argument (l'éditeur n'en passe pas) : lance, ou continue le recalcul en cours.
function recalculerEloDepuisLEditeur(ordre) {
  const dependances = Object.assign(dependancesDuRecalcul(CIBLE_RECALCUL_REELLE), { exigerDroit: () => {} });
  const demande = ORDRES_DE_RECALCUL.includes(ordre) ? ordre : (recalculEstEnCours(dependances) ? 'continuer' : 'lancer');
  const reponse = traiterTrancheDeRecalcul({ ordre: demande }, 'editeur', dependances);
  if (!reponse.ok) console.log(reponse.erreur + ' : ' + JSON.stringify(reponse.defauts));
  else if (reponse.termine) console.log('terminé : ' + JSON.stringify(reponse.resume));
  else console.log('à relancer : ' + JSON.stringify(reponse.avancement));
}

function installerEssaiRecalcul() {
  exigerEnvironnementDeTest('installerEssaiRecalcul');
  const idFichier = lirePropriete('ID_ELO_FICTIF');
  if (!idFichier) throw new Error('Lance d\'abord installerEssaiElo.');
  const annees = journalFictifDuRecalcul();
  if (annees.some(({ annee }) => ongletExiste(idFichier, 'Reponses ' + annee))) {
    throw new Error('Le journal fictif existe déjà. Rien n\'a été créé.');
  }
  annees.forEach(({ annee, lignes }) => {
    creerOnglet(idFichier, 'Reponses ' + annee, EN_TETE_REPONSES);
    ajouterLignes(idFichier, 'Reponses ' + annee, lignes.map((ligne) => ligneSelonEnTete(EN_TETE_REPONSES, ligne)));
  });
  console.log('Journal fictif : ' + annees.map(({ annee, lignes }) => annee + ', ' + lignes.length + ' lignes').join(' ; '));
}

// Le calcul au fil de l'eau sur le journal fictif : paquets d'un seul compte, dans l'ordre, doublons sautés comme à la synchronisation.
function passerLeJournalAuFilDeLEau(idFichier) {
  const dependances = dependancesDuTraitementElo(CIBLE_ELO_ESSAI);
  const etats = {};
  const derniers = {};
  let paquet = [];
  const envoyer = () => {
    if (paquet.length === 0) return;
    const { idCompte } = paquet[0];
    const etatSuivi = etats[idCompte] || etatDeDepartSuivi();
    const rendu = executerTraitementElo({ idCompte, recuLe: maintenant(), reponses: paquet, etatSuivi }, dependances);
    etats[idCompte] = rendu === undefined ? etatSuivi : rendu;
    paquet = [];
  };
  CIBLE_RECALCUL_ESSAI.annees().sort((a, b) => a - b).forEach((annee) => {
    lireColonnes(idFichier, 'Reponses ' + annee, COLONNES_LUES_DU_JOURNAL).forEach(({ valeurs }) => {
      if (classerLigneDuJournal(derniers, valeurs) !== 'nouvelle') return;
      const reponse = reponseDepuisLeJournal(valeurs);
      if (paquet.length === TAILLE_DES_PAQUETS_D_ESSAI || (paquet.length > 0 && paquet[0].idCompte !== reponse.idCompte)) envoyer();
      paquet.push(reponse);
    });
  });
  envoyer();
  Object.keys(etats).forEach((idCompte) => ecrireSuiviDuCompte(idCompte, maintenant(), ecrireEtatSuivi(etats[idCompte]), idFichier));
}

// { « onglet/clé/colonne » : valeur }, sans « Calculé le ».
function copieDeLEssaiDuRecalcul(dependances) {
  const { scores, etalonnage, suivi } = dependances.lireOngletsDeLaBascule();
  const copie = {};
  const copier = (nom, onglet, colonneCle) => (onglet === null ? [] : onglet.lignes).forEach(({ valeurs }) => {
    Object.keys(valeurs).filter((colonne) => colonne !== 'Calculé le' && colonne !== colonneCle).forEach((colonne) => {
      const texte = texteDeCellule(valeurs[colonne]);
      if (texte !== '') copie[nom + '/' + texteDeCellule(valeurs[colonneCle]) + '/' + colonne] = texte;
    });
  });
  copier('Scores', scores, 'ID compte');
  copier('Etalonnage', etalonnage, 'Question');
  suivi.forEach(({ idCompte, etatSuivi }) => {
    const vues = lireVuesDuSuivi(etatSuivi);
    if (vues.length > 0) copie['Suivi/' + idCompte + '/vues'] = JSON.stringify(vues);
  });
  return copie;
}

function ecartsDeLEssaiDuRecalcul(avant, apres) {
  return Array.from(new Set(Object.keys(avant).concat(Object.keys(apres)))).filter((cle) => avant[cle] !== apres[cle]).sort();
}

function essaiRecalcul() {
  exigerEnvironnementDeTest('essaiRecalcul');
  const idFichier = lirePropriete('ID_ELO_FICTIF');
  if (!idFichier || CIBLE_RECALCUL_ESSAI.annees().length === 0) throw new Error('Lance d\'abord installerEssaiElo, puis installerEssaiRecalcul.');
  const dependances = Object.assign(dependancesDuRecalcul(CIBLE_RECALCUL_ESSAI), { exigerDroit: () => {}, tailleDuBloc: 7, dureeDeTravailMs: 0 });
  // Un essai interrompu ne doit pas bloquer le suivant.
  dependances.effacerPropriete('RECALCUL_ELO_ETAT');
  dependances.effacerPropriete('RECALCUL_ELO_TRANCHE');

  const recalculer = () => {
    const debut = Date.now();
    let appels = 0;
    let plusLongue = 0;
    let tailleDeLEtat = 0;
    const mesurees = Object.assign({}, dependances, {
      ecrireEtatDuRecalcul: (etat) => {
        tailleDeLEtat = Math.max(tailleDeLEtat, JSON.stringify(etat).length);
        dependances.ecrireEtatDuRecalcul(etat);
      },
    });
    let reponse;
    do {
      const debutDeLAppel = Date.now();
      reponse = traiterTrancheDeRecalcul({ ordre: appels === 0 ? 'lancer' : 'continuer' }, 'compte-essai', mesurees);
      plusLongue = Math.max(plusLongue, Date.now() - debutDeLAppel);
      appels += 1;
      essaiExiger(reponse.ok && appels <= APPELS_MAX_DE_L_ESSAI, 'recalcul arrêté : ' + reponse.erreur);
    } while (!reponse.termine);
    console.log(JSON.stringify({ appels, dureeMs: Date.now() - debut, appelLePlusLongMs: plusLongue, caracteresDeLEtat: tailleDeLEtat, resume: reponse.resume }));
  };

  sousVerrou(() => {
    const { empreinte, lus } = reglagesDuRecalcul(dependances);
    essaiExiger(lus.valide, 'réglages fictifs illisibles');
    const vide = creerEtatDeRecalcul(empreinte, [], maintenant(), 'compte-essai', 0);
    const { scores, etalonnage, suivi } = dependances.lireOngletsDeLaBascule();
    dependances.ecrireLaBascule(ecrituresDeLaBascule(vide, scores, etalonnage, suivi, lus.reglages, maintenant()));
    essaiExiger(Object.keys(copieDeLEssaiDuRecalcul(dependances)).length === 0, 'étape 1 : il reste des valeurs');
    console.log('1 : onglets fictifs vidés');
    passerLeJournalAuFilDeLEau(idFichier);
  });
  const filDeLEau = copieDeLEssaiDuRecalcul(dependances);
  console.log('2 : fil de l\'eau, ' + Object.keys(filDeLEau).length + ' valeurs');

  console.log('3 : recalcul par petites tranches');
  recalculer();
  const ecarts = ecartsDeLEssaiDuRecalcul(filDeLEau, copieDeLEssaiDuRecalcul(dependances));
  console.log('4 : ' + (ecarts.length === 0 ? 'identique' : 'écarts : ' + ecarts.join(', ')));

  const cle = 'elo.question.poids_entrainement';
  const ligne = trouverLigne(idFichier, 'Reglages', 'Clé', cle);
  const origine = texteDeCellule(ligne.valeurs['Valeur']);
  const avant = copieDeLEssaiDuRecalcul(dependances);
  try {
    ecrireLigne(idFichier, 'Reglages', ligne.numero, { 'Valeur': origine === '0' ? '1' : '0' });
    recalculer();
    const changes = ecartsDeLEssaiDuRecalcul(avant, copieDeLEssaiDuRecalcul(dependances)).filter((nom) => nom.startsWith('Etalonnage/'));
    essaiExiger(changes.length > 0, 'étape 5 : Etalonnage n\'a pas changé');
    essaiExiger(dependances.lirePropriete('ELO_EMPREINTE') === reglagesDuRecalcul(dependances).empreinte, 'étape 5 : empreinte inattendue');
    console.log('5 : réglage changé, réussie');
  } finally {
    ecrireLigne(idFichier, 'Reglages', ligne.numero, { 'Valeur': origine });
  }
}
