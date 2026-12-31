// Recalcul complet de l'ELO, fonctions pures : état entre deux tranches, lecture du journal, écritures de la bascule (lot-403.md § 6.2 à § 6.5).
// Aucune formule ici : tout passe par `appliquerReponseElo`. MODELE_PROPRIETE_JOURNAL, MODELE_ID_REPONSE et listerAnneesDuJournal sont dans logique/journal-regles.js.

const TAILLE_BLOC_RECALCUL = 2000;
const DUREE_TRAVAIL_PAR_TRANCHE_MS = 120000;
const INTERVALLE_SAUVEGARDE_MS = 30000;
// Limite d'une exécution Apps Script : une tranche plus ancienne a été tuée.
const DUREE_MAX_D_UNE_TRANCHE_MS = 360000;
const ATTENTE_VERROU_BASCULE_MS = 20000;
const COLONNES_LUES_DU_JOURNAL = ['ID', 'ID compte', 'Question', 'Mode', 'Résultat', 'Re-test', 'Réponses proposées'];
const ETATS_DU_RECALCUL = ['aucun', 'en_cours'];
const PHASES_DU_RECALCUL = ['lecture', 'bascule'];
const ORDRES_DE_RECALCUL = ['lancer', 'continuer'];
const PREMIERE_LIGNE_DU_JOURNAL = 2;
const SIGNATURE_ABSENTE = 'absente';

const aLaCleRecalcul = (objet, cle) => Object.prototype.hasOwnProperty.call(objet, cle);

// ---- État ----

function creerEtatDeRecalcul(empreinte, annees, lanceLe, lancePar, redemarrages) {
  return {
    v: 1,
    empreinte,
    annees: annees.slice(),
    position: { rang: 0, ligne: PREMIERE_LIGNE_DU_JOURNAL },
    finDeLaDerniereAnnee: null,
    phase: 'lecture',
    elo: creerEtatElo(),
    derniers: {},
    infosLues: {},
    lignesLues: 0,
    doublons: 0,
    lignesIllisibles: 0,
    redemarrages,
    lanceLe,
    lancePar,
  };
}

// Une année passée apparue après coup aurait dû être lue avant les autres : l'auteur décide.
function completerLesAnnees(etat, annees) {
  annees.forEach((annee) => {
    if (etat.annees.includes(annee)) return;
    if (etat.annees.length > 0 && annee < etat.annees[etat.annees.length - 1]) throw creerErreur('journal_inattendu');
    etat.annees.push(annee);
  });
}

function signatureDeLaQuestion(info) {
  return info.palier + '|' + info.plancher + '|' + (info.simplifiee ? 'oui' : 'non');
}

function signatureDansLIndex(questions, id) {
  return aLaCleRecalcul(questions, id) ? signatureDeLaQuestion(questions[id]) : SIGNATURE_ABSENTE;
}

function questionsChangees(etat, questions) {
  return Object.keys(etat.infosLues).some((id) => etat.infosLues[id] !== signatureDansLIndex(questions, id));
}

function estALaFin(etat) {
  return etat.position.rang >= etat.annees.length;
}

// ---- Lecture du journal ----

// Une valeur inattendue ne lève jamais : elle finit en réponse sans effet, comptée par le moteur.
function reponseDepuisLeJournal(ligne) {
  const resultat = texteDeCellule(ligne['Résultat']);
  const proposees = texteDeCellule(ligne['Réponses proposées']);
  return {
    idCompte: texteDeCellule(ligne['ID compte']),
    question: texteDeCellule(ligne['Question']),
    mode: texteDeCellule(ligne['Mode']),
    reTest: texteDeCellule(ligne['Re-test']) === 'oui',
    resultat: resultat === '' ? null : Number(resultat),
    reponsesProposees: /^[0-9]+$/.test(proposees) ? Number(proposees) : null,
  };
}

// → 'illisible', 'doublon' ou 'nouvelle' ; range le numéro dans `derniers`. Même règle que la synchronisation : un numéro déjà dépassé est un doublon.
function classerLigneDuJournal(derniers, ligne) {
  const idCompte = texteDeCellule(ligne['ID compte']);
  const lu = MODELE_ID_REPONSE.exec(texteDeCellule(ligne['ID']));
  if (lu === null || idCompte === '') return 'illisible';
  const cle = idCompte + '|' + lu[1];
  const numero = Number(lu[2]);
  if (aLaCleRecalcul(derniers, cle) && numero <= derniers[cle]) return 'doublon';
  derniers[cle] = numero;
  return 'nouvelle';
}

