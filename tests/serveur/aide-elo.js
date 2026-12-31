// Aides des tests des lots 402 et 403 : fichiers Joueurs et Contenu en mémoire, et les dépendances du traitement `elo` posées dessus. Données fictives uniquement.
import { chargerServeur } from './charger-serveur.js';
import { QUESTIONS_ELO_DE_TEST, REGLAGES_ELO_DE_TEST } from './elo-donnees-de-test.js';

export const S = chargerServeur();
export const copie = (valeur) => JSON.parse(JSON.stringify(valeur));

const enTetes = { Scores: S.EN_TETE_SCORES, Etalonnage: S.EN_TETE_ETALONNAGE };

// `onglets` : { nom: [lignes en objets] } ou absent ; `appels` : noms des lectures et des écritures, dans l'ordre.
export function mondeElo({ reglages = REGLAGES_ELO_DE_TEST, questions = QUESTIONS_ELO_DE_TEST } = {}) {
  const m = { reglages: { ...reglages }, questions: copie(questions), onglets: {}, empreinte: null, note: null, notes: [], appels: [] };
  m.lignes = (nom) => (m.onglets[nom] ?? []).map((valeurs, i) => ({ numero: i + 2, valeurs: { ...valeurs } }));
  m.ajouter = (nom, valeurs) => {
    m.onglets[nom] ??= [];
    m.onglets[nom].push(Object.fromEntries(enTetes[nom].map((colonne) => [colonne, valeurs[colonne] ?? ''])));
  };
  const noter = (nom, fn) => (...a) => { m.appels.push(nom); return fn(...a); };
  m.dependances = {
    lireReglagesBruts: noter('lireReglagesBruts', () => ({ ...m.reglages })),
    lireEmpreinte: () => m.empreinte,
    ecrireEmpreinte: noter('ecrireEmpreinte', (texte) => { m.empreinte = texte; }),
    noterRecalcul: (raison, recuLe) => {
      m.notes.push(raison);
      m.note ??= { raison, depuis: recuLe };
    },
    lireLigneScores: noter('lireLigneScores', (compte) => m.lignes('Scores').find((l) => l.valeurs['ID compte'] === compte) ?? null),
    lireQuestions: noter('lireQuestions', () => copie(m.questions)),
    lireEtalonnage: noter('lireEtalonnage', () => m.lignes('Etalonnage')),
    ecrireScores: noter('ecrireScores', (compte, ligne, cellules) => {
      if (ligne === null) m.ajouter('Scores', { 'ID compte': compte, ...cellules });
      else Object.assign(m.onglets.Scores[ligne.numero - 2], cellules);
    }),
    ecrireEtalonnage: noter('ecrireEtalonnage', (modifiees, nouvelles) => {
      modifiees.forEach(({ numero, valeurs }) => Object.assign(m.onglets.Etalonnage[numero - 2], valeurs));
      nouvelles.forEach((valeurs) => m.ajouter('Etalonnage', valeurs));
    }),
  };
  m.traiter = (reponses, { idCompte = 'compte-A', etatSuivi = { v: 1, installations: {} }, recuLe = '2027-01-12T15:00:00.000Z' } = {}) => (
    S.executerTraitementElo({ idCompte, recuLe, reponses, etatSuivi }, m.dependances)
  );
  m.scores = (compte = 'compte-A') => m.onglets.Scores?.find((l) => l['ID compte'] === compte);
  m.question = (id) => m.onglets.Etalonnage?.find((l) => l.Question === id);
  return m;
}

