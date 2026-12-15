// Adresses du serveur Microbio et choix de l'environnement (lot-301.md § 6.12).

const ADRESSE_DU_SERVEUR_DE_TEST = 'https://script.google.com/macros/s/AKfycbw9zg6qG4DHZolDjENKlYMlj2rEROrMMojnTXUgbfw6fdQoR9BmhbRFZvVggGW4Yw/exec';
// point 70 : jusqu'à la mise en production (point 6), la production parle au serveur de test (lot 303, décision 4).
export const ADRESSES_SERVEUR = { test: ADRESSE_DU_SERVEUR_DE_TEST, production: ADRESSE_DU_SERVEUR_DE_TEST };

// Serveur de Carnet Réa (un seul existe : même adresse en test et en production) et son site, pour les liens (lot 303 § 6.3).
export const ADRESSE_CARNET_REA = 'https://script.google.com/macros/s/AKfycbxy1UrpcGXAq7GCdLDCHLV97HULajGRvoGVlFXtwhO9N0fSy5tggEcfmdLvGYbjDt1E/exec';
export const ADRESSE_CARNET_REA_WEB = 'https://chugicu.github.io/carnet-rea/';
export const ORIGINE_PRODUCTION = 'https://chugicu.github.io';
export const CHEMIN_PRODUCTION = '/microswipe/';

// La production n'est choisie que si la page vient de l'adresse publique ; partout ailleurs (localhost, autre chemin), c'est le test.
export function choisirEnvironnement(emplacement) {
  const { origin, pathname } = emplacement;
  if (origin === ORIGINE_PRODUCTION && typeof pathname === 'string' && pathname.startsWith(CHEMIN_PRODUCTION)) return 'production';
  return 'test';
}

export function adresseDuServeur(emplacement) {
  return ADRESSES_SERVEUR[choisirEnvironnement(emplacement)];
}
