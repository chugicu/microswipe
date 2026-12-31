// Moteur ELO en fonctions pures : réglages, formule, effet d'une réponse, rejeu (lot-401.md). Seule formule d'ELO de l'appli.
// Le fichier se suffit à lui-même (aucun nom d'un autre fichier du serveur) : il est copié pour le téléphone et chargé seul par la simulation.
// Toute correction se fait ici, puis se recopie entre les deux lignes repères de client/elo/moteur.js (un test compare).

// >>> moteur ELO : début du corps commun
const CLES_REGLAGES_ELO = [
  'elo.interne.depart',
  'elo.interne.k',
  'elo.interne.provisoire',
  'elo.question.k',
  'elo.question.poids_entrainement',
  'elo.paliers',
  'elo.planchers',
];
const ECHELLE_ELO = 400;
const BASE_ELO = 10;
const DECIMALES_ELO = 2;
const DECIMALES_RESULTAT_ELO = 6;
const DECIMALES_TAUX_ELO = 4;
const REPONSES_PROPOSEES_MIN = 2;
const VALEUR_OUI_ELO = 'oui';
const DEFAUTS_REGLAGE_ELO = ['absente', 'illisible'];
const MOTIFS_SANS_EFFET_ELO = [
  'mode_inconnu', 'question_inconnue', 'palier_illisible', 'plancher_illisible', 'hasard_inconnu', 'resultat_illisible',
];

// Tout mode de jeu a sa ligne ici ; un mode absent n'a aucun effet.
// interne : l'ELO de l'interne bouge ; question : poids de l'étalonnage ; vue : la question devient « déjà vue ».
const EFFETS_ELO_PAR_MODE = {
  'classé': { interne: true, question: 'plein', vue: true },
  'campagne': { interne: false, question: 'plein', vue: true },
  'entraînement': { interne: false, question: 'entrainement', vue: true },
  'sprint': { interne: false, question: 'aucun', vue: true },
  'survie': { interne: false, question: 'aucun', vue: true },
  'jour': { interne: false, question: 'aucun', vue: true },
  'duel': { interne: false, question: 'aucun', vue: true },
  'pré-test': { interne: true, question: 'aucun', vue: false },
  'post-test': { interne: false, question: 'aucun', vue: false },
};

// ---- Lecture des réglages ----

function decouperListeElo(texte) {
  if (typeof texte !== 'string') return [];
  return texte.split(';').map((partie) => partie.trim()).filter((partie) => partie !== '');
}

function lireNombreElo(texte) {
  if (typeof texte !== 'string' || !/^[0-9]+(\.[0-9]+)?$/.test(texte.trim())) return null;
  return Number(texte.trim());
}

function lireEntierElo(texte) {
  if (typeof texte !== 'string' || !/^[0-9]+$/.test(texte.trim())) return null;
  return Number(texte.trim());
}

function lireTranchesElo(texte) {
  const tranches = [];
  for (const partie of decouperListeElo(texte)) {
    const [debut, valeur, ...reste] = partie.split(':');
    const depuis = lireEntierElo(debut);
    const k = lireNombreElo(valeur);
    if (reste.length > 0 || depuis === null || k === null) return null;
    if (tranches.length === 0) {
      if (depuis !== 0) return null;
    } else {
      const precedente = tranches[tranches.length - 1];
      if (depuis <= precedente.depuis || k > precedente.k) return null;
    }
    tranches.push({ depuis, k });
  }
  return tranches.length === 0 ? null : tranches;
}

function lireListeNommeeElo(texte) {
  if (typeof texte !== 'string') return null;
  const liste = {};
  for (const partie of decouperListeElo(texte)) {
    const [debut, fin, ...reste] = partie.split(':');
    const nom = debut.trim();
    const valeur = lireNombreElo(fin);
    if (reste.length > 0 || nom === '' || valeur === null) return null;
    if (Object.prototype.hasOwnProperty.call(liste, nom)) return null;
    liste[nom] = valeur;
  }
  return liste;
}

