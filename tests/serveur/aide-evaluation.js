// Doublure en mémoire des dépendances du pré-test et du post-test (lot-313.md) : données fictives seulement.
import { chargerServeur } from './charger-serveur.js';

export const S = chargerServeur();

const q = (ID, meca, fait, champ, propre, leurres) => ({
  ID, 'Mécanique': meca, Fait: fait, Champ: champ, 'Réponse propre': propre, Leurres: leurres, 'Simplifiée': 'non', 'Énoncé': 'Énoncé fictif ' + ID,
});

export const PAQUET = {
  questions: [
    q('Q-000001', 'swipe', 'Faits_fictifs:FF-01', 'Colonne A', '', ''),
    q('Q-000002', 'qcu', 'Faits_fictifs:FF-01', 'Colonne A', 'Réponse propre A', 'Leurre 1'),
    q('Q-000003', 'qcm', 'Faits_fictifs:FF-01', 'Colonne A', 'Réponse 3;Réponse 4', 'Leurre 2'),
    q('Q-000004', 'tri', 'Faits_fictifs:FF-01;Faits_fictifs:FF-02', 'Colonne A', '', ''),
  ],
  faits: { Faits_fictifs: [{ ID: 'FF-01', 'Colonne A': 'Valeur A1' }, { ID: 'FF-02', 'Colonne A': 'Valeur A3' }] },
};

export const REGLAGES_DU_NIVEAU = JSON.stringify({ v: 1, correspondances: { 'Faits_fictifs:Colonne A': { 'Valeur A1': 'Réponse 1', 'Valeur A3': 'Réponse 2' } } });

export const REPONSES_JUSTES = {
  'Q-000001': 'Réponse 1',
  'Q-000002': 'Réponse propre A',
  'Q-000003': ['Réponse 4', 'Réponse 3'],
  'Q-000004': ['Réponse 1', 'Réponse 2'],
};

export const niveauDeTest = (ID, extra = {}) => ({ valeurs: { ID, Type: 'test', Titre: 'Test fictif', Consigne: '', 'Réglages': REGLAGES_DU_NIVEAU, 'Archivé le': '', ...extra } });
export const composition = (idNiveau, ids) => ids.map((id, i) => ({ valeurs: { ID: `CMP-${idNiveau}-${i}`, Niveau: idNiveau, Question: id, Ordre: String(i + 1), 'Archivé le': '' } }));

export function monde(surcharge = {}) {
  const etat = {
    instant: '2026-11-03T12:00:00.000Z',
    jour: null,
    profils: [{ numero: 2, valeurs: { 'ID compte': 'compte-A', 'Consentement le': '2026-11-01T10:00:00.000Z', 'Pré-test le': '', 'Post-test le': '' } }],
    suivi: {},
    journal: [],
    reglages: {
      'evaluation.post_test.ouvertures': '04-10;10-10',
      'evaluation.post_test.clotures': '04-20;10-20',
      'evaluation.post_test.delai_min_jours': '60',
    },
    interne: true,
    niveaux: [niveauDeTest('NIV-0900')],
    composition: composition('NIV-0900', PAQUET.questions.map((x) => x.ID)),
    paquet: PAQUET,
    erreurs: [],
    cellules: [],
    traitements: [],
    lecturesDuRole: 0,
    lecturesDuPaquet: 0,
    verrous: 0,
  };
  const dependances = {
    lireProfils: () => etat.profils,
    ecrireCelluleDeProfils: (numero, colonne, valeur) => {
      etat.cellules.push({ numero, colonne, valeur });
      etat.profils.find((l) => l.numero === numero).valeurs[colonne] = valeur;
    },
    lireSuivi: (compte) => etat.suivi[compte] || [],
    ecrireSuivi: (compte, recuLe, morceaux) => { etat.suivi[compte] = morceaux; },
    lireReglagesDeLEvaluation: () => etat.reglages,
    estInterne: () => { etat.lecturesDuRole += 1; return etat.interne; },
    lireNiveaux: () => etat.niveaux,
    lireComposition: () => etat.composition,
    lirePaquetInternes: () => { etat.lecturesDuPaquet += 1; return { versionContenu: 37, paquet: etat.paquet }; },
    aujourdhui: () => etat.jour ?? S.jourEnGuadeloupe(etat.instant),
    maintenant: () => etat.instant,
    sousVerrou: (fn) => { etat.verrous += 1; return fn(); },
    ajouterAuJournal: (annee, lignes) => { etat.journal.push(...lignes); },
    listerTraitementsDerives: () => etat.traitements,
    journaliserErreur: (contexte, erreur) => etat.erreurs.push({ contexte, code: S.codeDeLErreur(erreur) }),
    ...surcharge,
  };
  return { etat, dependances };
}

export function messageDeRendu(mode, partie, ids = PAQUET.questions.map((x) => x.ID), extra = {}) {
  return {
    action: 'rendreEvaluation', session: 's', mode, partie, niveau: 'NIV-0900', versionContenu: 37,
    reponses: ids.map((id) => ({ question: id, reponse: REPONSES_JUSTES[id], temps: 900, reponsesProposees: 2, dateTelephone: '2026-11-03T11:59:00.000Z' })),
    ecartees: [],
    ...extra,
  };
}
