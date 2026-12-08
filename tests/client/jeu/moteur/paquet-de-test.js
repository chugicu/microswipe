// Paquet fictif des tests du moteur de niveaux (lot-201.md § 8.1) ; aucun contenu médical. Indépendant du jeu du lot 102.

export const ONGLET = 'Faits_fictifs';

// Bloc du § 6.3, avec une clé inconnue du moteur, qui doit être ignorée.
export const REGLAGES_A = JSON.stringify({
  v: 1,
  correspondances: {
    'Faits_fictifs:Colonne A': { 'Valeur A1': 'Réponse 1', 'Valeur A2': 'Réponse 1', 'Valeur A3': 'Réponse 2' },
    'Faits_fictifs:Colonne B': { 'Valeur B1': 'oui', 'Valeur B2': 'non' },
  },
  directions: { gauche: 'Réponse 1' },
});

const ref = (ids) => ids.split(';').map((id) => `${ONGLET}:${id}`).join(';');

function question(id, mecanique, fait, champ, autres = {}) {
  return {
    ID: id,
    Monde: 'MON-01',
    'Mécanique': mecanique,
    'Énoncé': `Énoncé fictif ${id}`,
    Fait: fait,
    Champ: champ,
    'Réponse propre': '',
    Leurres: '',
    'Simplifiée': 'non',
    ...autres,
  };
}

function niveau(id, type, reglages, autres = {}) {
  return { ID: id, Monde: 'MON-01', Ordre: '1', Type: type, 'Simplifié': 'non', 'Réglages': reglages, ...autres };
}

let numeroDeComposition = 0;
function composition(idNiveau, lignes) {
  return lignes.map(([idQuestion, ordre]) => {
    numeroDeComposition += 1;
    return { ID: `CMP-${String(numeroDeComposition).padStart(6, '0')}`, Niveau: idNiveau, Question: idQuestion, Ordre: ordre };
  });
}

// Attendu de chaque question avec REGLAGES_A : un tableau de réponses, ou le motif d'écart.
export const ATTENDU_DES_QUESTIONS = {
  'Q-000001': ['Réponse 1'],
  'Q-000002': ['Réponse 1'],
  'Q-000003': ['Réponse 2'],
  'Q-000004': 'valeur_sans_correspondance',
  'Q-000005': ['Réponse 2'],
  'Q-000006': ['Réponse propre A'],
  'Q-000007': ['Réponse 1', 'Réponse 1', 'Réponse 2'],
  'Q-000008': ['Réponse 1', 'oui'],
  'Q-000009': 'mecanique_inconnue',
  'Q-000010': 'reference_illisible',
  'Q-000011': 'champ_illisible',
  'Q-000012': 'fait_absent',
  'Q-000013': 'champ_absent',
  'Q-000014': 'reponse_indeterminee',
  'Q-000015': 'reponse_propre_illisible',
  'Q-000016': 'leurre_egal_reponse',
  'Q-000017': 'valeur_sans_correspondance',
  'Q-000018': ['oui'],
};

