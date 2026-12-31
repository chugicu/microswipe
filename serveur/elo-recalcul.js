// Branchements du recalcul complet de l'ELO : cibles, journal, bascule et les deux actions (lot-403.md § 6.7).
// Écrit dans Scores (colonnes ELO), Etalonnage, la clé `vues` de Suivi et un fichier d'état privé ; ni le journal ni le Contenu ne sont écrits.

// `cibleElo` est une fonction : lue au chargement, la constante d'un autre fichier dépendrait de l'ordre des fichiers.
const CIBLE_RECALCUL_REELLE = {
  cibleElo: () => CIBLE_ELO_REELLE,
  lireBloc: (annee, premiereLigne, nombre) => lireBlocDuJournalDeLAnnee(annee, COLONNES_LUES_DU_JOURNAL, premiereLigne, nombre),
  annees: () => listerAnneesDuJournal(listerNomsDeProprietes()),
  prefixe: '',
  nomDuFichierDEtat: 'recalcul-elo-etat.json',
};
const CIBLE_RECALCUL_ESSAI = {
  cibleElo: () => CIBLE_ELO_ESSAI,
  lireBloc: (annee, premiereLigne, nombre) => (
    lireIntervalle(lirePropriete('ID_ELO_FICTIF'), 'Reponses ' + annee, COLONNES_LUES_DU_JOURNAL, premiereLigne, nombre)
  ),
  annees: () => listerOnglets(lirePropriete('ID_ELO_FICTIF'))
    .map((nom) => /^Reponses ([0-9]{4})$/.exec(nom))
    .filter((lu) => lu !== null)
    .map((lu) => Number(lu[1])),
  prefixe: 'ESSAI_',
  nomDuFichierDEtat: 'recalcul-elo-essai-etat.json',
};

function nomDeProprieteDuRecalcul(cible, nom) {
  if (nom === 'ELO_EMPREINTE') return cible.cibleElo().proprieteEmpreinte;
  if (nom === 'ELO_A_RECALCULER') return cible.cibleElo().proprieteARecalculer;
  return cible.prefixe + nom;
}

function dependancesDuRecalcul(cible) {
  const debut = Date.parse(maintenant());
  const joueurs = () => lirePropriete(cible.cibleElo().proprieteJoueurs);
  const propriete = (nom) => nomDeProprieteDuRecalcul(cible, nom);

  function lireOngletDeJoueurs(onglet, enTete) {
    if (!ongletExiste(joueurs(), onglet)) return null;
    assurerOngletElo(joueurs(), onglet, enTete);
    return lireOnglet(joueurs(), onglet);
  }

  // Une seconde ligne d'un même compte est laissée telle quelle : la synchronisation ne lit que la première.
  function lireTousLesSuivis() {
    if (!ongletExiste(joueurs(), 'Suivi')) return [];
    const vus = new Set();
    const suivis = [];
    lireOnglet(joueurs(), 'Suivi').lignes.forEach(({ numero, valeurs }) => {
      const idCompte = texteDeCellule(valeurs['ID compte']);
      if (idCompte === '' || vus.has(idCompte)) return;
      vus.add(idCompte);
      suivis.push({ idCompte, numero, etatSuivi: lireEtatSuivi(cellulesDEtatDuSuivi(valeurs)) });
    });
    return suivis;
  }

  function ecrireOngletDeJoueurs(onglet, enTete, { entieres, nouvelles }) {
    assurerOngletElo(joueurs(), onglet, enTete);
    if (entieres.length > 0) ecrireLignesEntieres(joueurs(), onglet, entieres);
    if (nouvelles.length > 0) ajouterLignes(joueurs(), onglet, nouvelles);
  }

  return {
    exigerDroit: exigerDroit,
    maintenant: maintenant,
    tempsEcouleMs: () => Date.parse(maintenant()) - debut,
    sousVerrou: sousVerrou,
    lireReglagesBruts: () => lireReglagesBrutsElo(cible.cibleElo()),
    lireQuestions: () => lireQuestionsPourElo(cible.cibleElo()),
    listerNomsDeProprietes: () => cible.annees().map((annee) => 'JOURNAL_' + annee),
    lireBlocDuJournal: cible.lireBloc,
    lirePropriete: (nom) => lirePropriete(propriete(nom)),
    ecrirePropriete: (nom, valeur) => ecrirePropriete(propriete(nom), valeur),
    effacerPropriete: (nom) => effacerPropriete(propriete(nom)),
    lireEtatDuRecalcul: () => JSON.parse(lireFichierTexte(lirePropriete(propriete('RECALCUL_ELO_ID_FICHIER')))),
    ecrireEtatDuRecalcul: (etat) => {
      const id = lirePropriete(propriete('RECALCUL_ELO_ID_FICHIER'));
      if (id) ecrireFichierTexte(id, JSON.stringify(etat));
      else ecrirePropriete(propriete('RECALCUL_ELO_ID_FICHIER'), creerFichierTexte(cible.nomDuFichierDEtat, JSON.stringify(etat)));
    },
    lireOngletsDeLaBascule: () => ({
      scores: lireOngletDeJoueurs('Scores', EN_TETE_SCORES),
      etalonnage: lireOngletDeJoueurs('Etalonnage', EN_TETE_ETALONNAGE),
      suivi: lireTousLesSuivis(),
    }),
    ecrireLaBascule: (ecritures) => {
      ecrireOngletDeJoueurs('Etalonnage', EN_TETE_ETALONNAGE, ecritures.etalonnage);
      ecrireOngletDeJoueurs('Scores', EN_TETE_SCORES, ecritures.scores);
      const date = maintenant();
      ecritures.suivi.forEach(({ idCompte, etatSuivi }) => ecrireSuiviDuCompte(idCompte, date, ecrireEtatSuivi(etatSuivi), joueurs()));
    },
    journaliserErreur: journaliserErreur,
  };
}

function actionEloRecalculEtat(message, contexte) {
  return traiterEtatDuRecalcul(contexte.idCompte, dependancesDuRecalcul(CIBLE_RECALCUL_REELLE));
}

function actionEloRecalculTranche(message, contexte) {
  return traiterTrancheDeRecalcul(message, contexte.idCompte, dependancesDuRecalcul(CIBLE_RECALCUL_REELLE));
}
