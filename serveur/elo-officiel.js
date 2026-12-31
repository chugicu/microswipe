// Branchements de l'ELO officiel : cibles, notes et accès aux onglets du traitement `elo` (lot-402.md § 6.5 et § 6.6).
// Écrit dans Scores (colonnes ELO) et Etalonnage ; le fichier Contenu n'est que lu.

const CIBLE_ELO_REELLE = {
  proprieteContenu: 'ID_CONTENU',
  proprieteJoueurs: 'ID_JOUEURS',
  proprieteEmpreinte: 'ELO_EMPREINTE',
  proprieteARecalculer: 'ELO_A_RECALCULER',
};
const CIBLE_ELO_ESSAI = {
  proprieteContenu: 'ID_ELO_FICTIF',
  proprieteJoueurs: 'ID_ELO_FICTIF',
  proprieteEmpreinte: 'ELO_ESSAI_EMPREINTE',
  proprieteARecalculer: 'ELO_ESSAI_A_RECALCULER',
};
const COLONNES_ELO_DES_QUESTIONS = ['ID', 'Palier', 'Plancher', 'Simplifiée'];

// La première raison est gardée ; seul le recalcul (lot 403) efface la note.
function noterRecalculEloDe(cible, raison, recuLe) {
  if (lirePropriete(cible.proprieteARecalculer)) return;
  ecrirePropriete(cible.proprieteARecalculer, JSON.stringify({ raison, depuis: recuLe }));
}

// Appelée aussi par la restauration d'une sauvegarde (sauvegardes.js).
function noterRecalculElo(raison, recuLe) {
  noterRecalculEloDe(CIBLE_ELO_REELLE, raison, recuLe);
}

// Crée l'onglet s'il manque ; un autre en-tête arrête tout : l'auteur décide.
function assurerOngletElo(idFichier, onglet, enTete) {
  if (!ongletExiste(idFichier, onglet)) creerOnglet(idFichier, onglet, enTete);
  else if (JSON.stringify(lireEnTete(idFichier, onglet)) !== JSON.stringify(enTete)) throw creerErreur('entete_inattendu');
}

function lireReglagesBrutsElo(cible) {
  return reglagesDepuisLignes(lireColonnes(lirePropriete(cible.proprieteContenu), 'Reglages', ['Clé', 'Valeur']));
}

function lireQuestionsPourElo(cible) {
  return lireColonnes(lirePropriete(cible.proprieteContenu), 'Questions', COLONNES_ELO_DES_QUESTIONS).map((ligne) => ligne.valeurs);
}

function dependancesDuTraitementElo(cible) {
  const joueurs = () => lirePropriete(cible.proprieteJoueurs);
  const assurer = (onglet, enTete) => {
    assurerOngletElo(joueurs(), onglet, enTete);
    return joueurs();
  };
  return {
    lireReglagesBruts: () => lireReglagesBrutsElo(cible),
    lireEmpreinte: () => lirePropriete(cible.proprieteEmpreinte),
    ecrireEmpreinte: (texte) => ecrirePropriete(cible.proprieteEmpreinte, texte),
    noterRecalcul: (raison, recuLe) => noterRecalculEloDe(cible, raison, recuLe),
    lireLigneScores: (idCompte) => trouverLigne(assurer('Scores', EN_TETE_SCORES), 'Scores', 'ID compte', idCompte),
    lireQuestions: () => lireQuestionsPourElo(cible),
    lireEtalonnage: () => lireOnglet(assurer('Etalonnage', EN_TETE_ETALONNAGE), 'Etalonnage').lignes,
    ecrireScores: (idCompte, ligne, cellules) => {
      const id = assurer('Scores', EN_TETE_SCORES);
      if (ligne !== null) ecrireLigne(id, 'Scores', ligne.numero, cellules);
      else ajouterLignes(id, 'Scores', [ligneSelonEnTete(lireEnTete(id, 'Scores'), Object.assign({ 'ID compte': idCompte }, cellules))]);
    },
    ecrireEtalonnage: (modifiees, nouvelles) => {
      const id = assurer('Etalonnage', EN_TETE_ETALONNAGE);
      const enTete = lireEnTete(id, 'Etalonnage');
      if (modifiees.length > 0) {
        ecrireLignesEntieres(id, 'Etalonnage', modifiees.map(({ numero, valeurs }) => ({ numero, valeurs: ligneSelonEnTete(enTete, valeurs) })));
      }
      if (nouvelles.length > 0) ajouterLignes(id, 'Etalonnage', nouvelles.map((valeurs) => ligneSelonEnTete(enTete, valeurs)));
    },
  };
}

function appliquerTraitementElo(contexte) {
  return executerTraitementElo(contexte, dependancesDuTraitementElo(CIBLE_ELO_REELLE));
}
