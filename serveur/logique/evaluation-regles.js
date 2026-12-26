// Règles pures du pré-test et du post-test : dates, choix des questions et bilan (lot-313.md § 6.3 et § 6.5). Ni service Google ni lecture de l'heure.

const MOTIF_JOUR_DE_L_ANNEE = /^(\d{2})-(\d{2})$/;
const MS_PAR_JOUR_D_EVALUATION = 86400000;
const DELAI_MAX_EN_JOURS = 366;
// Année non bissextile : une date de réglage revient tous les ans, donc le 29 février est refusé.
const ANNEE_DE_CONTROLE = 2001;

// Guadeloupe = UTC − 4 h toute l'année.
function jourEnGuadeloupe(iso) {
  return new Date(Date.parse(iso) - 4 * 3600 * 1000).toISOString().slice(0, 10);
}

function jourDeLAnneeValide(texte) {
  const m = MOTIF_JOUR_DE_L_ANNEE.exec(texte);
  if (!m) return false;
  const mois = Number(m[1]);
  const jour = Number(m[2]);
  const date = new Date(Date.UTC(ANNEE_DE_CONTROLE, mois - 1, jour));
  return date.getUTCMonth() === mois - 1 && date.getUTCDate() === jour;
}

function listeDeJours(texte) {
  if (typeof texte !== 'string') return null;
  const jours = lireListe(texte);
  return jours.length > 0 && jours.every(jourDeLAnneeValide) ? jours : null;
}

// Objet clé → texte ; null si une règle du § 6.2 n'est pas tenue. Aucune valeur de secours.
function lireReglagesDeLEvaluation(reglages) {
  const lire = (cle) => (reglages && Object.prototype.hasOwnProperty.call(reglages, cle) ? reglages[cle] : undefined);
  const ouvertures = listeDeJours(lire('evaluation.post_test.ouvertures'));
  const clotures = listeDeJours(lire('evaluation.post_test.clotures'));
  const delai = lire('evaluation.post_test.delai_min_jours');
  if (ouvertures === null || clotures === null || ouvertures.length !== clotures.length) return null;
  if (typeof delai !== 'string' || !/^[0-9]+$/.test(delai) || Number(delai) > DELAI_MAX_EN_JOURS) return null;
  for (let i = 0; i < ouvertures.length; i++) {
    // Format MM-JJ : la comparaison des textes suit l'ordre des jours.
    if (!(clotures[i] > ouvertures[i])) return null;
    if (i + 1 < ouvertures.length && !(ouvertures[i + 1] > clotures[i])) return null;
  }
  return {
    fenetres: ouvertures.map((ouverture, i) => ({ ouverture, cloture: clotures[i] })),
    delaiMinJours: Number(delai),
  };
}

// La première ouverture strictement après `jour`, cette année ou la suivante.
function fenetreSuivante(jour, fenetres) {
  const annee = Number(jour.slice(0, 4));
  for (const a of [annee, annee + 1]) {
    for (const f of fenetres) {
      const ouverture = a + '-' + f.ouverture;
      if (ouverture > jour) return { ouverture, cloture: a + '-' + f.cloture };
    }
  }
  return null;
}

// `reglages` : ceux de lireReglagesDeLEvaluation. Une échéance, ou deux si le pré-test est trop proche de la première.
function echeancesDuPostTest(jourDuPreTest, reglages) {
  const premiere = fenetreSuivante(jourDuPreTest, reglages.fenetres);
  const ecart = Math.round((Date.parse(premiere.ouverture) - Date.parse(jourDuPreTest)) / MS_PAR_JOUR_D_EVALUATION);
  if (ecart >= reglages.delaiMinJours) return [premiere];
  return [premiere, fenetreSuivante(premiere.ouverture, reglages.fenetres)];
}

function postTestDu({ jourDuPreTest, jourDuDernierPostTest, aujourdhui, reglages }) {
  const dues = echeancesDuPostTest(jourDuPreTest, reglages).filter((e) => (
    e.ouverture <= aujourdhui && (!jourDuDernierPostTest || jourDuDernierPostTest < e.ouverture)
  ));
  if (dues.length === 0) return null;
  const recente = dues[dues.length - 1];
  return { ouverture: recente.ouverture, cloture: recente.cloture, bloquant: dues.some((e) => aujourdhui > e.cloture) };
}

// ---- Choix des questions ----

