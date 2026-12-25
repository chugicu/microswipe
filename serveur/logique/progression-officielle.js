// Fonctions pures de la progression officielle : parties reconstituées depuis les réponses, lignes de Progression, étoiles, rencontres (lot-310.md § 6.2 à § 6.4).

const EN_TETE_PROGRESSION = ['ID compte', 'Niveau', 'Étoiles', 'Meilleur score', 'Tentatives', 'Réussites', 'Dernière réussite'];
// Seule déclaration de cet en-tête dans le serveur : le lot 402 la reprend.
const EN_TETE_SCORES = ['ID compte', 'ELO', 'Provisoire', 'Réponses comptées', 'Étoiles', 'Records', 'Calculé le'];
const CLE_PARTIES_DU_SUIVI = 'parties';
const CLE_RENCONTRES_DU_SUIVI = 'rencontres';
const PARTIES_EN_COURS_MAX = 30;
const MODES_DE_LA_PROGRESSION = ['campagne'];
// Même liste que MODES_DU_BESTIAIRE du téléphone (lot 210) : si l'une change, l'autre suit.
const MODES_DES_RENCONTRES = ['campagne'];
// Même valeur que TOLERANCE_SCORE du téléphone (lot 201) : si l'une change, l'autre suit.
const TOLERANCE_DU_SCORE = 0.000000001;
const RAISONS_DE_RECALCUL_PROGRESSION = [
  'regles_illisibles', 'niveau_inconnu', 'type_inattendu', 'progression_illisible', 'etat_illisible', 'ecriture_interrompue',
];
[
  EN_TETE_PROGRESSION, EN_TETE_SCORES, MODES_DE_LA_PROGRESSION, MODES_DES_RENCONTRES, RAISONS_DE_RECALCUL_PROGRESSION,
].forEach((liste) => Object.freeze(liste));

const MOTIF_RENCONTRE = /^([1-9][0-9]{0,5}):([1-9][0-9]{0,3})$/;
const MOTIF_DATE_DE_REUSSITE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

// ---- Calculs d'une partie : mêmes règles que client/jeu/moteur/partie.js (un test compare les deux) ----

function etoilesDuScore(score, seuils) {
  if (seuils === null) return 0;
  return seuils.filter((seuil) => score * 100 >= seuil - TOLERANCE_DU_SCORE).length;
}

function partieReussie(score, seuil) {
  return score * 100 >= seuil - TOLERANCE_DU_SCORE;
}

// L'ordre d'addition compte : c'est celui du jeu, pour tomber sur le même nombre que le téléphone.
function scoreDeLaPartie(resultats, attendues) {
  return resultats.reduce((total, resultat) => total + resultat, 0) / attendues;
}

// ---- Règles lues dans le fichier Contenu ----

// Même règle que le seuil de lireReglesDuBoss du téléphone (lot 203).
function seuilDuBossLisible(cellule) {
  const texte = texteDeCellule(cellule);
  if (!/^[0-9]+$/.test(texte)) return null;
  const entier = Number(texte);
  return entier >= 1 && entier <= 100 ? entier : null;
}

function seuilsOuNull(reglages) {
  try {
    return verifierSeuilsEtoiles(construireReglages({ reglages }));
  } catch (erreur) {
    return null;
  }
}

// `reglages`, `niveaux`, `mondes` : onglets tels que les rend lireOnglet, archivés compris.
function lireReglesDeProgression({ reglages, niveaux, mondes }) {
  const parMonde = new Map();
  for (const { valeurs } of lignesIdentifiees(mondes)) {
    const id = celluleDuFiltre(valeurs, 'ID');
    if (parMonde.has(id)) continue;
    parMonde.set(id, {
      seuilDuBoss: seuilDuBossLisible(celluleDuFiltre(valeurs, 'Seuil du boss')),
      retenu: !estArchivee(valeurs) && celluleDuFiltre(valeurs, 'Visible') === VISIBLE_OUI,
    });
  }
  const parNiveau = new Map();
  for (const { valeurs } of lignesIdentifiees(niveaux)) {
    const id = celluleDuFiltre(valeurs, 'ID');
    if (parNiveau.has(id)) continue;
    const type = celluleDuFiltre(valeurs, 'Type');
    const idMonde = celluleDuFiltre(valeurs, 'Monde');
    const monde = parMonde.get(idMonde) || { seuilDuBoss: null, retenu: false };
    const archive = estArchivee(valeurs);
    parNiveau.set(id, {
      type, monde: idMonde, archive, seuilDuBoss: monde.seuilDuBoss, compte: !archive && type !== 'boss' && monde.retenu,
    });
  }
  return { seuils: seuilsOuNull(reglages), niveaux: parNiveau };
}

