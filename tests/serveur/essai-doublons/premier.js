// Fichier d'essai du chargeur : exporte un nom que deuxieme.js exporte aussi.
function nomEnDouble() {
  return 1;
}

if (typeof module !== 'undefined') {
  module.exports = { nomEnDouble };
}
