// Fonctions pures de l'action `synchroniser` : validation, tri des doublons, lignes du journal et déroulé complet (lot-308.md § 6.6 et 6.7 ; signalements : lot-311.md § 6.5).

const EN_TETE_REPONSES = [
  'ID', 'ID compte', 'Question', 'Mode', 'Niveau', 'Partie', 'Questions de la partie', 'Résultat',
  'Réponse donnée', 'Temps', 'Certitude', 'Re-test', 'Date du téléphone', 'Reçu le', 'Version du contenu',
  'Réponses proposées',
];
const MODES_ADMIS = ['campagne', 'classé', 'entraînement', 'sprint', 'survie', 'jour'];
const MODES_NON_OUVERTS = ['pré-test', 'post-test', 'duel'];
const TAILLE_MAX_PAQUET = 100;
// Mêmes valeurs que le téléphone (lot 201) et le moteur ELO (lot 401) : si l'une change, les autres suivent.
const MIN_REPONSES_PROPOSEES = 2;
const MAX_REPONSES_PROPOSEES = 100;
const ATTENTE_VERROU_SYNCHRO_MS = 20000;

const MOTIF_INSTALLATION = /^[a-z][a-z0-9]{9}$/;
const MOTIF_ID_REPONSE = /^[a-z][a-z0-9]{9}-[0-9]{6,15}$/;
const MOTIF_QUESTION = /^Q-[0-9]{6}$/;
const MOTIF_NIVEAU = /^NIV-[0-9]{4}$/;
const MOTIF_PARTIE = /^p[a-z0-9]{9}$/;
const MOTIF_DATE_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const CODES_D_ECHEC_DE_SYNCHRONISATION = [
  'session_invalide', 'message_invalide', 'paquet_trop_grand', 'ordre_invalide', 'occupe',
  'suivi_illisible', 'journal_introuvable', 'ecriture_impossible',
];

function estObjetSimple(valeur) {
  return valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);
}

function numeroDeLId(id) {
  return parseInt(id.slice(id.indexOf('-') + 1), 10);
}

function validerMessage(message) {
  if (!estObjetSimple(message)) return { ok: false, erreur: 'message_invalide' };
  const { installation, elements, etatComplet } = message;
  if (typeof installation !== 'string' || !MOTIF_INSTALLATION.test(installation)) return { ok: false, erreur: 'message_invalide' };
  if (!Array.isArray(elements)) return { ok: false, erreur: 'message_invalide' };
  if (etatComplet !== undefined && typeof etatComplet !== 'boolean') return { ok: false, erreur: 'message_invalide' };
  if (elements.length > TAILLE_MAX_PAQUET) return { ok: false, erreur: 'paquet_trop_grand' };
  for (const element of elements) {
    if (!estObjetSimple(element)) return { ok: false, erreur: 'message_invalide' };
    if (typeof element.id !== 'string' || !MOTIF_ID_REPONSE.test(element.id)) return { ok: false, erreur: 'message_invalide' };
    if (element.id.slice(0, element.id.indexOf('-')) !== installation) return { ok: false, erreur: 'message_invalide' };
  }
  for (let i = 1; i < elements.length; i++) {
    if (numeroDeLId(elements[i].id) <= numeroDeLId(elements[i - 1].id)) return { ok: false, erreur: 'ordre_invalide' };
  }
  return { ok: true };
}

function estEntierDans(valeur, min, max) {
  return Number.isInteger(valeur) && valeur >= min && valeur <= max;
}

