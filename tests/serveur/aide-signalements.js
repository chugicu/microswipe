// Aides des tests du lot 311 : éléments fictifs et serveur en mémoire (journal, Suivi, onglet Signalements, propriétés).
import { chargerServeur } from './charger-serveur.js';

const S = chargerServeur();
export const INSTALLATION = 'k3f9x2ab7q';
export const RECU_LE = '2027-01-12T14:03:22.000Z';
export const QUESTIONS = new Set([1, 2, 3, 4, 5].map((n) => `Q-00000${n}`));
export const REFERENCES = new Map([1, 2, 3, 4, 5].map((n) => [`Q-00000${n}`, { fait: `Faits_fictifs:FF-0${n}`, champ: 'Colonne A' }]));

const id = (numero) => `${INSTALLATION}-${String(numero).padStart(6, '0')}`;
export const reponse = (numero, surcharge = {}) => ({
  type: 'reponse', id: id(numero), question: 'Q-000001', mode: 'entraînement', niveau: '', partie: 'pabcde1234', questionsDeLaPartie: null,
  resultat: 1, reponseDonnee: 'Réponse A', temps: 1200, certitude: '', reTest: false, dateTelephone: '2027-01-12T14:03:20.000Z', versionContenu: 37, reponsesProposees: 2, ...surcharge,
});
export const signalement = (numero, surcharge = {}) => ({ type: 'signalement', id: id(numero), question: 'Q-000001', message: 'Message A', reponseProposee: '', ...surcharge });
export const message = (elements) => ({ action: 'synchroniser', session: 's', installation: INSTALLATION, elements });

// Sheets retire l'apostrophe de protection à la lecture.
const sansProtection = (texte) => texte.replace(/^'(?=[=+\-@])/, '');

export function mondeDesSignalements(surcharge = {}) {
  const etat = { journal: [], suivi: {}, onglet: null, proprietes: {}, erreurs: [], appels: [], versionContenu: 37, recuLe: RECU_LE };
  const noter = (nom, fn) => (...arguments_) => { etat.appels.push(nom); return fn(...arguments_); };
  const dependances = {
    verifierSession: () => 'compte-A',
    maintenant: () => etat.recuLe,
    lireVersionContenu: () => etat.versionContenu,
    lireQuestionsConnues: () => QUESTIONS,
    sousVerrou: (fn) => fn(),
    lireSuivi: (compte) => etat.suivi[compte] ?? [],
    ecrireSuivi: noter('ecrireSuivi', (compte, _, morceaux) => { etat.suivi[compte] = morceaux; }),
    ajouterAuJournal: noter('ajouterAuJournal', (_, lignes) => { etat.journal.push(...lignes); }),
    lireEloOfficiel: () => null,
    lireEtatDeLInterne: () => ({ progression: [], rencontres: [] }),
    listerTraitementsDerives: () => [],
    journaliserErreur: (contexte, erreur) => etat.erreurs.push({ contexte, erreur }),
    lireReferencesDesQuestions: noter('lireReferencesDesQuestions', () => REFERENCES),
    lireEnTeteDesSignalements: noter('lireEnTeteDesSignalements', () => etat.onglet?.enTete ?? null),
    lireSignalements: noter('lireSignalements', (compte) => {
      const lignes = etat.onglet?.lignes ?? [];
      return {
        ids: lignes.map((l) => l[0]),
        existants: lignes.filter((l) => l[2] === compte).map((l) => ({ auteur: l[2], question: l[4], message: sansProtection(l[7]), reponseProposee: sansProtection(l[8]) })),
      };
    }),
    ajouterSignalements: noter('ajouterSignalements', (lignes) => {
      etat.onglet ??= { enTete: [...S.EN_TETE_SIGNALEMENTS], lignes: [] };
      etat.onglet.lignes.push(...lignes);
    }),
    noterSignalementsPerdus: noter('noterSignalementsPerdus', () => {}),
    ...surcharge,
  };
  return { etat, dependances, traiter: (m) => S.traiterSynchronisation(m, dependances) };
}
