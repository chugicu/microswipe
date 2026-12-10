// Constantes du moteur de niveaux (lot-201.md § 6.2) : aucune valeur de contenu, seulement des formes et des bornes.

export const MODE_CAMPAGNE = 'campagne';

// Lot 211 : une révélation se prépare, se joue et se note comme un niveau normal.
export const TYPES_JOUABLES = Object.freeze(['normal', 'révélation', 'boss']);

// Une mécanique de la phase 6 ajoute sa ligne ici, dans son propre lot.
export const FORMES_PAR_MECANIQUE = Object.freeze({ swipe: 'unique', qcu: 'unique', qcm: 'ensemble', tri: 'multiple' });

export const CLES_SEUILS_ETOILES = Object.freeze(['etoiles.seuil_1', 'etoiles.seuil_2', 'etoiles.seuil_3']);

export const SEPARATEUR_DE_LISTE = ';';

export const OUI = 'oui';

// Bornes imposées aussi par le serveur au journal (lot-308.md § 6.2) et par le moteur ELO (lot-401.md § 6.2) :
// si l'une change dans une spec, les autres suivent.
export const LONGUEUR_MAX_REPONSE_DONNEE = 2000;
export const QUESTIONS_MAX_PAR_PARTIE = 1000;
export const REPONSES_PROPOSEES_MIN = 2;
export const REPONSES_PROPOSEES_MAX = 100;

// Évite qu'une erreur d'arrondi (trois tiers, par exemple) fasse manquer un seuil.
export const TOLERANCE_SCORE = 0.000000001;

export const ALPHABET_ID_PARTIE = 'abcdefghijklmnopqrstuvwxyz0123456789';

export const MOTIFS_D_ECART = Object.freeze([
  'question_absente',
  'question_en_double',
  'mecanique_inconnue',
  'reference_illisible',
  'champ_illisible',
  'fait_absent',
  'fait_en_double',
  'champ_absent',
  'reponse_indeterminee',
  'reponse_propre_illisible',
  'reglages_illisibles',
  'valeur_sans_correspondance',
  'leurre_egal_reponse',
]);

// Échelle des pourcentages (seuils d'étoiles et de réussite, de 1 à cette valeur) ; ce n'est pas un seuil.
// Ajout au tableau du § 6.2, pour qu'aucun autre fichier du moteur n'écrive ce nombre (critère 3).
export const POURCENT = 100;
