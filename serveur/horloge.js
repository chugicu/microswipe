// Seule lecture de l'heure du serveur : texte ISO 8601 en UTC (lot-301.md § 6.9).

function maintenant() {
  return new Date().toISOString();
}
