// Les actions `lireEvaluation` et `rendreEvaluation` (lot-313.md § 6.6 et § 6.7) : fonctions pures, les accès Google arrivent par `dependances`.

const MODES_DE_L_EVALUATION = ['pré-test', 'post-test'];
const REPONSES_MAX_DE_L_EVALUATION = 1000;

function idDeQuestionDuTest(numero) {
  return 'Q-' + String(numero).padStart(6, '0');
}

function numeroDeQuestionDuTest(id) {
  return Number(id.slice(2));
}

// ---- Quel test est dû ? ----

// Commun aux deux actions : le premier cas qui s'applique. Rend { test, raison, ecartees, evaluations, etatSuivi, ligne, versionContenu }.
// `test` nul : `raison` dit pourquoi. Rien n'est écrit ici.
function trouverLeTestDu(idCompte, d) {
  const profils = ligneDuCompteDansProfils(d.lireProfils(), idCompte);
  if (profils.doublon) throw creerErreur('profil_en_double');
  const ligne = profils.ligne;
  if (!ligne || celluleDuFiltre(ligne.valeurs, 'Consentement le') === '') throw creerErreur('consentement_absent');

  const etatSuivi = lireEtatSuivi(d.lireSuivi(idCompte));
  const evaluations = lireEvaluationsDuSuivi(etatSuivi);
  const resultat = { test: null, raison: 'rien', ecartees: [], evaluations, etatSuivi, ligne, versionContenu: null };

  // Un test est fait si Suivi ou Profils le dit : l'une des deux écritures a pu échouer.
  const preCellule = celluleDuFiltre(ligne.valeurs, 'Pré-test le');
  const preFaitLe = evaluations.pre ? evaluations.pre.recuLe : preCellule;
  let mode = 'pré-test';
  let bloquant = true;
  let cloture = null;
  if (preFaitLe !== '') {
    const reglages = lireReglagesDeLEvaluation(d.lireReglagesDeLEvaluation());
    if (reglages === null) {
      d.journaliserErreur('evaluation', creerErreur('reglages_de_l_evaluation_invalides'));
      return resultat;
    }
    const posts = evaluations.posts.map((p) => p.recuLe);
    const postCellule = celluleDuFiltre(ligne.valeurs, 'Post-test le');
    if (postCellule !== '') posts.push(postCellule);
    const dernier = posts.filter((p) => !Number.isNaN(Date.parse(p))).sort().pop();
    const du = postTestDu({
      jourDuPreTest: jourEnGuadeloupe(preFaitLe),
      jourDuDernierPostTest: dernier ? jourEnGuadeloupe(dernier) : null,
      aujourdhui: d.aujourdhui(),
      reglages,
    });
    if (du === null) return resultat;
    mode = 'post-test';
    bloquant = du.bloquant;
    cloture = du.cloture;
  }

  // Carnet Réa n'est lu qu'ici, quand un test est possible.
  let interne;
  try {
    interne = d.estInterne(idCompte);
  } catch (erreur) {
    d.journaliserErreur('evaluation', creerErreur('comptes_indisponibles'));
    throw creerErreur('comptes_indisponibles');
  }
  if (!interne) return Object.assign(resultat, { raison: 'non_concerne' });

  const niveaux = d.lireNiveaux();
  let choix = null;
  const idDuPre = mode === 'post-test' && evaluations.pre ? evaluations.pre.niveau : '';
  if (idDuPre !== '') {
    // Le niveau du pré-test sert, même archivé depuis.
    const ancien = niveaux.find((l) => celluleDuFiltre(l.valeurs, 'ID') === idDuPre);
    if (ancien) choix = { niveau: ancien.valeurs, motif: null };
  }
  if (choix === null) choix = niveauDuPreTest(niveaux);
  if (choix.niveau === null) {
    if (choix.motif === 'plusieurs_tests') d.journaliserErreur('evaluation', creerErreur('plusieurs_tests'));
    return Object.assign(resultat, { raison: 'aucun_test' });
  }
  const niveau = choix.niveau;
  const idNiveau = celluleDuFiltre(niveau, 'ID');

  const paquet = d.lirePaquetInternes(idCompte);
  const ids = mode === 'post-test' && evaluations.pre && evaluations.pre.questions.length > 0
    ? evaluations.pre.questions.map(idDeQuestionDuTest)
    : idsDuNiveau(d.lireComposition(), idNiveau);
  const tri = trierLesQuestionsDuTest({ ids, paquet: paquet.paquet, reglages: celluleDuFiltre(niveau, 'Réglages') });
  resultat.ecartees = tri.ecartees;
  if (tri.retenues.length === 0) return Object.assign(resultat, { raison: 'aucun_test' });

  return Object.assign(resultat, {
    raison: null,
    versionContenu: paquet.versionContenu,
    test: { mode, bloquant, cloture, niveau, questions: tri.retenues, preparees: tri.preparees },
  });
}

