// Branchements de l'action `contenu` (lot-306.md § 6.8) : lecture du fichier Contenu, fichiers des paquets dans Drive, action.
// Aucune écriture dans le fichier Contenu : ce module ne fait que le lire.

const CIBLE_PAQUETS_REELLE = {
  proprieteContenu: 'ID_CONTENU',
  proprieteVersion: 'PAQUETS_VERSION',
  proprieteInternes: 'ID_PAQUET_INTERNES',
  proprieteAdmin: 'ID_PAQUET_ADMIN',
  nomInternes: 'paquet-internes.json',
  nomAdmin: 'paquet-admin.json',
};

const CIBLE_PAQUETS_ESSAI = {
  proprieteContenu: 'ID_CONTENU_FICTIF',
  proprieteVersion: 'PAQUETS_ESSAI_VERSION',
  proprieteInternes: 'ID_PAQUET_ESSAI_INTERNES',
  proprieteAdmin: 'ID_PAQUET_ESSAI_ADMIN',
  nomInternes: 'paquet-essai-internes.json',
  nomAdmin: 'paquet-essai-admin.json',
};

const ONGLETS_LUS_DU_CONTENU = [
  ['mondes', 'Mondes'],
  ['niveaux', 'Niveaux'],
  ['composition', 'Composition'],
  ['questions', 'Questions'],
  ['reglages', 'Reglages'],
];

// Relit la feuille à chaque appel : une autre exécution a pu changer la version.
function lireVersionDe(idContenu) {
  const ligne = trouverLigne(idContenu, 'Reglages', 'Clé', 'contenu.version');
  if (ligne === null) throw creerErreur('reglage_invalide');
  return versEntier(texteDeCellule(ligne.valeurs['Valeur']));
}

function lireContenuDe(idContenu) {
  const contenu = { faits: {} };
  ONGLETS_LUS_DU_CONTENU.forEach(([cle, onglet]) => {
    if (!ongletExiste(idContenu, onglet)) throw creerErreur('contenu_incomplet');
    contenu[cle] = lireOnglet(idContenu, onglet);
  });
  if (ongletExiste(idContenu, 'Sources')) contenu.sources = lireOnglet(idContenu, 'Sources');
  // Onglets de faits cités par les questions, et onglet des espèces nommé par les réglages (lot 214).
  const noms = new Set(ongletsDeFaitsCites(contenu.questions));
  const nomDesEspeces = construireReglages(contenu)[CLE_ONGLET_DES_ESPECES];
  if (typeof nomDesEspeces === 'string' && nomDesEspeces !== '') noms.add(nomDesEspeces);
  [...noms].sort().forEach((nom) => {
    if (ONGLETS_DE_STRUCTURE.includes(nom)) return;
    if (ongletExiste(idContenu, nom)) contenu.faits[nom] = lireOnglet(idContenu, nom);
  });
  return contenu;
}

function dependancesDesPaquets(cible) {
  const propriete = (type) => (type === 'admin' ? cible.proprieteAdmin : cible.proprieteInternes);
  const nom = (type) => (type === 'admin' ? cible.nomAdmin : cible.nomInternes);
  return {
    exigerDroit: exigerDroit,
    lireVersion: () => lireVersionDe(lirePropriete(cible.proprieteContenu)),
    lireVersionDesPaquets: () => {
      const texte = lirePropriete(cible.proprieteVersion);
      return texte === null || texte === '' ? null : versEntier(texte);
    },
    sousVerrou: sousVerrou,
    lireContenu: () => lireContenuDe(lirePropriete(cible.proprieteContenu)),
    ecrirePaquet: (type, texte) => {
      const idExistant = lirePropriete(propriete(type));
      if (idExistant) {
        ecrireFichierTexte(idExistant, texte);
      } else {
        ecrirePropriete(propriete(type), creerFichierTexte(nom(type), texte));
      }
    },
    ecrireVersionDesPaquets: (version) => ecrirePropriete(cible.proprieteVersion, String(version)),
    lirePaquet: (type) => {
      const id = lirePropriete(propriete(type));
      if (!id) throw creerErreur('erreur_interne');
      return lireFichierTexte(id);
    },
    maintenant: maintenant,
    journaliserErreur: journaliserErreur,
  };
}

function actionContenu(message, contexte) {
  return servirContenu(message, contexte.idCompte, dependancesDesPaquets(CIBLE_PAQUETS_REELLE));
}
