// Doublures du déroulement du pré-test et du post-test (lot-313.md § 8.1) : serveur, préférences, pages, écran de jeu et contenu. Données fictives.
import { creerEvaluation } from '../../../client/evaluation/evaluation.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../client/jeu/moteur/niveau.js';

const q = (ID) => ({ ID, 'Mécanique': 'qcu', Fait: 'Faits_fictifs:FF-01', Champ: 'Colonne A', 'Réponse propre': 'Réponse propre A', Leurres: 'Leurre 1', 'Énoncé': 'Énoncé fictif' });
export const paquet = (versionContenu = 37) => ({
  type: 'internes', versionContenu, reglages: {}, mondes: [], niveaux: [], composition: [],
  questions: [q('Q-000001'), q('Q-000002'), q('Q-000003')],
  faits: { Faits_fictifs: [{ ID: 'FF-01', 'Colonne A': 'Valeur A1' }] },
});

export const testDu = (extra = {}) => ({
  mode: 'pré-test', bloquant: true, cloture: null, versionContenu: 37,
  niveau: { ID: 'NIV-0900', Titre: 'Test fictif', Consigne: '', 'Réglages': '' },
  questions: ['Q-000001', 'Q-000002', 'Q-000003'], ...extra,
});

export const tic = () => new Promise((suite) => setImmediate(suite));
export async function poser() {
  for (let i = 0; i < 5; i += 1) await tic();
}

export function monde({ reponses = {}, ligne, preferences = new Map(), index = indexerPaquet(paquet()), libre = true, prefixe = 'ppartie00' } = {}) {
  const etat = {
    appels: [], pages: [], regles: 0, preferences, deroules: [], synchros: 0, lignes: [], charges: 0,
    index, libre, heure: 0, attentes: 0,
  };
  if (ligne) preferences.set('evaluation', ligne);
  const page = (nom) => (details) => etat.pages.push({ nom, ...details });
  const evaluation = creerEvaluation({
    appelerServeur: async (action, corps) => {
      etat.appels.push({ action, corps });
      const file = reponses[action];
      const suite = Array.isArray(file) ? (file.length > 1 ? file.shift() : file[0]) : file;
      return typeof suite === 'function' ? suite(corps) : suite;
    },
    compteCourant: () => 'compte-A',
    deconnecter: () => {},
    origineDuContenu: () => 'serveur',
    lirePreference: async (cle) => preferences.get(cle),
    ecrirePreference: async (l) => { preferences.set(l.cle, structuredClone(l)); },
    pages: {
      chargement: page('chargement'), envoi: page('envoi'), introduction: page('introduction'), erreur: page('erreur'),
      finDuPreTest: page('finPre'), finDuPostTest: page('finPost'), fermer: () => etat.pages.push({ nom: 'ferme' }),
    },
    regler: () => { etat.regles += 1; },
    indexEnCours: () => etat.index,
    chargerLeContenu: async () => { etat.charges += 1; },
    preparerNiveau: (i, id) => ({ niveauPrepare: preparerNiveau(i, id), ecarteesParLeJeu: [], mecaniquesSansEcran: [] }),
    ouvrirUnDeroule: (args) => { etat.deroules.push(args); },
    genererPartie: () => `${prefixe}${etat.deroules.length + 1}`,
    carteLibre: () => etat.libre,
    attendre: async () => { etat.attentes += 1; await tic(); },
    synchroniser: () => { etat.synchros += 1; },
    ajouterLigneProfil: (l) => etat.lignes.push(l),
    rafraichirProfil: () => {},
    maintenant: () => etat.heure,
    dateIso: () => '2026-11-03T12:00:00.000Z',
  });
  const derniere = () => etat.pages[etat.pages.length - 1];
  return { etat, evaluation, derniere };
}

// Répond à toutes les questions d'un déroulé ouvert, puis le termine comme le ferait l'écran de jeu.
export async function jouer(deroule, nombre = Infinity) {
  for (let i = 0; i < nombre && deroule.deroule.questionCourante() !== null; i += 1) {
    deroule.deroule.appliquer({ reponse: 'Réponse propre A', temps: 800, reponsesProposees: 2 });
  }
  const fin = deroule.deroule.questionCourante() === null ? { terminee: true } : null;
  deroule.surFin({ fin, fermerLEcran: () => {}, liberer: () => {} });
  await poser();
}