// Identifiants et motifs seulement : jamais un énoncé.
function journaliserLesEcartees(d, ecartees) {
  if (ecartees.length === 0) return;
  const detail = ecartees.map((e) => e.question + '=' + e.motif).join(',');
  d.journaliserErreur('evaluation:ecartees ' + detail, creerErreur('questions_ecartees'));
}

function traiterLectureDEvaluation(message, idCompte, d) {
  const trouve = trouverLeTestDu(idCompte, d);
  journaliserLesEcartees(d, trouve.ecartees);
  if (trouve.test === null) return { ok: true, test: null, raison: trouve.raison };
  const { mode, bloquant, cloture, niveau, questions } = trouve.test;
  return {
    ok: true,
    test: {
      mode,
      bloquant,
      cloture,
      versionContenu: trouve.versionContenu,
      niveau: {
        ID: celluleDuFiltre(niveau, 'ID'),
        Titre: celluleDuFiltre(niveau, 'Titre'),
        Consigne: celluleDuFiltre(niveau, 'Consigne'),
        'Réglages': celluleDuFiltre(niveau, 'Réglages'),
      },
      questions,
    },
  };
}

// ---- Rendu ----

function messageDEvaluationValide(m) {
  const texte = (v) => typeof v === 'string';
  const question = (v) => texte(v) && MOTIF_QUESTION.test(v);
  const reponseBienFormee = (r) => r !== null && typeof r === 'object' && question(r.question)
    && (texte(r.reponse) || (Array.isArray(r.reponse) && r.reponse.every(texte)))
    && Number.isInteger(r.temps) && r.temps >= 0
    && Number.isInteger(r.reponsesProposees) && r.reponsesProposees >= MIN_REPONSES_PROPOSEES && r.reponsesProposees <= MAX_REPONSES_PROPOSEES
    && texte(r.dateTelephone) && MOTIF_DATE_ISO.test(r.dateTelephone);
  const ok = MODES_DE_L_EVALUATION.includes(m.mode)
    && texte(m.partie) && MOTIF_PARTIE.test(m.partie)
    && texte(m.niveau) && MOTIF_NIVEAU.test(m.niveau)
    && Number.isInteger(m.versionContenu) && m.versionContenu >= 0
    && Array.isArray(m.reponses) && m.reponses.length >= 1 && m.reponses.length <= REPONSES_MAX_DE_L_EVALUATION
    && m.reponses.every(reponseBienFormee)
    && Array.isArray(m.ecartees) && m.ecartees.length <= REPONSES_MAX_DE_L_EVALUATION
    && m.ecartees.every((e) => e !== null && typeof e === 'object' && question(e.question) && texte(e.motif));
  if (!ok) return false;
  const questions = m.reponses.map((r) => r.question).concat(m.ecartees.map((e) => e.question));
  return new Set(questions).size === questions.length;
}

function reponseDuRendu(mode, test, pre) {
  return { ok: true, recuLe: test.recuLe, bilan: mode === 'post-test' ? bilanDuPostTest(pre, test.questions, test.resultats) : null };
}

function memesQuestionsDuTest(a, b) {
  return a.length === b.length && a.every((q) => b.includes(q));
}