function appliquerLignesDuJournal(etat, lignes, questions, reglagesLus) {
  lignes.forEach((ligne) => {
    etat.lignesLues += 1;
    const statut = classerLigneDuJournal(etat.derniers, ligne);
    if (statut === 'illisible') etat.lignesIllisibles += 1;
    if (statut === 'doublon') etat.doublons += 1;
    if (statut !== 'nouvelle') return;
    const reponse = reponseDepuisLeJournal(ligne);
    if (!aLaCleRecalcul(etat.infosLues, reponse.question)) etat.infosLues[reponse.question] = signatureDansLIndex(questions, reponse.question);
    appliquerReponseElo(etat.elo, reponse, questions, reglagesLus);
  });
}

// La fin de l'année est retenue : d'autres réponses peuvent s'y ajouter avant la bascule.
function avancerLaPosition(etat, nombreLu, tailleDuBloc) {
  etat.position.ligne += nombreLu;
  if (nombreLu >= tailleDuBloc) return;
  etat.finDeLaDerniereAnnee = { rang: etat.position.rang, ligne: etat.position.ligne };
  etat.position = { rang: etat.position.rang + 1, ligne: PREMIERE_LIGNE_DU_JOURNAL };
}

// À la fin de la lecture, revient au bout de la dernière année lue, pour y prendre les lignes arrivées depuis.
function reprendreLaDerniereAnnee(etat) {
  if (estALaFin(etat) && etat.finDeLaDerniereAnnee !== null) etat.position = Object.assign({}, etat.finDeLaDerniereAnnee);
}

function avancementDuRecalcul(etat) {
  const { rang } = etat.position;
  const annee = etat.annees[Math.min(rang, etat.annees.length - 1)];
  return { annee: annee === undefined ? null : annee, rang, annees: etat.annees.length, lignesLues: etat.lignesLues, phase: etat.phase };
}

// ---- Bascule ----

// Lignes existantes d'un onglet, dont seules `colonnes` changent. `valeursDe(cle)` → objet, ou null : les colonnes sont vidées.
function lignesDeLaBascule(onglet, enTeteDeDepart, colonneCle, colonnes, valeursDe, cles) {
  const enTete = onglet === null ? enTeteDeDepart : onglet.enTete;
  const vides = {};
  colonnes.forEach((nom) => { vides[nom] = ''; });
  const vues = new Set();
  const entieres = [];
  (onglet === null ? [] : onglet.lignes).forEach(({ numero, valeurs }) => {
    const cle = texteDeCellule(valeurs[colonneCle]);
    // Seule la première ligne d'une même clé porte l'ELO.
    const nouvelles = (cle === '' || vues.has(cle) ? null : valeursDe(cle)) || vides;
    vues.add(cle);
    if (colonnes.every((nom) => texteDeCellule(valeurs[nom]) === nouvelles[nom])) return;
    entieres.push({ numero, valeurs: ligneSelonEnTete(enTete, Object.assign({}, valeurs, nouvelles)) });
  });
  const ajoutees = cles.filter((cle) => !vues.has(cle))
    .map((cle) => ligneSelonEnTete(enTete, Object.assign({ [colonneCle]: cle }, valeursDe(cle))));
  return { entieres, nouvelles: ajoutees };
}

function resumeDuRecalcul(etat) {
  return {
    reponses: etat.lignesLues - etat.doublons - etat.lignesIllisibles,
    internes: Object.keys(etat.elo.internes).length,
    questions: Object.keys(etat.elo.questions).length,
    doublons: etat.doublons,
    lignesIllisibles: etat.lignesIllisibles,
    redemarrages: etat.redemarrages,
    sansEffet: Object.assign({}, etat.elo.sansEffet),
  };
}