// Aucune valeur de secours : un seul défaut suffit pour que rien ne soit calculable.
function lireReglagesElo(reglages) {
  const [absente, illisible] = DEFAUTS_REGLAGE_ELO;
  const lecteurs = {
    'elo.interne.depart': ['depart', lireNombreElo],
    'elo.interne.k': ['kInterne', lireTranchesElo],
    'elo.interne.provisoire': ['provisoire', lireEntierElo],
    'elo.question.k': ['kQuestion', lireTranchesElo],
    'elo.question.poids_entrainement': ['poidsEntrainement', (texte) => {
      const poids = lireNombreElo(texte);
      return poids === null || poids > 1 ? null : poids;
    }],
    'elo.paliers': ['paliers', (texte) => {
      const paliers = lireListeNommeeElo(texte);
      return paliers === null || Object.keys(paliers).length === 0 ? null : paliers;
    }],
    'elo.planchers': ['planchers', lireListeNommeeElo],
  };
  const lus = {};
  const defauts = [];
  const estObjet = reglages !== null && typeof reglages === 'object';
  CLES_REGLAGES_ELO.forEach((cle) => {
    if (!estObjet || !Object.prototype.hasOwnProperty.call(reglages, cle)) {
      defauts.push({ cle, defaut: absente });
      return;
    }
    const [champ, lire] = lecteurs[cle];
    const valeur = lire(reglages[cle]);
    if (valeur === null) defauts.push({ cle, defaut: illisible });
    else lus[champ] = valeur;
  });
  return defauts.length > 0 ? { valide: false, defauts } : { valide: true, reglages: lus };
}

function empreinteDesReglagesElo(reglages) {
  const estObjet = reglages !== null && typeof reglages === 'object';
  return JSON.stringify(CLES_REGLAGES_ELO.map((cle) => {
    if (!estObjet || !Object.prototype.hasOwnProperty.call(reglages, cle)) return null;
    const valeur = reglages[cle];
    return typeof valeur === 'string' ? valeur.trim() : null;
  }));
}

// ---- Calculs élémentaires ----

function arrondirElo(x) {
  const facteur = Number('1e' + DECIMALES_ELO);
  return Math.round(x * facteur) / facteur;
}

function normaliserResultatElo(x) {
  if (typeof x !== 'number' || !(x >= 0 && x <= 1)) return null;
  const facteur = Number('1e' + DECIMALES_RESULTAT_ELO);
  return Math.round(x * facteur) / facteur;
}

function chanceAuHasard(reponsesProposees) {
  return Number.isInteger(reponsesProposees) && reponsesProposees >= REPONSES_PROPOSEES_MIN ? 1 / reponsesProposees : null;
}

function probabiliteDeReussite(eloInterne, eloQuestion, c) {
  return c + (1 - c) / (1 + Math.pow(BASE_ELO, (eloQuestion - eloInterne) / ECHELLE_ELO));
}

function kDeLaTranche(tranches, nombre) {
  let k = tranches[0].k;
  tranches.forEach((tranche) => {
    if (tranche.depuis <= nombre) k = tranche.k;
  });
  return k;
}

function estProvisoire(etatInterne, reglagesLus) {
  return etatInterne.reponsesComptees < reglagesLus.provisoire;
}

function creerEtatInterneElo(reglagesLus) {
  return { elo: reglagesLus.depart, reponsesComptees: 0 };
}

function infoQuestionElo(ligne) {
  const cellule = (nom) => (ligne[nom] === null || ligne[nom] === undefined ? '' : String(ligne[nom]).trim());
  return { palier: cellule('Palier'), plancher: cellule('Plancher'), simplifiee: cellule('Simplifiée') === VALEUR_OUI_ELO };
}

