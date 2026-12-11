// Contenu brut fictif d'essai du filtre et ce que les deux paquets doivent en garder (lot-306.md § 8.1, plus l'onglet Sources du lot 214).
// Données fictives uniquement : aucun contenu médical.

const EN_TETES_DU_CONTENU_FICTIF = {
  Mondes: ['ID', 'Parcours', 'Ordre', 'Nom', 'Visible', 'Milieu', 'Étoiles pour le boss', 'Seuil du boss', 'Questions du boss', 'Archivé le', 'Modifié le', 'Modifié par'],
  Niveaux: ['ID', 'Monde', 'Ordre', 'Type', 'Mécanique', 'Titre', 'Consigne', 'Simplifié', 'Certitude', 'Réglages', 'Archivé le', 'Modifié le', 'Modifié par'],
  Composition: ['ID', 'Niveau', 'Question', 'Ordre', 'Archivé le', 'Modifié le', 'Modifié par'],
  Questions: ['ID', 'Monde', 'Mécanique', 'Énoncé', 'Fait', 'Champ', 'Réponse propre', 'Leurres', 'Explication', 'Simplifiée', 'Palier', 'Plancher', 'Origine', 'Lignes posées', 'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur', 'Archivé le', 'Modifié le', 'Modifié par'],
  Reglages: ['Clé', 'Valeur', 'Description', 'Modifié le', 'Modifié par'],
  Sources: ['ID', 'Source', 'Version', 'Fichier', 'Usage dans le tableur', 'Archivé le', 'Modifié le', 'Modifié par'],
  Faits_fictifs: ['ID', 'Libellé', 'Colonne A', 'Colonne B', 'Source', 'Page', 'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur', 'Champs validés', 'Archivé le', 'Modifié le', 'Modifié par'],
};