function regleDeLaPartie(regles, niveau) {
  const n = regles.niveaux.get(niveau);
  if (n === undefined) return { erreur: 'niveau_inconnu' };
  if (n.type === 'boss') {
    return n.seuilDuBoss === null ? { erreur: 'regles_illisibles' } : { seuils: null, seuilDeReussite: n.seuilDuBoss };
  }
  if (n.type === 'normal' || n.type === 'révélation') {
    return regles.seuils === null ? { erreur: 'regles_illisibles' } : { seuils: regles.seuils, seuilDeReussite: regles.seuils[0] };
  }
  return { erreur: 'type_inattendu' };
}

// ---- Lignes de Progression ----

// Une ligne ne baisse jamais : même règle qu'appliquerFinDePartie du téléphone (lot 208).
function appliquerPartieTerminee(ligne, terminee, compte) {
  const base = ligne || {
    compte, niveau: terminee.niveau, etoiles: 0, meilleurScore: 0, tentatives: 0, reussites: 0, derniereReussite: '',
  };
  const nouvelle = Object.assign({}, base, {
    tentatives: base.tentatives + 1,
    meilleurScore: Math.max(base.meilleurScore, terminee.score),
    etoiles: Math.max(base.etoiles, terminee.etoiles),
  });
  if (terminee.reussi) {
    nouvelle.reussites = base.reussites + 1;
    nouvelle.derniereReussite = terminee.date > base.derniereReussite ? terminee.date : base.derniereReussite;
  }
  return nouvelle;
}

// Comptées comme sur la carte du téléphone.
function totalDesEtoiles(lignes, regles) {
  let total = 0;
  for (const ligne of lignes) {
    const niveau = regles.niveaux.get(ligne.niveau);
    if (niveau !== undefined && niveau.compte) total += ligne.etoiles;
  }
  return total;
}

function entierDeCellule(cellule, max) {
  const texte = texteDeCellule(cellule);
  if (!/^[0-9]+$/.test(texte)) return null;
  const entier = Number(texte);
  return Number.isSafeInteger(entier) && entier <= max ? entier : null;
}

function celluleVersLigne(cellules) {
  const compte = texteDeCellule(cellules['ID compte']);
  const niveau = texteDeCellule(cellules['Niveau']);
  const etoiles = entierDeCellule(cellules['Étoiles'], 3);
  const tentatives = entierDeCellule(cellules['Tentatives'], Infinity);
  const reussites = entierDeCellule(cellules['Réussites'], Infinity);
  const texteDuScore = texteDeCellule(cellules['Meilleur score']);
  const meilleurScore = texteDuScore === '' ? NaN : Number(texteDuScore);
  const derniereReussite = texteDeCellule(cellules['Dernière réussite']);
  if (compte === '' || niveau === '' || etoiles === null || tentatives === null || reussites === null) return null;
  if (!(meilleurScore >= 0 && meilleurScore <= 1)) return null;
  if (derniereReussite !== '' && !MOTIF_DATE_DE_REUSSITE.test(derniereReussite)) return null;
  return { compte, niveau, etoiles, meilleurScore, tentatives, reussites, derniereReussite };
}

function ligneVersCellules(ligne) {
  return [
    ligne.compte, ligne.niveau, String(ligne.etoiles), String(ligne.meilleurScore), String(ligne.tentatives),
    String(ligne.reussites), ligne.derniereReussite,
  ];
}

// ---- Rencontres ----

function numeroDeLIdentifiant(id) {
  return parseInt(id.slice(id.indexOf('-') + 1), 10);
}

function encoderRencontre(question, niveau) {
  return numeroDeLIdentifiant(question) + ':' + numeroDeLIdentifiant(niveau);
}

function decoderRencontre(texte) {
  const trouve = typeof texte === 'string' ? texte.match(MOTIF_RENCONTRE) : null;
  if (trouve === null) return null;
  return { question: 'Q-' + trouve[1].padStart(6, '0'), niveau: 'NIV-' + trouve[2].padStart(4, '0') };
}

// ---- Avancer la progression ----

function estPartieCommencee(p) {
  return p !== null && typeof p === 'object' && !Array.isArray(p)
    && typeof p.partie === 'string' && p.partie !== '' && typeof p.niveau === 'string' && p.niveau !== ''
    && Number.isInteger(p.attendues) && p.attendues >= 1 && typeof p.date === 'string'
    && Array.isArray(p.resultats)
    && p.resultats.every((r) => Array.isArray(r) && r.length === 2 && Number.isInteger(r[0]) && typeof r[1] === 'number' && r[1] >= 0 && r[1] <= 1);
}

function lireEtatDeProgression(etatSuivi) {
  const cle = (nom) => (Object.prototype.hasOwnProperty.call(etatSuivi, nom) ? etatSuivi[nom] : []);
  const parties = cle(CLE_PARTIES_DU_SUIVI);
  const rencontres = cle(CLE_RENCONTRES_DU_SUIVI);
  const lisible = Array.isArray(parties) && parties.every(estPartieCommencee)
    && Array.isArray(rencontres) && rencontres.every((r) => decoderRencontre(r) !== null);
  if (!lisible) throw creerErreur('etat_illisible');
  return { parties: parties.slice(), rencontres: rencontres.slice() };
}

