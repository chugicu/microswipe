// Fichier d'essai du chargeur : reprend le nom de premier.js.
function nomEnDouble() {
  return 2;
}

if (typeof module !== 'undefined') {
  module.exports = { nomEnDouble };
}