// Un nouvel objet à chaque appel : un test ne peut pas en abîmer un autre.
export function paquetDeTest() {
  numeroDeComposition = 0;
  return {
    type: 'internes',
    versionContenu: 1,
    genereLe: '2026-12-06T00:00:00Z',
    mondes: [{ ID: 'MON-01', Nom: 'Monde fictif 1' }],
    niveaux: [
      niveau('NIV-0001', 'normal', REGLAGES_A),
      niveau('NIV-0002', 'normal', REGLAGES_A),
      niveau('NIV-0003', 'normal', "ceci n'est pas du JSON"),
      niveau('NIV-0004', 'boss', REGLAGES_A),
      niveau('NIV-0005', 'normal', REGLAGES_A),
      niveau('NIV-0006', 'révélation', ''),
      niveau('NIV-0007', 'normal', REGLAGES_A),
      niveau('NIV-0008', 'normal', ''),
    ],
    composition: [
      ...composition('NIV-0001', [['Q-000001', '1'], ['Q-000002', '2'], ['Q-000003', '3'], ['Q-000004', '4']]),
      ...composition('NIV-0002', [['Q-000018', '1'], ['Q-000005', '2']]),
      ...composition('NIV-0003', [['Q-000001', '1'], ['Q-000006', '2']]),
      ...composition('NIV-0004', [['Q-000001', '1'], ['Q-000002', '2'], ['Q-000003', '3'], ['Q-000018', '4'], ['Q-000006', '5'], ['Q-000007', '6']]),
      ...composition('NIV-0005', [['Q-000004', '1']]),
      ...composition('NIV-0007', [['Q-000003', '2'], ['Q-000001', '1'], ['Q-000002', ''], ['Q-000018', '2'], ['Q-000001', '5']]),
      ...composition('NIV-0008', [['Q-000001', '1'], ['Q-000006', '2']]),
    ],
    questions: [
      question('Q-000001', 'swipe', ref('FF-01'), 'Colonne A'),
      question('Q-000002', 'swipe', ref('FF-02'), 'Colonne A'),
      question('Q-000003', 'swipe', ref('FF-03'), 'Colonne A'),
      question('Q-000004', 'swipe', ref('FF-04'), 'Colonne A'),
      question('Q-000005', 'swipe', ref('FF-04'), 'Colonne A', { 'Réponse propre': 'Réponse 2', 'Simplifiée': 'oui' }),
      question('Q-000006', 'qcu', ref('FF-01'), 'Colonne A', { 'Réponse propre': 'Réponse propre A', Leurres: 'Leurre 1;Leurre 2;Leurre 3' }),
      question('Q-000007', 'tri', ref('FF-01;FF-02;FF-03'), 'Colonne A'),
      question('Q-000008', 'tri', ref('FF-01;FF-03'), 'Colonne A;Colonne B'),
      question('Q-000009', 'inconnue', ref('FF-01'), 'Colonne A'),
      question('Q-000010', 'swipe', 'texte sans deux-points', 'Colonne A'),
      question('Q-000011', 'tri', ref('FF-01;FF-02;FF-03'), 'Colonne A;Colonne B'),
      question('Q-000012', 'swipe', ref('FF-99'), 'Colonne A'),
      question('Q-000013', 'swipe', ref('FF-06'), 'Colonne A'),
      question('Q-000014', 'swipe', ref('FF-01;FF-02'), 'Colonne A'),
      question('Q-000015', 'tri', ref('FF-01;FF-02'), 'Colonne A', { 'Réponse propre': 'Réponse 1' }),
      question('Q-000016', 'qcu', ref('FF-01'), 'Colonne A', { 'Réponse propre': 'Réponse propre A', Leurres: 'Leurre 1;Réponse propre A' }),
      question('Q-000017', 'swipe', ref('FF-05'), 'Colonne A'),
      question('Q-000018', 'swipe', ref('FF-01'), 'Colonne B'),
    ],
    faits: {
      [ONGLET]: [
        { ID: 'FF-01', 'Colonne A': 'Valeur A1', 'Colonne B': 'Valeur B1' },
        { ID: 'FF-02', 'Colonne A': 'Valeur A2', 'Colonne B': 'Valeur B2' },
        { ID: 'FF-03', 'Colonne A': 'Valeur A3', 'Colonne B': 'Valeur B1' },
        { ID: 'FF-04', 'Colonne A': 'Valeur A9', 'Colonne B': 'Valeur B2' },
        { ID: 'FF-05', 'Colonne A': '', 'Colonne B': 'Valeur B1' },
        { ID: 'FF-06', 'Colonne B': 'Valeur B2' },
      ],
    },
    compositionPrevue: {
      'NIV-0001': 5, 'NIV-0002': 2, 'NIV-0003': 2, 'NIV-0004': 6,
      'NIV-0005': 1, 'NIV-0006': 0, 'NIV-0007': 5, 'NIV-0008': 2,
    },
    reglages: { 'etoiles.seuil_1': '60', 'etoiles.seuil_2': '80', 'etoiles.seuil_3': '100' },
  };
}

// Saisie par défaut des tests (§ 8) : temps 1000, deux réponses proposées.
export function saisie(reponse, autres = {}) {
  return { reponse, temps: 1000, reponsesProposees: 2, ...autres };
}

// Suite fixe de tirages, pour un `aleatoire` reproductible.
export function suiteFixe(valeurs) {
  let i = 0;
  return () => valeurs[i++];
}

// Lève-t-elle l'erreur de jeu attendue ?
export const avecCode = (code) => (erreur) => erreur instanceof Error && erreur.code === code && erreur.message === code;

// Les 12 champs de l'événement de réponse, dans l'ordre (lot-309.md § 4).
export const CHAMPS_EVENEMENT = [
  'question', 'mode', 'niveau', 'partie', 'questionsDeLaPartie', 'resultat',
  'reponseDonnee', 'temps', 'reponsesProposees', 'certitude', 'reTest', 'modeTest',
];