// Contrôles des champs, dans l'ordre du tableau du § 6.2 : le premier en défaut donne son nom.
function premierChampInvalide(e) {
  const campagne = e.mode === 'campagne';
  const controles = [
    ['id', () => typeof e.id === 'string' && MOTIF_ID_REPONSE.test(e.id)],
    ['niveau', () => (campagne ? typeof e.niveau === 'string' && MOTIF_NIVEAU.test(e.niveau) : e.niveau === '')],
    ['partie', () => typeof e.partie === 'string' && MOTIF_PARTIE.test(e.partie)],
    ['questionsDeLaPartie', () => estEntierDans(e.questionsDeLaPartie, 1, 1000) || (!campagne && e.questionsDeLaPartie === null)],
    ['resultat', () => typeof e.resultat === 'number' && Number.isFinite(e.resultat) && e.resultat >= 0 && e.resultat <= 1],
    ['reponseDonnee', () => typeof e.reponseDonnee === 'string' && e.reponseDonnee.length <= 2000],
    ['temps', () => Number.isInteger(e.temps) && e.temps >= 0],
    ['certitude', () => e.certitude === 'sûr' || e.certitude === 'hésitant' || e.certitude === ''],
    ['reTest', () => typeof e.reTest === 'boolean'],
    ['dateTelephone', () => typeof e.dateTelephone === 'string' && MOTIF_DATE_ISO.test(e.dateTelephone)],
    ['versionContenu', () => Number.isInteger(e.versionContenu) && e.versionContenu >= 0],
    ['reponsesProposees', () => estEntierDans(e.reponsesProposees, MIN_REPONSES_PROPOSEES, MAX_REPONSES_PROPOSEES)],
  ];
  const defaut = controles.find(([, valide]) => !valide());
  return defaut ? defaut[0] : null;
}

function validerReponse(element, questionsConnues) {
  if (element.type !== 'reponse') return { motif: 'type_inconnu' };
  if (element.mode === 'test') return { motif: 'mode_test' };
  if (MODES_NON_OUVERTS.includes(element.mode)) return { motif: 'mode_non_ouvert' };
  if (!MODES_ADMIS.includes(element.mode)) return { motif: 'mode_inconnu' };
  if (typeof element.question !== 'string' || !MOTIF_QUESTION.test(element.question) || !questionsConnues.has(element.question)) {
    return { motif: 'question_inconnue' };
  }
  const champ = premierChampInvalide(element);
  return champ === null ? null : { motif: 'champ_invalide', champ };
}

function validerElement(element, questionsConnues) {
  if (element.type === 'reponse') return validerReponse(element, questionsConnues);
  if (element.type === TYPE_SIGNALEMENT_INTERNE) return validerSignalement(element, questionsConnues);
  return { motif: 'type_inconnu' };
}

function classerElements(elements, dernierNumero, questionsConnues) {
  return elements.map((element) => {
    if (numeroDeLId(element.id) <= dernierNumero) return { id: element.id, statut: 'deja_recu' };
    const defaut = validerElement(element, questionsConnues);
    if (defaut === null) return { id: element.id, statut: 'accepte' };
    const resultat = { id: element.id, statut: 'refuse', motif: defaut.motif };
    if (defaut.champ !== undefined) resultat.champ = defaut.champ;
    return resultat;
  });
}

// Un texte qui commence par = + - @ serait lu comme une formule : l'apostrophe le garde en texte.
function protegerTexteDuJournal(texte) {
  return /^[=+\-@]/.test(texte) ? "'" + texte : texte;
}

function construireLignes(elements, resultats, idCompte, recuLe) {
  const lignes = [];
  elements.forEach((e, rang) => {
    if (e.type !== 'reponse' || resultats[rang].statut !== 'accepte') return;
    lignes.push([
      e.id, idCompte, e.question, e.mode, e.niveau, e.partie,
      e.questionsDeLaPartie === null ? '' : e.questionsDeLaPartie,
      e.resultat, protegerTexteDuJournal(e.reponseDonnee), e.temps, e.certitude, e.reTest ? 'oui' : 'non',
      e.dateTelephone, recuLe, e.versionContenu, e.reponsesProposees,
    ]);
  });
  return lignes;
}

// Les éléments refusés ou déjà reçus comptent : un refus est définitif et ne doit pas revenir.
function majInstallations(etat, installation, elements) {
  const actuel = Object.prototype.hasOwnProperty.call(etat.installations, installation) ? etat.installations[installation] : 0;
  const plusGrand = elements.reduce((max, e) => Math.max(max, numeroDeLId(e.id)), actuel);
  return { ...etat, installations: { ...etat.installations, [installation]: plusGrand } };
}