function indexerQuestionsElo(lignes) {
  const index = {};
  lignes.forEach((ligne) => {
    const id = ligne['ID'] === null || ligne['ID'] === undefined ? '' : String(ligne['ID']).trim();
    if (id === '' || Object.prototype.hasOwnProperty.call(index, id)) return;
    index[id] = infoQuestionElo(ligne);
  });
  return index;
}

function departDeLaQuestion(info, reglagesLus) {
  const { paliers, planchers } = reglagesLus;
  if (!Object.prototype.hasOwnProperty.call(paliers, info.palier)) return { motif: 'palier_illisible' };
  if (info.plancher !== '' && !Object.prototype.hasOwnProperty.call(planchers, info.plancher)) return { motif: 'plancher_illisible' };
  const plancher = info.plancher === '' ? null : planchers[info.plancher];
  const palier = paliers[info.palier];
  return { motif: null, depart: plancher !== null && plancher > palier ? plancher : palier, plancher };
}

// Une question simplifiée garde toujours l'ELO de son palier, même si un état existe pour elle.
function eloCourantDeLaQuestion(etatQuestion, info, depart) {
  if (etatQuestion === null || etatQuestion === undefined || info.simplifiee) return depart.depart;
  return depart.plancher !== null && depart.plancher > etatQuestion.elo ? depart.plancher : etatQuestion.elo;
}

// ---- Effet d'une réponse ----

// Ne modifie rien. L'interne et la question partent tous deux de leur ELO d'avant la réponse.
function calculerEffetElo(entree, reglagesLus) {
  const { mode, reTest, resultat, reponsesProposees, interne, question, info, dejaVue } = entree;
  const sansEffet = (motif, vue) => ({ motif, probabilite: null, interneBouge: false, questionEtalonnee: false, interne, question, vue });

  if (reTest === true) return sansEffet(null, dejaVue);
  if (!Object.prototype.hasOwnProperty.call(EFFETS_ELO_PAR_MODE, mode)) return sansEffet('mode_inconnu', dejaVue);
  const effets = EFFETS_ELO_PAR_MODE[mode];
  const vue = dejaVue || effets.vue;
  if (!effets.interne && effets.question === 'aucun') return sansEffet(null, vue);
  if (info === null || info === undefined) return sansEffet('question_inconnue', vue);

  let poids = 0;
  if (effets.question === 'plein') poids = 1;
  else if (effets.question === 'entrainement') poids = reglagesLus.poidsEntrainement;
  const etalonnable = poids > 0 && !dejaVue && !info.simplifiee && !estProvisoire(interne, reglagesLus);
  if (!effets.interne && !etalonnable) return sansEffet(null, vue);

  const depart = departDeLaQuestion(info, reglagesLus);
  if (depart.motif !== null) return sansEffet(depart.motif, vue);
  const c = chanceAuHasard(reponsesProposees);
  if (c === null) return sansEffet('hasard_inconnu', vue);
  const r = normaliserResultatElo(resultat);
  if (r === null) return sansEffet('resultat_illisible', vue);

  const eloQuestion = eloCourantDeLaQuestion(question, info, depart);
  const probabilite = probabiliteDeReussite(interne.elo, eloQuestion, c);
  const ecart = r - probabilite;
  const effet = { motif: null, probabilite, interneBouge: effets.interne, questionEtalonnee: etalonnable, interne, question, vue };

  if (effets.interne) {
    effet.interne = {
      elo: arrondirElo(interne.elo + kDeLaTranche(reglagesLus.kInterne, interne.reponsesComptees) * ecart),
      reponsesComptees: interne.reponsesComptees + 1,
    };
  }
  if (etalonnable) {
    const jamais = question === null || question === undefined;
    const n = jamais ? 0 : question.reponsesComptees;
    const taux = jamais ? 0 : question.tauxDeReussite;
    const elo = arrondirElo(eloQuestion - kDeLaTranche(reglagesLus.kQuestion, n) * poids * ecart);
    const facteur = Number('1e' + DECIMALES_TAUX_ELO);
    effet.question = {
      elo: depart.plancher !== null && depart.plancher > elo ? depart.plancher : elo,
      reponsesComptees: n + 1,
      tauxDeReussite: Math.round((taux * n + r) / (n + 1) * facteur) / facteur,
    };
  }
  return effet;
}

