// Constantes et plan de la conversion du tableur en fichier Contenu (lot-305.md § 6.2 et § 6.3).
// Avec tableur-fictif.js, seul fichier du serveur à contenir des noms d'onglets et de colonnes de faits.
// Au niveau du fichier : des littéraux seulement (lot-301.md § 6.2, règle 1) ; les quatre colonnes de validation sont donc écrites dans chaque entrée.

const LIGNE_D_EN_TETE_DU_TABLEUR = 4;
const SUFFIXE_DE_COLONNE_CALCULEE = '(formule)';
const COLONNES_DE_VALIDATION_DU_TABLEUR = ['Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur'];
const COLONNE_DES_CHAMPS_VALIDES = 'Champs validés';
const COLONNES_COMMUNES_AJOUTEES = ['Archivé le', 'Modifié le', 'Modifié par'];
const STATUTS_DU_TABLEUR = ['À valider', 'Validé', 'À corriger'];
const AUTEUR_DE_LA_CONVERSION = 'conversion';
const COLONNE_ID_ESPECE = 'ID espèce';
const SEPARATEUR_DES_ID_ESPECE = ';';
// Texte d'une expression régulière : elle se construit dans la fonction qui s'en sert.
const FORME_D_IDENTIFIANT = '^[A-Z]+-?[0-9]+$';
const REFERENCE_DES_ESPECES = { onglet: 'Especes', identifiant: 'ID', libelle: 'Taxon (libellé CASFM)' };
const REFERENCE_DES_SOURCES = { onglet: 'Sources', identifiant: 'ID' };
const ONGLETS_NON_REPRIS = ['Lisez-moi', 'RN_matrice', 'Antibiogrammes_vue', 'Ecarts_ancien_tableur', 'Controles'];
const REGLAGES_CREES_PAR_LA_CONVERSION = [
  { cle: 'etoiles.seuil_1', description: 'Score minimal, en pourcentage, pour 1 étoile' },
  { cle: 'etoiles.seuil_2', description: 'Score minimal, en pourcentage, pour 2 étoiles' },
  { cle: 'etoiles.seuil_3', description: 'Score minimal, en pourcentage, pour 3 étoiles' },
];
const ETATS_DE_CONVERSION = ['en_cours', 'terminee'];
const GRAVITES = ['bloquant', 'ecart', 'anomalie'];

// Cinq onglets créés avec leur seul en-tête (schéma § 3.1, § 3.2, § 3.4, § 3.6, § 3.10).
const ONGLETS_CREES_VIDES = [
  {
    onglet: 'Mondes',
    enTete: ['ID', 'Parcours', 'Ordre', 'Nom', 'Visible', 'Milieu', 'Étoiles pour le boss', 'Seuil du boss', 'Questions du boss', 'Archivé le', 'Modifié le', 'Modifié par'],
  },
  {
    onglet: 'Niveaux',
    enTete: ['ID', 'Monde', 'Ordre', 'Type', 'Mécanique', 'Titre', 'Consigne', 'Simplifié', 'Certitude', 'Réglages', 'Archivé le', 'Modifié le', 'Modifié par'],
  },
  {
    onglet: 'Composition',
    enTete: ['ID', 'Niveau', 'Question', 'Ordre', 'Archivé le', 'Modifié le', 'Modifié par'],
  },
  {
    onglet: 'Questions',
    enTete: ['ID', 'Monde', 'Mécanique', 'Énoncé', 'Fait', 'Champ', 'Réponse propre', 'Leurres', 'Explication', 'Simplifiée', 'Palier', 'Plancher', 'Origine', 'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur', 'Archivé le', 'Modifié le', 'Modifié par'],
  },
  {
    onglet: 'Notions',
    enTete: ['ID', 'Thème', 'Énoncé du fait', 'Source', 'Page', 'Remarque', 'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur', 'Champs validés', 'Archivé le', 'Modifié le', 'Modifié par'],
  },
];