function testDuSuiviValide(t) {
  return t !== null && typeof t === 'object' && !Array.isArray(t)
    && typeof t.partie === 'string' && typeof t.niveau === 'string' && typeof t.recuLe === 'string'
    && Array.isArray(t.questions) && Array.isArray(t.resultats) && t.questions.length === t.resultats.length;
}

function lireEvaluationsDuSuivi(etat) {
  if (!etat || etat.evaluations === undefined) return { pre: null, posts: [] };
  const e = etat.evaluations;
  const valide = e !== null && typeof e === 'object' && !Array.isArray(e)
    && (e.pre === null || testDuSuiviValide(e.pre))
    && Array.isArray(e.posts) && e.posts.every(testDuSuiviValide);
  if (!valide) throw creerErreur('suivi_illisible');
  return { pre: e.pre, posts: e.posts };
}

function lignesEnServiceDuTest(lignes) {
  return lignes.filter((l) => celluleDuFiltre(l.valeurs, 'ID') !== '' && !estArchivee(l.valeurs));
}

// La seule ligne non archivée de Type « test » ; plusieurs : aucune n'est choisie.
function niveauDuPreTest(niveaux) {
  const tests = lignesEnServiceDuTest(niveaux).filter((l) => celluleDuFiltre(l.valeurs, 'Type') === 'test');
  if (tests.length === 1) return { niveau: tests[0].valeurs, motif: null };
  return { niveau: null, motif: tests.length === 0 ? 'aucun_test' : 'plusieurs_tests' };
}

function idsDuNiveau(composition, idNiveau) {
  const ordre = (l) => {
    const t = celluleDuFiltre(l.valeurs, 'Ordre');
    return /^[0-9]+$/.test(t) ? Number(t) : Infinity;
  };
  const lignes = lignesEnServiceDuTest(composition)
    .filter((l) => celluleDuFiltre(l.valeurs, 'Niveau') === idNiveau)
    .map((l, rang) => ({ ordre: ordre(l), rang, question: celluleDuFiltre(l.valeurs, 'Question') }))
    .sort((a, b) => (a.ordre === b.ordre ? a.rang - b.rang : a.ordre < b.ordre ? -1 : 1));
  return [...new Set(lignes.map((l) => l.question).filter((q) => q !== ''))];
}

// `paquet` : le paquet « internes » ; `reglages` : le texte des Réglages du niveau. `preparees` sert à la correction.
function trierLesQuestionsDuTest({ ids, paquet, reglages }) {
  const parId = new Map((paquet.questions || []).map((q) => [texteDeCellule(q.ID), q]));
  const tables = lireTablesDuTest(reglages);
  const retenues = [];
  const ecartees = [];
  const preparees = new Map();
  ids.forEach((id) => {
    const question = parId.get(id);
    if (!question) {
      ecartees.push({ question: id, motif: 'question_non_servie' });
      return;
    }
    // Règle pédagogique 4 : une question simplifiée n'existe que dans la campagne.
    if (texteDeCellule(question['Simplifiée']) === 'oui') {
      ecartees.push({ question: id, motif: 'question_simplifiee' });
      return;
    }
    const preparee = preparerQuestionDuTest(question, tables, paquet.faits || {});
    if (preparee.motif !== null) {
      ecartees.push({ question: id, motif: preparee.motif });
      return;
    }
    retenues.push(id);
    preparees.set(id, preparee);
  });
  return { retenues, ecartees, preparees };
}

function moyenneDuTest(resultats) {
  if (!Array.isArray(resultats) || resultats.length === 0) return null;
  return resultats.reduce((total, r) => total + r, 0) / resultats.length;
}

// `questions` : numéros des questions du post-test. « avant » ne porte que sur les questions communes.
function bilanDuPostTest(pre, questions, resultats) {
  const communes = pre ? pre.resultats.filter((r, i) => questions.includes(pre.questions[i])) : [];
  return { avant: moyenneDuTest(communes), apres: moyenneDuTest(resultats) };
}

if (typeof module !== 'undefined') {
  module.exports = {
    jourEnGuadeloupe,
    lireReglagesDeLEvaluation,
    fenetreSuivante,
    echeancesDuPostTest,
    postTestDu,
    lireEvaluationsDuSuivi,
    niveauDuPreTest,
    idsDuNiveau,
    trierLesQuestionsDuTest,
    moyenneDuTest,
    bilanDuPostTest,
  };
}