function ecrituresDeLaBascule(etat, scores, etalonnage, suivi, reglagesLus, date) {
  const { internes, questions, vues } = etat.elo;
  const lire = (objet, cle) => (aLaCleRecalcul(objet, cle) ? objet[cle] : null);
  const scoresDe = (compte) => {
    const interne = lire(internes, compte);
    return interne === null ? null : cellulesDeScores(interne, estProvisoire(interne, reglagesLus), date);
  };
  const etalonnageDe = (id) => {
    const question = lire(questions, id);
    return question === null ? null : ligneDEtalonnage(id, question, date);
  };
  const vuesDe = (compte) => Object.keys(lire(vues, compte) || {}).map(numeroDeQuestion).filter((numero) => numero !== null);
  const connus = new Set(suivi.map((entree) => entree.idCompte));
  const aCreer = Object.keys(internes).filter((compte) => !connus.has(compte))
    .map((idCompte) => ({ idCompte, numero: null, etatSuivi: etatDeDepartSuivi() }));
  return {
    scores: lignesDeLaBascule(scores, EN_TETE_SCORES, 'ID compte', COLONNES_ELO_DE_SCORES, scoresDe, Object.keys(internes)),
    etalonnage: lignesDeLaBascule(etalonnage, EN_TETE_ETALONNAGE, 'Question', EN_TETE_ETALONNAGE.slice(1), etalonnageDe, Object.keys(questions)),
    suivi: suivi.concat(aCreer).map(({ idCompte, numero, etatSuivi }) => (
      { idCompte, numero, etatSuivi: ecrireVuesDansLeSuivi(etatSuivi, vuesDe(idCompte)) }
    )),
    resume: resumeDuRecalcul(etat),
  };
}

// ---- Journal fictif de l'essai ----

// Deux années factices : elles ne se confondent avec aucun vrai fichier Journal. Mêmes lignes à chaque appel.
function journalFictifDuRecalcul() {
  const installations = [
    ['compte-essai-A', 'essaiaaaa1'], ['compte-essai-B', 'essaibbbb1'], ['compte-essai-A', 'essaiaaaa2'], ['compte-essai-C', 'essaicccc1'],
  ];
  // Le classé revient souvent : sans lui, personne ne sort de la période provisoire.
  const modes = ['classé', 'campagne', 'classé', 'pré-test', 'entraînement', 'classé', 'sprint', 'campagne', 'survie', 'jour', 'classé', 'duel', 'post-test'];
  const resultats = ['1', '0', '1', '0.5', '1'];
  const numeros = {};
  const toutes = [];
  for (let i = 0; i < 117; i++) {
    const [compte, installation] = installations[Math.floor(i / 4) % installations.length];
    numeros[installation] = (numeros[installation] || 0) + 1;
    toutes.push({
      'ID': installation + '-' + String(numeros[installation]).padStart(6, '0'),
      'ID compte': compte,
      'Question': idDeQuestion(1 + (i * 5 + Math.floor(i / 12)) % 12),
      'Mode': modes[i % modes.length],
      'Partie': 'pessai0403',
      'Résultat': resultats[(i * 3 + Math.floor(i / 7)) % resultats.length],
      'Réponse donnée': 'Réponse fictive',
      'Re-test': i % 11 === 10 ? 'oui' : 'non',
      // Une réponse reçue avant l'ajout de la colonne.
      'Réponses proposées': i === 13 ? '' : String(2 + i % 4),
    });
  }
  // Trois lignes écrites deux fois, comme après une exécution tuée ; la dernière passe d'une année à l'autre.
  [100, 57, 20].forEach((rang) => toutes.splice(rang + 6, 0, Object.assign({}, toutes[rang])));
  return [{ annee: 2001, lignes: toutes.slice(0, 61) }, { annee: 2002, lignes: toutes.slice(61) }];
}

if (typeof module !== 'undefined') {
  module.exports = {
    TAILLE_BLOC_RECALCUL,
    DUREE_TRAVAIL_PAR_TRANCHE_MS,
    INTERVALLE_SAUVEGARDE_MS,
    DUREE_MAX_D_UNE_TRANCHE_MS,
    ATTENTE_VERROU_BASCULE_MS,
    COLONNES_LUES_DU_JOURNAL,
    ETATS_DU_RECALCUL,
    PHASES_DU_RECALCUL,
    ORDRES_DE_RECALCUL,
    creerEtatDeRecalcul,
    completerLesAnnees,
    signatureDeLaQuestion,
    questionsChangees,
    estALaFin,
    reponseDepuisLeJournal,
    classerLigneDuJournal,
    appliquerLignesDuJournal,
    avancerLaPosition,
    reprendreLaDerniereAnnee,
    avancementDuRecalcul,
    ecrituresDeLaBascule,
    resumeDuRecalcul,
    journalFictifDuRecalcul,
  };
}