// Les douze onglets de saisie, dans l'ordre d'écriture.
const PLAN_DE_CONVERSION = [
  {
    onglet: 'Sources',
    identifiant: { colonne: 'ID' },
    colonnes: ['ID', 'Source', 'Version', 'Fichier', 'Usage dans le tableur'],
    facultatives: [],
    taxon: null,
    sources: [],
    validation: false,
    lignesEcartees: ['S7'],
    cleNaturelle: null,
  },
  {
    onglet: 'Vocabulaire',
    identifiant: { colonne: 'ID', prefixe: 'VOC-', chiffres: 2 },
    colonnes: ['ID', 'Domaine', 'Code', 'Signification', 'Source'],
    facultatives: [],
    taxon: null,
    sources: ['Source'],
    validation: false,
    lignesEcartees: [],
    cleNaturelle: ['Domaine', 'Code'],
  },
  {
    onglet: 'Especes',
    identifiant: { colonne: 'ID' },
    colonnes: [
      'ID', 'Taxon (libellé CASFM)', 'Genre', 'Famille', 'Ordre', 'Gram', 'Forme', 'Catégorie Gram Swipe (niveau 2)', 'Aérobiose',
      'Groupe β-lactamines (entérobactéries)', 'Groupe (libellé)', 'Source du groupe', 'Espèces incluses',
      'Dans un tableau de résistances spécifiques', 'Remarque', 'Sources de l\'identité',
      'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur',
    ],
    facultatives: [],
    taxon: null,
    sources: ['Sources de l\'identité'],
    validation: true,
    lignesEcartees: [],
    cleNaturelle: null,
  },
  {
    onglet: 'RN_communes',
    identifiant: { colonne: 'ID' },
    colonnes: [
      'ID', 'Taxons concernés', 'ID espèce', 'Antibiotique ou classe', 'Valeur', 'Remarque', 'Source', 'Page', 'Confiance de l\'extraction',
      'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur',
    ],
    facultatives: ['ID espèce'],
    taxon: 'Taxons concernés',
    sources: ['Source'],
    validation: true,
    lignesEcartees: [],
    cleNaturelle: null,
  },
  {
    onglet: 'RN_specifiques',
    identifiant: { colonne: 'ID' },
    colonnes: [
      'ID', 'Taxon', 'ID espèce', 'Antibiotique', 'Valeur', 'Note du CASFM', 'Source', 'Page', 'Confiance de l\'extraction',
      'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur',
    ],
    facultatives: ['ID espèce'],
    taxon: 'Taxon',
    sources: ['Source'],
    validation: true,
    lignesEcartees: [],
    cleNaturelle: null,
  },
  {
    onglet: 'Phenotypes',
    identifiant: { colonne: 'ID' },
    colonnes: [
      'ID', 'Phénotype', 'Mécanisme (résumé)', 'Classe d\'Ambler (hors CASFM)', 'Conséquences sur l\'antibiogramme (résumé)',
      'Détection (résumé)', 'Règles liées', 'Antibiogrammes types', 'Source', 'Pages CASFM',
      'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur',
    ],
    facultatives: ['Source'],
    taxon: null,
    sources: ['Source'],
    validation: true,
    lignesEcartees: [],
    cleNaturelle: null,
  },
  {
    onglet: 'Regles',
    identifiant: { colonne: 'ID' },
    colonnes: [
      'ID', 'Catégorie', 'S\'applique à', 'Molécules concernées', 'Action', 'Résumé de la règle', 'Source', 'Pages CASFM',
      'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur',
    ],
    facultatives: ['Source'],
    taxon: null,
    sources: ['Source'],
    validation: true,
    lignesEcartees: [],
    cleNaturelle: null,
  },
  {
    onglet: 'Antibiogrammes_types',
    identifiant: { colonne: 'ID', prefixe: 'ABL-', chiffres: 3 },
    colonnes: [
      'ID', 'Profil', 'Phénotype', 'Mécanisme (titre CASFM)', 'Fréquence', 'Antibiotique', 'Résultat brut', 'CMI (mg/L)',
      'Interprétation rendue', 'Remarque de transcription', 'Source', 'Page', 'Confiance de l\'extraction',
      'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur',
    ],
    facultatives: [],
    taxon: null,
    sources: ['Source'],
    validation: true,
    lignesEcartees: [],
    cleNaturelle: ['Profil', 'Antibiotique'],
  },
  {
    onglet: 'Concentrations_critiques',
    identifiant: { colonne: 'ID' },
    colonnes: [
      'ID', 'Famille', 'Section', 'Libellé CASFM', 'Molécule', 'Restriction (taxon ou indication)', 'CMI S ≤ (mg/L)', 'CMI R > (mg/L)',
      'ZIT CMI', 'Charge du disque (µg)', 'Diamètre S ≥ (mm)', 'Diamètre R < (mm)', 'ZIT diamètre', 'Renvois de notes',
      'Remarque (résumé)', 'Source', 'Page', 'EUCAST v16.1 : libellé', 'EUCAST CMI S ≤', 'EUCAST CMI R >',
      'EUCAST diamètre S ≥', 'EUCAST diamètre R <', 'Remarque EUCAST', 'Confiance de l\'extraction',
      'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur',
    ],
    facultatives: [],
    taxon: null,
    sources: ['Source'],
    validation: true,
    lignesEcartees: [],
    cleNaturelle: null,
  },
  {
    onglet: 'Molecules_a_tester',
    identifiant: { colonne: 'ID' },
    colonnes: [
      'ID', 'Taxon', 'ID espèce', 'Liste', 'Molécule', 'Note du CASFM', 'Remarque de transcription', 'Source', 'Page', 'Confiance de l\'extraction',
      'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur',
    ],
    facultatives: ['ID espèce'],
    taxon: 'Taxon',
    sources: ['Source'],
    validation: true,
    lignesEcartees: [],
    cleNaturelle: null,
  },
  {
    onglet: 'Posologies_CASFM',
    identifiant: { colonne: 'ID' },
    colonnes: [
      'ID', 'Famille', 'Molécule', 'Schéma n°', 'Posologie standard', 'Forte posologie', 'Situations particulières (résumé)',
      'Source', 'Page', 'Confiance de l\'extraction',
      'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur',
    ],
    facultatives: [],
    taxon: null,
    sources: ['Source'],
    validation: true,
    lignesEcartees: [],
    cleNaturelle: null,
  },
  {
    onglet: 'Posologies_EUCAST',
    identifiant: { colonne: 'ID' },
    colonnes: [
      'ID', 'Famille', 'Molécule (EUCAST)', 'Standard dosage', 'High dosage', 'Uncomplicated UTI', 'Special situations', 'Source', 'Emplacement',
      'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur',
    ],
    facultatives: [],
    taxon: null,
    sources: ['Source'],
    validation: true,
    lignesEcartees: [],
    cleNaturelle: null,
  },
];

if (typeof module !== 'undefined') {
  module.exports = {
    LIGNE_D_EN_TETE_DU_TABLEUR,
    SUFFIXE_DE_COLONNE_CALCULEE,
    COLONNES_DE_VALIDATION_DU_TABLEUR,
    COLONNE_DES_CHAMPS_VALIDES,
    COLONNES_COMMUNES_AJOUTEES,
    STATUTS_DU_TABLEUR,
    AUTEUR_DE_LA_CONVERSION,
    COLONNE_ID_ESPECE,
    SEPARATEUR_DES_ID_ESPECE,
    FORME_D_IDENTIFIANT,
    REFERENCE_DES_ESPECES,
    REFERENCE_DES_SOURCES,
    ONGLETS_NON_REPRIS,
    REGLAGES_CREES_PAR_LA_CONVERSION,
    ETATS_DE_CONVERSION,
    GRAVITES,
    ONGLETS_CREES_VIDES,
    PLAN_DE_CONVERSION,
  };
}
