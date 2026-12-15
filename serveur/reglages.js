// Lecture de l'onglet Reglages du fichier Contenu, gardé en mémoire pour la durée de l'exécution (lot-301.md § 6.8).

const MEMOIRE_DES_REGLAGES = { lignes: null };

function lireReglage(cle) {
  if (MEMOIRE_DES_REGLAGES.lignes === null) {
    const idContenu = lirePropriete('ID_CONTENU');
    if (!idContenu) throw creerErreur('configuration_invalide');
    MEMOIRE_DES_REGLAGES.lignes = lireColonnes(idContenu, 'Reglages', ['Clé', 'Valeur']);
  }
  return trouverReglage(MEMOIRE_DES_REGLAGES.lignes, cle);
}

function lireReglageEntier(cle) {
  const texte = lireReglage(cle);
  return texte === null ? null : versEntier(texte);
}

function lireVersionContenu() {
  const version = lireReglageEntier('contenu.version');
  if (version === null) throw creerErreur('reglage_invalide');
  return version;
}

function oublierReglages() {
  MEMOIRE_DES_REGLAGES.lignes = null;
}
