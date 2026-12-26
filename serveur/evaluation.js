// Branchements des actions `lireEvaluation` et `rendreEvaluation` (lot-313.md) : Profils, Suivi, journal, Contenu et Carnet Réa (lu seulement).

const COLONNES_DE_PROFILS_DE_L_EVALUATION = ['ID compte', 'Consentement le', 'Pré-test le', 'Post-test le'];
const CLES_DE_L_EVALUATION = [
  'evaluation.post_test.ouvertures', 'evaluation.post_test.clotures', 'evaluation.post_test.delai_min_jours',
];
const MOTIF_JOUR_D_ESSAI = /^\d{4}-\d{2}-\d{2}$/;

// Les deux propriétés d'essai ne sont lues qu'en environnement de test.
function proprieteDEssaiDeLEvaluation(nom) {
  return lirePropriete('ENVIRONNEMENT') === 'test' ? lirePropriete(nom) || '' : '';
}

function estInterneDeLEvaluation(idCompte) {
  if (lireListe(proprieteDEssaiDeLEvaluation('EVALUATION_COMPTES_D_ESSAI')).includes(idCompte)) return true;
  const lignes = lireColonnes(lirePropriete('ID_CARNET_REA'), 'Utilisateurs', COLONNES_UTILISATEURS_DE_L_ARRIVEE);
  const compte = trouverCompte(lignes, idCompte);
  return compte !== null && texteDeCellule(compte.valeurs.role).toLowerCase() === ROLE_INTERNE_CARNET_REA;
}

function jourCourantDeLEvaluation() {
  const essai = proprieteDEssaiDeLEvaluation('EVALUATION_JOUR_D_ESSAI');
  return MOTIF_JOUR_D_ESSAI.test(essai) ? essai : jourEnGuadeloupe(maintenant());
}

function reglagesBrutsDeLEvaluation() {
  const lignes = lireColonnes(lirePropriete('ID_CONTENU'), 'Reglages', ['Clé', 'Valeur']);
  const reglages = {};
  CLES_DE_L_EVALUATION.forEach((cle) => {
    const trouvees = lignes.filter((l) => texteDeCellule(l.valeurs['Clé']) === cle);
    // Clé en double : illisible, comme une clé absente.
    if (trouvees.length === 1) reglages[cle] = texteDeCellule(trouvees[0].valeurs['Valeur']);
  });
  return reglages;
}

function dependancesDeLEvaluation() {
  const contenu = (onglet) => lireOnglet(lirePropriete('ID_CONTENU'), onglet).lignes;
  return {
    lireProfils: () => lireColonnes(lirePropriete('ID_JOUEURS'), 'Profils', COLONNES_DE_PROFILS_DE_L_EVALUATION),
    ecrireCelluleDeProfils: (numero, colonne, valeur) => ecrireLigne(lirePropriete('ID_JOUEURS'), 'Profils', numero, { [colonne]: valeur }),
    lireSuivi: lireSuiviDuCompte,
    ecrireSuivi: ecrireSuiviDuCompte,
    lireReglagesDeLEvaluation: reglagesBrutsDeLEvaluation,
    estInterne: estInterneDeLEvaluation,
    lireNiveaux: () => contenu('Niveaux'),
    lireComposition: () => contenu('Composition'),
    lirePaquetInternes: (idCompte) => servirContenu({ paquet: 'internes' }, idCompte, dependancesDesPaquets(CIBLE_PAQUETS_REELLE)),
    aujourdhui: jourCourantDeLEvaluation,
    maintenant: maintenant,
    sousVerrou: sousVerrou,
    ajouterAuJournal: ajouterAuJournal,
    listerTraitementsDerives: listerTraitementsDerives,
    journaliserErreur: journaliserErreur,
  };
}

function actionLireEvaluation(message, contexte) {
  return traiterLectureDEvaluation(message, contexte.idCompte, dependancesDeLEvaluation());
}

function actionRendreEvaluation(message, contexte) {
  return traiterRenduDEvaluation(message, contexte.idCompte, dependancesDeLEvaluation());
}
