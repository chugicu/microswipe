// Constantes de la synchronisation côté téléphone (lot-309.md § 6.1).

export const TAILLE_PAQUET = 100;
export const DELAIS_RENVOI_S = Object.freeze([30, 60, 120, 300]);
export const DELAI_MAX_REQUETE_MS = 45000;
export const PAQUETS_MAX_PAR_CHAINE = 20;
export const DELAI_SUITE_DE_CHAINE_S = 1;
export const REFUS_GARDES = 20;
export const MODES_MIS_EN_FILE = Object.freeze(['campagne', 'classé', 'entraînement', 'sprint', 'survie', 'jour']);
export const NOM_VERROU_ONGLETS = 'microbio-sync';