function rendreSousVerrou(message, idCompte, d) {
  const recuLe = d.maintenant();
  const etatAvant = lireEtatSuivi(d.lireSuivi(idCompte));
  const faits = lireEvaluationsDuSuivi(etatAvant);
  // Renvoi après une réponse perdue : la même réponse, sans rien écrire.
  if (faits.pre && faits.pre.partie === message.partie) return reponseDuRendu('pré-test', faits.pre, faits.pre);
  const deja = faits.posts.find((p) => p.partie === message.partie);
  if (deja) return reponseDuRendu('post-test', deja, faits.pre);

  const trouve = trouverLeTestDu(idCompte, d);
  const test = trouve.test;
  if (test === null || test.mode !== message.mode) throw creerErreur('evaluation_deja_rendue');
  const idNiveau = celluleDuFiltre(test.niveau, 'ID');
  const traitees = message.reponses.map((r) => r.question).concat(message.ecartees.map((e) => e.question));
  if (idNiveau !== message.niveau || !memesQuestionsDuTest(traitees, test.questions)) throw creerErreur('evaluation_changee');

  const elements = message.reponses.map((r, rang) => {
    const corrigee = corrigerReponseDuTest(test.preparees.get(r.question), r.reponse);
    if (corrigee === null) throw creerErreur('message_invalide');
    return {
      type: 'reponse',
      id: message.partie + '-' + String(rang + 1).padStart(6, '0'),
      question: r.question,
      mode: message.mode,
      niveau: idNiveau,
      partie: message.partie,
      questionsDeLaPartie: message.reponses.length,
      resultat: corrigee.resultat,
      reponseDonnee: corrigee.reponseDonnee,
      temps: r.temps,
      certitude: '',
      reTest: false,
      dateTelephone: r.dateTelephone,
      versionContenu: message.versionContenu,
      reponsesProposees: r.reponsesProposees,
    };
  });
  const lignes = construireLignes(elements, elements.map((e) => ({ id: e.id, statut: 'accepte' })), idCompte, recuLe);
  try {
    d.ajouterAuJournal(anneeDuJournal(recuLe), lignes);
  } catch (erreur) {
    if (codeDeLErreur(erreur) === 'journal_introuvable') throw erreur;
    essayerSansLever(d, 'ajouterAuJournal', () => { throw erreur; });
    throw creerErreur('ecriture_impossible');
  }

  // À partir d'ici les lignes sont dans le journal : la réponse est ok quoi qu'il arrive.
  journaliserLesEcartees(d, message.ecartees);
  const rendu = {
    partie: message.partie,
    niveau: idNiveau,
    recuLe,
    questions: elements.map((e) => numeroDeQuestionDuTest(e.question)),
    resultats: elements.map((e) => Math.round(e.resultat * 1000) / 1000),
  };
  const evaluations = message.mode === 'pré-test'
    ? { pre: rendu, posts: faits.posts }
    : { pre: faits.pre, posts: faits.posts.concat([rendu]) };
  let etat = Object.assign({}, etatAvant, { evaluations });
  const traitements = essayerSansLever(d, 'traitements', () => appliquerLesTraitementsDerives(d, {
    idCompte, recuLe, reponses: elements, etatSuivi: etat,
  }));
  if (traitements.ok) etat = traitements.valeur;
  essayerSansLever(d, 'ecrireSuivi', () => d.ecrireSuivi(idCompte, recuLe, ecrireEtatSuivi(etat)));
  const colonne = message.mode === 'pré-test' ? 'Pré-test le' : 'Post-test le';
  essayerSansLever(d, 'ecrireProfils', () => d.ecrireCelluleDeProfils(trouve.ligne.numero, colonne, recuLe));
  return reponseDuRendu(message.mode, rendu, faits.pre);
}

function traiterRenduDEvaluation(message, idCompte, d) {
  if (!messageDEvaluationValide(message)) throw creerErreur('message_invalide');
  // Hors du verrou : le rôle et le paquet, lus une seule fois. Un échec ici est revu sous le verrou.
  const memoire = {};
  const enMemoire = (nom) => (...args) => {
    if (memoire[nom] === undefined) memoire[nom] = d[nom](...args);
    return memoire[nom];
  };
  const avecMemoire = Object.assign({}, d, { estInterne: enMemoire('estInterne'), lirePaquetInternes: enMemoire('lirePaquetInternes') });
  try {
    trouverLeTestDu(idCompte, Object.assign({}, avecMemoire, { journaliserErreur: () => {} }));
  } catch (erreur) {
    // Le déroulé sous verrou relit et rend l'erreur, s'il en a encore besoin.
  }
  return d.sousVerrou(() => rendreSousVerrou(message, idCompte, avecMemoire), ATTENTE_VERROU_SYNCHRO_MS);
}

if (typeof module !== 'undefined') {
  module.exports = { trouverLeTestDu, traiterLectureDEvaluation, traiterRenduDEvaluation };
}