// Synchronisation complète en mémoire : vrai `traiterSynchronisation`, journal et Suivi en mémoire, traitement `elo` posé sur `m`.
export function brancherLaSynchronisation(m) {
  const s = Object.assign(m, { compte: 'compte-A', journal: [], suivi: {}, erreurs: [], recus: [], heure: 0 });
  const dependances = {
    verifierSession: () => s.compte,
    maintenant: () => new Date(Date.UTC(2027, 0, 12, 14, 0, (s.heure += 1))).toISOString(),
    lireVersionContenu: () => 37,
    lireQuestionsConnues: () => new Set(m.questions.map((q) => q.ID)),
    sousVerrou: (fn) => fn(),
    lireSuivi: (compte) => s.suivi[compte] ?? [],
    ecrireSuivi: (compte, _, morceaux) => { s.suivi[compte] = morceaux; },
    ajouterAuJournal: (_, lignes) => { s.journal.push(...copie(lignes)); },
    lireEloOfficiel: (compte) => {
      const ligne = m.scores(compte);
      return ligne === undefined || ligne.ELO === '' ? null
        : { valeur: Number(ligne.ELO), provisoire: ligne.Provisoire === 'oui', reponsesComptees: Number(ligne['Réponses comptées']) };
    },
    lireEtatDeLInterne: () => ({ progression: [], rencontres: [] }),
    listerTraitementsDerives: () => [{
      nom: 'elo',
      appliquer: (contexte) => {
        s.recus.push(contexte.reponses);
        return S.executerTraitementElo(contexte, m.dependances);
      },
    }],
    journaliserErreur: (contexte, erreur) => s.erreurs.push([contexte, erreur.code ?? erreur.message]),
  };
  s.synchroniser = (elements, compte = 'compte-A') => {
    s.compte = compte;
    return copie(S.traiterSynchronisation(copie({ action: 'synchroniser', session: 's', installation: elements[0].id.split('-')[0], elements }), dependances));
  };
  s.vues = (compte = 'compte-A') => S.lireEtatSuivi(s.suivi[compte] ?? []).vues ?? [];
  return s;
}

// Un élément de message, numéroté pour une installation.
export function element(numero, champs = {}, installation = 'k3f9x2ab7q') {
  return {
    type: 'reponse', id: `${installation}-${String(numero).padStart(6, '0')}`, question: 'Q-000001', mode: 'classé', niveau: champs.mode === 'campagne' ? 'NIV-0001' : '',
    partie: 'pabcde1234', questionsDeLaPartie: champs.mode === 'campagne' ? 10 : null, resultat: 1, reponseDonnee: 'Réponse A', temps: 1200, certitude: '', reTest: false,
    dateTelephone: '2027-01-12T14:03:20.000Z', versionContenu: 37, reponsesProposees: 2, ...champs,
  };
}

// Lignes du journal → réponses du moteur, sans les ID déjà vus.
export function reponsesDuJournal(journal) {
  const rang = Object.fromEntries(S.EN_TETE_REPONSES.map((nom, i) => [nom, i]));
  const vus = new Set();
  return journal.filter((l) => !vus.has(l[rang.ID]) && vus.add(l[rang.ID])).map((l) => ({
    idCompte: String(l[rang['ID compte']]), question: String(l[rang.Question]), mode: String(l[rang.Mode]), reTest: l[rang['Re-test']] === 'oui',
    resultat: Number(l[rang['Résultat']]), reponsesProposees: Number(l[rang['Réponses proposées']]),
  }));
}

// L'état du moteur, dans la forme que portent les onglets.
export function etatEnOnglets(etat) {
  return {
    internes: copie(etat.internes),
    questions: copie(etat.questions),
    vues: Object.fromEntries(Object.entries(etat.vues).map(([c, v]) => [c, Object.keys(v).map(S.numeroDeQuestion).sort((a, b) => a - b)])),
  };
}

export function ongletsEnEtat(s) {
  const compterVides = ([, v]) => v !== null;
  return {
    internes: Object.fromEntries(s.lignes('Scores').map((l) => [l.valeurs['ID compte'], S.etatInterneDepuisScores(l)]).filter(compterVides)),
    questions: Object.fromEntries(s.lignes('Etalonnage').map((l) => [l.valeurs.Question, S.etatQuestionDepuisEtalonnage(l)]).filter(compterVides)),
    vues: Object.fromEntries(Object.keys(s.suivi).map((c) => [c, s.vues(c)]).filter(([, v]) => v.length > 0)),
  };
}