// Lignes citées par la spec ; toute colonne non citée est vide.
const LIGNES_DU_CONTENU_FICTIF = {
  Mondes: [
    { ID: 'MON-01', Visible: 'oui' },
    { ID: 'MON-02', Visible: 'non' },
    { ID: 'MON-03', Visible: 'oui', 'Archivé le': '2027-01-02' },
  ],
  Niveaux: [
    { ID: 'NIV-0001', Monde: 'MON-01', Type: 'normal' },
    { ID: 'NIV-0002', Monde: 'MON-02', Type: 'normal' },
    { ID: 'NIV-0003', Monde: 'MON-01', Type: 'test' },
    { ID: 'NIV-0004', Monde: 'MON-01', Type: 'normal', 'Archivé le': '2027-01-02' },
    { ID: 'NIV-0005', Monde: 'MON-01', Type: 'boss' },
  ],
  Composition: [
    { ID: 'CMP-000001', Niveau: 'NIV-0001', Question: 'Q-000001' },
    { ID: 'CMP-000002', Niveau: 'NIV-0001', Question: 'Q-000002' },
    { ID: 'CMP-000003', Niveau: 'NIV-0001', Question: 'Q-000004' },
    { ID: 'CMP-000004', Niveau: 'NIV-0002', Question: 'Q-000006' },
    { ID: 'CMP-000005', Niveau: 'NIV-0001', Question: 'Q-000009', 'Archivé le': '2027-01-02' },
    { ID: 'CMP-000006', Niveau: 'NIV-0003', Question: 'Q-000001' },
    { ID: 'CMP-000007', Niveau: 'NIV-0005', Question: 'Q-000003' },
  ],
  Questions: [
    { ID: 'Q-000001', Fait: 'Faits_fictifs:FF-01', Champ: 'Colonne A' },
    { ID: 'Q-000002', Statut: 'À valider', Fait: 'Faits_fictifs:FF-01', Champ: 'Colonne A' },
    { ID: 'Q-000003', Fait: 'Faits_fictifs:FF-03', Champ: 'Colonne A' },
    { ID: 'Q-000004', Fait: 'Faits_fictifs:FF-02', Champ: 'Colonne A' },
    { ID: 'Q-000005', Fait: 'Faits_fictifs:FF-02', Champ: 'Colonne B' },
    { ID: 'Q-000006', Monde: 'MON-02', Fait: 'Faits_fictifs:FF-05', Champ: 'Colonne A' },
    { ID: 'Q-000007', 'Archivé le': '2027-01-02', Fait: 'Faits_fictifs:FF-01', Champ: 'Colonne A' },
    { ID: 'Q-000008', Fait: 'Faits_fictifs:FF-04', Champ: 'Colonne A' },
    { ID: 'Q-000009', Fait: 'Faits_fictifs:FF-01;Faits_fictifs:FF-02', Champ: 'Colonne A' },
    { ID: 'Q-000010', Fait: 'Faits_fictifs:FF-01;Faits_fictifs:FF-06', Champ: 'Colonne A;Colonne B' },
    { ID: 'Q-000011', Fait: 'Faits_fictifs:FF-01;Faits_fictifs:FF-03', Champ: 'Colonne A' },
    { ID: 'Q-000012', Fait: 'Faits_fictifs:FF-99', Champ: 'Colonne A' },
    { ID: 'Q-000013', Fait: 'texte sans deux-points', Champ: 'Colonne A' },
    { ID: 'Q-000014', Fait: 'Faits_fictifs:FF-01', Champ: 'Colonne Z' },
    { ID: 'Q-000015', Fait: 'Onglet_absent:XX-01', Champ: 'Colonne A' },
    { ID: 'Q-000016', Monde: 'MON-03', Fait: 'Faits_fictifs:FF-01', Champ: 'Colonne A' },
    { ID: 'Q-000017', Statut: 'À corriger', Fait: 'Faits_fictifs:FF-01', Champ: 'Colonne A' },
    { ID: 'Q-000018', Fait: 'Questions:Q-000001', Champ: 'Énoncé' },
  ],
  Reglages: [
    { 'Clé': 'contenu.version', Valeur: '1' },
    { 'Clé': 'etoiles.seuil_1', Valeur: '60' },
    { 'Clé': 'etoiles.seuil_2', Valeur: '80' },
    { 'Clé': 'etoiles.seuil_3', Valeur: '100' },
    { 'Clé': 'reglage.fictif', Valeur: 'Valeur fictive' },
    { 'Clé': 'reglage.vide', Valeur: '' },
  ],
  Sources: [
    { ID: 'S1', Source: 'Référentiel fictif', Version: '1' },
    { ID: 'S2', Source: 'Autre référentiel fictif', Version: '2', 'Archivé le': '2027-01-02' },
  ],
  Faits_fictifs: [
    { ID: 'FF-01', 'Libellé': 'Bactérie A', Statut: 'Validé' },
    { ID: 'FF-02', 'Libellé': 'Bactérie B', Statut: 'À valider', 'Champs validés': 'Libellé;Colonne A' },
    { ID: 'FF-03', 'Libellé': 'Bactérie C', Statut: 'À valider' },
    { ID: 'FF-04', 'Libellé': 'Bactérie D', Statut: 'Validé', 'Archivé le': '2027-01-02' },
    { ID: 'FF-05', 'Libellé': 'Bactérie E', Statut: 'Validé' },
    { ID: 'FF-06', 'Libellé': 'Antibiotique X', Statut: 'À corriger', 'Champs validés': 'Colonne B' },
  ],
};

// Complète une ligne citée : valeurs communes de son onglet, puis colonnes vides.
function ligneDuContenuFictif(nomOnglet, citee, position) {
  const n = position + 1;
  const communes = {};
  if (nomOnglet === 'Questions') {
    communes.Monde = 'MON-01';
    communes.Statut = 'Validé';
  } else if (nomOnglet === 'Reglages') {
    communes.Description = 'Description fictive';
    communes['Modifié le'] = '2027-01-01';
    communes['Modifié par'] = 'auteur-fictif';
  } else if (nomOnglet === 'Faits_fictifs') {
    communes['Colonne A'] = `Valeur A${n}`;
    communes['Colonne B'] = `Valeur B${n}`;
    communes.Source = 'S1';
    communes.Page = String(n);
    communes['Validé par'] = 'validateur-fictif';
  }
  const valeurs = {};
  for (const colonne of EN_TETES_DU_CONTENU_FICTIF[nomOnglet]) {
    if (Object.prototype.hasOwnProperty.call(citee, colonne)) valeurs[colonne] = citee[colonne];
    else if (Object.prototype.hasOwnProperty.call(communes, colonne)) valeurs[colonne] = communes[colonne];
    else valeurs[colonne] = '';
  }
  return { numero: position + 2, valeurs };
}

