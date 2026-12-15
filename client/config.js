// Adresses du serveur Microbio et choix de l'environnement (lot-301.md § 6.12).

// L'adresse de test s'ajoute après le premier déploiement ; celle de production reste vide jusqu'à la mise en production.
export const ADRESSES_SERVEUR = { test: 'https://script.google.com/macros/s/AKfycbw9zg6qG4DHZolDjENKlYMlj2rEROrMMojnTXUgbfw6fdQoR9BmhbRFZvVggGW4Yw/exec', production: '' };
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
