// Déroulé de l'action `exporterResultats` et clé des codes, avec leurs dépendances en paramètre (lot-314.md § 6.6 et § 6.7). Lecture seule, hors la clé.

const TAILLE_BLOC_EXPORT = 10000;
const DUREE_MAX_EXPORT_MS = 270000;
const PROPRIETE_CLE_DE_L_EXPORT = 'EXPORT_CLE';

// La clé est créée une seule fois, sous le verrou, puis jamais remplacée : tous les codes changeraient.
function obtenirLaCleDeLExport({ lirePropriete, ecrirePropriete, sousVerrou, tirerUneCle }) {
  const cle = lirePropriete(PROPRIETE_CLE_DE_L_EXPORT);
  if (cle) return cle;
  return sousVerrou(() => {
    const relue = lirePropriete(PROPRIETE_CLE_DE_L_EXPORT);
    if (relue) return relue;
    const nouvelle = tirerUneCle();
    ecrirePropriete(PROPRIETE_CLE_DE_L_EXPORT, nouvelle);
    return nouvelle;
  });
}

// La clé n'est lue qu'au premier code demandé : un export sans interne n'en crée pas.
function creerCodeurDeLExport(obtenirLaCle, signer) {
  let cle = null;
  return (idCompte) => {
    if (cle === null) cle = obtenirLaCle();
    return codeDepuisLesOctets(signer(idCompte, cle));
  };
}

function preparerLExport(idCompte, d) {
  d.exigerDroit(idCompte, 'resultats');
  const { comptes, enDouble } = comptesAExporter(d.lireProfils());
  if (enDouble > 0) d.journaliserErreur('exporterResultats', creerErreur('profil_en_double'));
  const lecture = creerLectureDeLExport(comptes);
  listerAnneesDuJournal(d.listerNomsDeProprietes()).forEach((annee) => {
    let premiere = 2;
    let bloc;
    do {
      if (d.tempsEcouleMs() > DUREE_MAX_EXPORT_MS) throw creerErreur('export_trop_long');
      bloc = d.lireBloc(annee, COLONNES_LUES_PAR_L_EXPORT, premiere, TAILLE_BLOC_EXPORT);
      lireLignesPourLExport(lecture, bloc);
      premiere += TAILLE_BLOC_EXPORT;
    } while (bloc.length === TAILLE_BLOC_EXPORT);
  });
  const infos = infosDesQuestionsDeLExport(d.lireQuestions(), d.lireMondes());
  const { fichiers, ecartees } = construireLesTables(lecture, d.coder, infos);
  return {
    ok: true,
    exporteLe: jourEnGuadeloupe(d.maintenant()),
    fichiers,
    controle: { lignesIllisibles: lecture.lignesIllisibles, passagesEcartes: ecartees },
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    TAILLE_BLOC_EXPORT,
    DUREE_MAX_EXPORT_MS,
    PROPRIETE_CLE_DE_L_EXPORT,
    obtenirLaCleDeLExport,
    creerCodeurDeLExport,
    preparerLExport,
  };
}