function ongletDuContenuFictif(nomOnglet) {
  return {
    enTete: [...EN_TETES_DU_CONTENU_FICTIF[nomOnglet]],
    lignes: LIGNES_DU_CONTENU_FICTIF[nomOnglet].map((citee, position) => ligneDuContenuFictif(nomOnglet, citee, position)),
  };
}

function contenuFictifDEssai() {
  return {
    mondes: ongletDuContenuFictif('Mondes'),
    niveaux: ongletDuContenuFictif('Niveaux'),
    composition: ongletDuContenuFictif('Composition'),
    questions: ongletDuContenuFictif('Questions'),
    reglages: ongletDuContenuFictif('Reglages'),
    sources: ongletDuContenuFictif('Sources'),
    faits: { Faits_fictifs: ongletDuContenuFictif('Faits_fictifs') },
  };
}

// Identifiants attendus par section, dans l'ordre de la feuille ; pour les faits, l'identifiant et ses colonnes.
function attenduDuContenuFictif() {
  const toutesFaits = EN_TETES_DU_CONTENU_FICTIF.Faits_fictifs;
  const reglages = {
    'contenu.version': '1',
    'etoiles.seuil_1': '60',
    'etoiles.seuil_2': '80',
    'etoiles.seuil_3': '100',
    'reglage.fictif': 'Valeur fictive',
    'reglage.vide': '',
  };
  const sources = [{ ID: 'S1', Source: 'Référentiel fictif', Version: '1' }];
  return {
    internes: {
      mondes: ['MON-01'],
      niveaux: ['NIV-0001', 'NIV-0005'],
      questions: ['Q-000001', 'Q-000004', 'Q-000009', 'Q-000010'],
      composition: ['CMP-000001', 'CMP-000003'],
      faits: {
        Faits_fictifs: [
          { ID: 'FF-01', colonnes: ['ID', 'Libellé', 'Colonne A', 'Colonne B', 'Source', 'Page'] },
          { ID: 'FF-02', colonnes: ['ID', 'Libellé', 'Colonne A'] },
          { ID: 'FF-06', colonnes: ['ID', 'Colonne B'] },
        ],
      },
      compositionPrevue: { 'NIV-0001': 3, 'NIV-0005': 1 },
      reglages,
      sources,
      especes: [],
    },
    admin: {
      mondes: ['MON-01', 'MON-02'],
      niveaux: ['NIV-0001', 'NIV-0002', 'NIV-0005'],
      questions: [
        'Q-000001', 'Q-000002', 'Q-000003', 'Q-000004', 'Q-000005', 'Q-000006', 'Q-000008', 'Q-000009', 'Q-000010',
        'Q-000011', 'Q-000012', 'Q-000013', 'Q-000014', 'Q-000015', 'Q-000016', 'Q-000017', 'Q-000018',
      ],
      composition: ['CMP-000001', 'CMP-000002', 'CMP-000003', 'CMP-000004', 'CMP-000007'],
      faits: {
        Faits_fictifs: ['FF-01', 'FF-02', 'FF-03', 'FF-05', 'FF-06'].map((ID) => ({ ID, colonnes: [...toutesFaits] })),
      },
      compositionPrevue: { 'NIV-0001': 3, 'NIV-0002': 1, 'NIV-0005': 1 },
      reglages: { ...reglages },
      sources: sources.map((ligne) => ({ ...ligne })),
      especes: [],
    },
    motifs: {
      'Q-000001': [],
      'Q-000002': ['question_non_validee'],
      'Q-000003': ['fait_non_valide'],
      'Q-000004': [],
      'Q-000005': ['fait_non_valide'],
      'Q-000006': ['monde_invisible'],
      'Q-000008': ['fait_archive'],
      'Q-000009': [],
      'Q-000010': [],
      'Q-000011': ['fait_non_valide'],
      'Q-000012': ['fait_introuvable'],
      'Q-000013': ['reference_illisible'],
      'Q-000014': ['champ_introuvable'],
      'Q-000015': ['fait_introuvable'],
      'Q-000016': ['monde_archive'],
      'Q-000017': ['question_non_validee'],
      'Q-000018': ['reference_illisible'],
    },
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    EN_TETES_DU_CONTENU_FICTIF,
    LIGNES_DU_CONTENU_FICTIF,
    ligneDuContenuFictif,
    ongletDuContenuFictif,
    contenuFictifDEssai,
    attenduDuContenuFictif,
  };
}
