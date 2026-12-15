// Branchements de la conversion du tableur : lecture du tableur, rapport, écriture du fichier Contenu (lot-305.md § 6.9).
// La logique est dans logique/conversion-*.js ; ici, seulement des appels au module de stockage. Réservé à l'environnement de test.

const CIBLE_CONVERSION_REELLE = {
  proprieteTableur: 'ID_TABLEUR_SOURCE',
  proprieteContenu: 'ID_CONTENU',
  proprieteEtat: 'CONVERSION_ETAT',
  proprieteRapport: 'ID_RAPPORT_CONVERSION',
};

const CIBLE_CONVERSION_ESSAI = {
  proprieteTableur: 'ID_TABLEUR_FICTIF',
  proprieteContenu: 'ID_CONTENU_ESSAI_CONVERSION',
  proprieteEtat: 'CONVERSION_ESSAI_ETAT',
  proprieteRapport: 'ID_RAPPORT_CONVERSION_ESSAI',
};

function exigerEnvironnementDeTestPourConversion() {
  if (lirePropriete('ENVIRONNEMENT') !== 'test') throw new Error('Cette fonction ne se lance qu\'en environnement de test.');
}

// Rend les deux identifiants de la cible, ou lève configuration_invalide.
function lireLaCible(cible) {
  const idTableur = lirePropriete(cible.proprieteTableur);
  const idContenu = lirePropriete(cible.proprieteContenu);
  if (!idTableur || !idContenu) throw creerErreur('configuration_invalide');
  return { idTableur, idContenu };
}

// Ne lit que les onglets du plan présents : aucun autre onglet n'est ouvert.
function lireTableurDe(idTableur) {
  const noms = listerOnglets(idTableur);
  const repris = classerLesOnglets(noms).repris;
  const matrices = {};
  noms.forEach((nom) => {
    const propre = String(nom).trim();
    if (repris.includes(propre)) matrices[propre] = lireValeursBrutes(idTableur, nom);
  });
  return { noms, matrices };
}

function ecrireRapportDe(cible, preparation, mode, ecrit) {
  const date = maintenant();
  const lignes = lignesDuRapport(preparation, mode, date, ecrit);
  const id = creerClasseur('Microbio – test – Rapport de conversion – ' + date, 'Bilan', EN_TETES_DU_RAPPORT.Bilan);
  mettreAuFormatTexte(id, 'Bilan', 'toutes');
  ['Resume', 'Anomalies', 'Libelles_sans_espece'].forEach((onglet) => creerOnglet(id, onglet, EN_TETES_DU_RAPPORT[onglet]));
  const parOnglet = { Bilan: lignes.bilan, Resume: lignes.resume, Anomalies: lignes.anomalies, Libelles_sans_espece: lignes.libelles };
  Object.keys(parOnglet).forEach((onglet) => {
    if (parOnglet[onglet].length > 0) ajouterLignes(id, onglet, parOnglet[onglet]);
  });
  ecrirePropriete(cible.proprieteRapport, id);
  return id;
}

// N'écrit que le rapport ; se relance à volonté. Le journal ne reçoit que des nombres.
function analyserTableurDe(cible) {
  exigerEnvironnementDeTestPourConversion();
  const { idTableur } = lireLaCible(cible);
  const preparation = preparerConversion(lireTableurDe(idTableur), maintenant());
  ecrireRapportDe(cible, preparation, 'analyse', false);
  console.log(JSON.stringify(resumerPourLeJournal(preparation)));
  return preparation;
}

function augmenterLaVersionDuContenu(idContenu) {
  const ligne = trouverLigne(idContenu, 'Reglages', 'Clé', 'contenu.version');
  if (ligne === null) throw creerErreur('reglage_invalide');
  const version = versEntier(texteDeCellule(ligne.valeurs['Valeur']));
  ecrireLigne(idContenu, 'Reglages', ligne.numero, {
    'Valeur': String(version + 1),
    'Modifié le': maintenant(),
    'Modifié par': AUTEUR_DE_LA_CONVERSION,
  });
  oublierReglages();
}

// Les écarts d'une relecture ou d'une reprise (onglets, lignes, colonnes, jamais de valeur) vont au journal d'erreurs.
function convertirTableurVers(cible) {
  exigerEnvironnementDeTestPourConversion();
  const { idTableur, idContenu } = lireLaCible(cible);
  const dependances = {
    lireEtat: () => lirePropriete(cible.proprieteEtat),
    ecrireEtat: (etat) => ecrirePropriete(cible.proprieteEtat, etat),
    sousVerrou: (fn) => sousVerrou(fn),
    lireTableur: () => lireTableurDe(idTableur),
    maintenant: () => maintenant(),
    ecrireRapport: (preparation, mode, ecrit) => ecrireRapportDe(cible, preparation, mode, ecrit),
    ongletExiste: (onglet) => ongletExiste(idContenu, onglet),
    lireOnglet: (onglet) => lireOnglet(idContenu, onglet),
    lireEnTete: (onglet) => lireEnTete(idContenu, onglet),
    creerOnglet: (onglet, enTete) => creerOnglet(idContenu, onglet, enTete),
    ajouterLignes: (onglet, lignes) => ajouterLignes(idContenu, onglet, lignes),
    trouverReglage: (cle) => trouverLigne(idContenu, 'Reglages', 'Clé', cle),
    ajouterReglages: (lignes) => ajouterLignes(idContenu, 'Reglages', lignes),
    augmenterVersion: () => augmenterLaVersionDuContenu(idContenu),
    journaliser: (objet) => console.log(JSON.stringify(objet)),
  };
  try {
    return convertirAvec(dependances);
  } catch (erreur) {
    if (erreur && erreur.ecarts) console.error('Écarts : ' + JSON.stringify(erreur.ecarts));
    journaliserErreur('convertirTableurVers', erreur);
    throw erreur;
  }
}