// `regles` : l'objet de lireReglesDeProgression, ou une fonction appelée seulement à la première partie terminée.
// Tout se décide réponse par réponse : le résultat ne dépend pas du découpage en paquets.
function avancerProgression({ etat, reponses, regles }) {
  let parties = etat.parties.slice();
  const rencontres = new Set(etat.rencontres);
  const terminees = [];
  const anomalies = [];
  let lues = typeof regles === 'function' ? null : regles;
  for (const reponse of reponses) {
    if (MODES_DES_RENCONTRES.includes(reponse.mode)) rencontres.add(encoderRencontre(reponse.question, reponse.niveau));
    if (!MODES_DE_LA_PROGRESSION.includes(reponse.mode) || reponse.reTest) continue;

    const avant = parties.find((p) => p.partie === reponse.partie)
      || { partie: reponse.partie, niveau: reponse.niveau, attendues: reponse.questionsDeLaPartie, resultats: [], date: '' };
    if (avant.niveau !== reponse.niveau) {
      anomalies.push({ partie: reponse.partie, raison: 'partie_incoherente' });
      continue;
    }
    const numero = numeroDeLIdentifiant(reponse.question);
    const courante = Object.assign({}, avant);
    if (!avant.resultats.some((r) => r[0] === numero)) courante.resultats = avant.resultats.concat([[numero, reponse.resultat]]);
    if (reponse.dateTelephone > avant.date) courante.date = reponse.dateTelephone;
    parties = parties.filter((p) => p !== avant);

    if (courante.resultats.length < courante.attendues) {
      parties.push(courante);
      if (parties.length > PARTIES_EN_COURS_MAX) parties.shift();
      continue;
    }
    if (lues === null) lues = regles();
    const regle = regleDeLaPartie(lues, courante.niveau);
    if (regle.erreur !== undefined) {
      anomalies.push({ partie: courante.partie, raison: regle.erreur });
      continue;
    }
    const score = scoreDeLaPartie(courante.resultats.map((r) => r[1]), courante.attendues);
    terminees.push({
      niveau: courante.niveau,
      score,
      etoiles: etoilesDuScore(score, regle.seuils),
      reussi: partieReussie(score, regle.seuilDeReussite),
      date: courante.date,
    });
  }
  return { etat: { parties, rencontres: Array.from(rencontres) }, terminees, anomalies };
}

// ---- Rejouer le journal (lancé par tranches au lot 411 ; ici, seulement par les tests) ----

function elementDeLaLigneDuJournal(ligne) {
  const attendues = texteDeCellule(ligne['Questions de la partie']);
  return {
    question: texteDeCellule(ligne['Question']),
    mode: texteDeCellule(ligne['Mode']),
    niveau: texteDeCellule(ligne['Niveau']),
    partie: texteDeCellule(ligne['Partie']),
    questionsDeLaPartie: attendues === '' ? null : Number(attendues),
    resultat: Number(ligne['Résultat']),
    reTest: texteDeCellule(ligne['Re-test']) === 'oui',
    dateTelephone: texteDeCellule(ligne['Date du téléphone']),
  };
}

function rejouerJournal(lignesDuJournal, regles) {
  const vus = new Set();
  const parCompte = new Map();
  for (const ligne of lignesDuJournal) {
    const id = texteDeCellule(ligne['ID']);
    if (vus.has(id)) continue;
    vus.add(id);
    const compte = texteDeCellule(ligne['ID compte']);
    if (!parCompte.has(compte)) parCompte.set(compte, []);
    parCompte.get(compte).push(elementDeLaLigneDuJournal(ligne));
  }
  const resultat = new Map();
  parCompte.forEach((reponses, compte) => {
    const { etat, terminees, anomalies } = avancerProgression({ etat: { parties: [], rencontres: [] }, reponses, regles });
    const lignes = new Map();
    terminees.forEach((t) => lignes.set(t.niveau, appliquerPartieTerminee(lignes.get(t.niveau) || null, t, compte)));
    resultat.set(compte, { lignes, parties: etat.parties, rencontres: etat.rencontres, anomalies });
  });
  return resultat;
}

if (typeof module !== 'undefined') {
  module.exports = {
    EN_TETE_PROGRESSION,
    EN_TETE_SCORES,
    CLE_PARTIES_DU_SUIVI,
    CLE_RENCONTRES_DU_SUIVI,
    PARTIES_EN_COURS_MAX,
    MODES_DE_LA_PROGRESSION,
    MODES_DES_RENCONTRES,
    TOLERANCE_DU_SCORE,
    RAISONS_DE_RECALCUL_PROGRESSION,
    etoilesDuScore,
    partieReussie,
    scoreDeLaPartie,
    seuilDuBossLisible,
    lireReglesDeProgression,
    regleDeLaPartie,
    appliquerPartieTerminee,
    totalDesEtoiles,
    celluleVersLigne,
    ligneVersCellules,
    encoderRencontre,
    decoderRencontre,
    lireEtatDeProgression,
    avancerProgression,
    rejouerJournal,
  };
}