// Guadeloupe = UTC − 4 h toute l'année.
function anneeDuJournal(recuLe) {
  return new Date(Date.parse(recuLe) - 4 * 3600 * 1000).getUTCFullYear();
}

function essayerSansLever(dependances, contexte, fn) {
  try {
    return { ok: true, valeur: fn() };
  } catch (erreur) {
    try {
      dependances.journaliserErreur(contexte, erreur);
    } catch (autre) {
      // La journalisation ne doit jamais faire échouer la réponse.
    }
    return { ok: false };
  }
}

function lireEloSansLever(dependances, idCompte) {
  try {
    const elo = dependances.lireEloOfficiel(idCompte);
    return elo === undefined ? null : elo;
  } catch (erreur) {
    return null;
  }
}

// Champs de l'état de l'interne (lot-310.md § 6.6) : null si la lecture échoue ; `rencontres` seulement quand le message le demande.
function lireEtatSansLever(dependances, idCompte, etatComplet) {
  const lecture = essayerSansLever(dependances, 'etatDeLInterne', () => dependances.lireEtatDeLInterne(idCompte, { rencontres: etatComplet }));
  const etat = lecture.ok ? lecture.valeur : { progression: null, rencontres: null };
  const champs = { progression: etat.progression };
  if (etatComplet) champs.rencontres = etat.rencontres;
  return champs;
}

function journaliserSansLever(dependances, contexte, erreur) {
  try {
    dependances.journaliserErreur(contexte, erreur);
  } catch (autre) {
    // La journalisation ne doit jamais faire échouer la réponse.
  }
}

// Signalements acceptés, écrits avant le journal (lot-311.md § 6.5, étape 6.4 bis) : tout échec ici arrête le message, et rien d'autre n'est écrit. Rend les résultats.
function enregistrerSignalements({ elements, resultats, idCompte, recuLe, references, dependances }) {
  const estAccepte = (rang) => elements[rang].type === TYPE_SIGNALEMENT_INTERNE && resultats[rang].statut === 'accepte';
  const nombre = elements.filter((e, rang) => estAccepte(rang)).length;
  if (nombre === 0) return resultats;
  try {
    const enTete = dependances.lireEnTeteDesSignalements();
    // Un autre en-tête est une erreur de configuration durable : sans ce refus, un seul signalement bloquerait toute la file de l'interne.
    if (enTete !== null && JSON.stringify(enTete) !== JSON.stringify(EN_TETE_SIGNALEMENTS)) {
      journaliserSansLever(dependances, 'signalements', creerErreur('entete_inattendu'));
      essayerSansLever(dependances, 'noterSignalementsPerdus', () => dependances.noterSignalementsPerdus(nombre, recuLe));
      return resultats.map((r, rang) => (estAccepte(rang) ? { id: r.id, statut: 'refuse', motif: 'signalements_indisponibles' } : r));
    }
    const { ids, existants } = dependances.lireSignalements(idCompte);
    const { lignes } = construireSignalements({ elements, resultats, idCompte, recuLe, references, idsExistants: ids, existants });
    if (lignes.length > 0) dependances.ajouterSignalements(lignesProtegees(lignes));
    return resultats;
  } catch (erreur) {
    journaliserSansLever(dependances, 'signalements', erreur);
    throw creerErreur('ecriture_impossible');
  }
}

// Traitements de listerTraitementsDerives, dans l'ordre ; rend le nouvel état. Commun à la synchronisation et au pré-test (lot-313.md § 6.7).
function appliquerLesTraitementsDerives(dependances, { idCompte, recuLe, reponses, etatSuivi }) {
  let etat = etatSuivi;
  dependances.listerTraitementsDerives().forEach((traitement) => {
    const suite = essayerSansLever(dependances, 'traitement:' + traitement.nom, () => traitement.appliquer({
      idCompte, recuLe, reponses, etatSuivi: etat,
    }));
    if (suite.ok && suite.valeur !== undefined) etat = suite.valeur;
  });
  return etat;
}