// ---- État en mémoire et rejeu ----

// Un objet JSON simple : il s'enregistre entre deux tranches d'un recalcul et reprend à l'identique.
function creerEtatElo() {
  return { v: 1, internes: {}, questions: {}, vues: {}, sansEffet: {} };
}

// Seule fonction qui modifie un paramètre (`etat`) : recopier l'état à chaque réponse serait trop lent.
function appliquerReponseElo(etat, reponse, questions, reglagesLus) {
  const lire = (objet, cle) => (Object.prototype.hasOwnProperty.call(objet, cle) ? objet[cle] : null);
  const { idCompte, question } = reponse;
  if (lire(etat.internes, idCompte) === null) etat.internes[idCompte] = creerEtatInterneElo(reglagesLus);
  const vuesDuCompte = lire(etat.vues, idCompte);
  const dejaVue = vuesDuCompte !== null && Object.prototype.hasOwnProperty.call(vuesDuCompte, question);
  const effet = calculerEffetElo({
    mode: reponse.mode,
    reTest: reponse.reTest,
    resultat: reponse.resultat,
    reponsesProposees: reponse.reponsesProposees,
    interne: etat.internes[idCompte],
    question: lire(etat.questions, question),
    info: lire(questions, question),
    dejaVue,
  }, reglagesLus);
  if (effet.interneBouge) etat.internes[idCompte] = effet.interne;
  if (effet.questionEtalonnee) etat.questions[question] = effet.question;
  if (effet.vue && !dejaVue) {
    if (vuesDuCompte === null) etat.vues[idCompte] = {};
    etat.vues[idCompte][question] = true;
  }
  if (effet.motif !== null) etat.sansEffet[effet.motif] = (lire(etat.sansEffet, effet.motif) || 0) + 1;
  return effet;
}

// L'ordre du tableau fait le résultat ; l'ordre de référence est celui du journal.
function rejouerReponsesElo(reponses, questions, reglages) {
  const lus = lireReglagesElo(reglages);
  if (!lus.valide) return { valide: false, defauts: lus.defauts };
  const etat = creerEtatElo();
  reponses.forEach((reponse) => appliquerReponseElo(etat, reponse, questions, lus.reglages));
  return { valide: true, etat };
}

// <<< moteur ELO : fin du corps commun

if (typeof module !== 'undefined') {
  module.exports = {
    CLES_REGLAGES_ELO,
    ECHELLE_ELO,
    BASE_ELO,
    DECIMALES_ELO,
    DECIMALES_RESULTAT_ELO,
    DECIMALES_TAUX_ELO,
    REPONSES_PROPOSEES_MIN,
    VALEUR_OUI_ELO,
    DEFAUTS_REGLAGE_ELO,
    MOTIFS_SANS_EFFET_ELO,
    EFFETS_ELO_PAR_MODE,
    decouperListeElo,
    lireNombreElo,
    lireEntierElo,
    lireTranchesElo,
    lireListeNommeeElo,
    lireReglagesElo,
    empreinteDesReglagesElo,
    arrondirElo,
    normaliserResultatElo,
    chanceAuHasard,
    probabiliteDeReussite,
    kDeLaTranche,
    estProvisoire,
    creerEtatInterneElo,
    infoQuestionElo,
    indexerQuestionsElo,
    departDeLaQuestion,
    eloCourantDeLaQuestion,
    calculerEffetElo,
    creerEtatElo,
    appliquerReponseElo,
    rejouerReponsesElo,
  };
}