// Déroulé sous verrou (§ 6.7, étape 6). Les erreurs à code remontent ; tout ce qui suit l'ajout au journal est sans effet sur `ok`.
function traiterSousVerrou(message, idCompte, questionsConnues, references, dependances) {
  const recuLe = dependances.maintenant();
  let etat;
  try {
    etat = lireEtatSuivi(dependances.lireSuivi(idCompte));
  } catch (erreur) {
    throw creerErreur('suivi_illisible');
  }
  const dernier = Object.prototype.hasOwnProperty.call(etat.installations, message.installation)
    ? etat.installations[message.installation]
    : 0;
  const resultats = enregistrerSignalements({
    elements: message.elements,
    resultats: classerElements(message.elements, dernier, questionsConnues),
    idCompte, recuLe, references, dependances,
  });
  const lignes = construireLignes(message.elements, resultats, idCompte, recuLe);
  if (lignes.length > 0) {
    try {
      dependances.ajouterAuJournal(anneeDuJournal(recuLe), lignes);
    } catch (erreur) {
      if (codeDeLErreur(erreur) === 'journal_introuvable') throw erreur;
      try {
        dependances.journaliserErreur('ajouterAuJournal', erreur);
      } catch (autre) {
        // Rien de plus à faire.
      }
      throw creerErreur('ecriture_impossible');
    }
  }
  // À partir d'ici les lignes sont dans le journal : la réponse est ok quoi qu'il arrive.
  etat = majInstallations(etat, message.installation, message.elements);
  const acceptees = message.elements.filter((e, rang) => e.type === 'reponse' && resultats[rang].statut === 'accepte');
  etat = appliquerLesTraitementsDerives(dependances, { idCompte, recuLe, reponses: acceptees, etatSuivi: etat });
  essayerSansLever(dependances, 'ecrireSuivi', () => dependances.ecrireSuivi(idCompte, recuLe, ecrireEtatSuivi(etat)));
  return { recuLe, resultats };
}

function traiterSynchronisation(message, dependances) {
  try {
    const idCompte = dependances.verifierSession(message.session);
    const validation = validerMessage(message);
    if (!validation.ok) return { ok: false, erreur: validation.erreur };
    const versionContenu = dependances.lireVersionContenu();
    let corps;
    if (message.elements.length === 0) {
      corps = { recuLe: dependances.maintenant(), resultats: [] };
    } else {
      const questionsConnues = dependances.lireQuestionsConnues();
      const signalees = message.elements.filter((e) => e.type === TYPE_SIGNALEMENT_INTERNE).map((e) => e.question);
      const references = signalees.length === 0 ? new Map() : dependances.lireReferencesDesQuestions(signalees);
      corps = dependances.sousVerrou(
        () => traiterSousVerrou(message, idCompte, questionsConnues, references, dependances),
        ATTENTE_VERROU_SYNCHRO_MS,
      );
    }
    const elo = lireEloSansLever(dependances, idCompte);
    return Object.assign(
      { ok: true, recuLe: corps.recuLe, resultats: corps.resultats, elo, versionContenu },
      lireEtatSansLever(dependances, idCompte, message.etatComplet === true),
    );
  } catch (erreur) {
    const code = codeDeLErreur(erreur);
    if (code !== null && CODES_D_ECHEC_DE_SYNCHRONISATION.includes(code)) return { ok: false, erreur: code };
    throw erreur;
  }
}

if (typeof module !== 'undefined') {
  module.exports = {
    EN_TETE_REPONSES,
    MOTIF_QUESTION,
    MOTIF_NIVEAU,
    MOTIF_PARTIE,
    MOTIF_DATE_ISO,
    MODES_ADMIS,
    MODES_NON_OUVERTS,
    TAILLE_MAX_PAQUET,
    MIN_REPONSES_PROPOSEES,
    MAX_REPONSES_PROPOSEES,
    ATTENTE_VERROU_SYNCHRO_MS,
    validerMessage,
    numeroDeLId,
    validerReponse,
    classerElements,
    construireLignes,
    protegerTexteDuJournal,
    majInstallations,
    anneeDuJournal,
    essayerSansLever,
    appliquerLesTraitementsDerives,
    traiterSynchronisation,
  };
}
