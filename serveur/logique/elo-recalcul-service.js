// Déroulé des actions `eloRecalculEtat` et `eloRecalculTranche`, avec leurs dépendances en paramètre (lot-403.md § 6.6).
// Les noms de propriétés sont ceux de la cible réelle ; le branchement les traduit pour l'essai.

const lireJsonDePropriete = (d, nom) => {
  const texte = d.lirePropriete(nom);
  return texte ? JSON.parse(texte) : null;
};

function reglagesDuRecalcul(d) {
  const bruts = d.lireReglagesBruts();
  return { empreinte: empreinteDesReglagesElo(bruts), lus: lireReglagesElo(bruts) };
}

function recalculEstEnCours(d) {
  return d.lirePropriete('RECALCUL_ELO_ETAT') === 'en_cours';
}

// Lecture seule. Aucune valeur de réglage ne sort : des noms de clés, des raisons, des dates et des nombres.
function traiterEtatDuRecalcul(idCompte, dependances) {
  const d = dependances;
  d.exigerDroit(idCompte, 'contenu');
  const { lus } = reglagesDuRecalcul(d);
  const enCours = recalculEstEnCours(d);
  return {
    ok: true,
    etat: enCours ? 'en_cours' : 'aucun',
    reglages: { valide: lus.valide, defauts: lus.valide ? [] : lus.defauts },
    aRecalculer: lireJsonDePropriete(d, 'ELO_A_RECALCULER'),
    dernier: lireJsonDePropriete(d, 'RECALCUL_ELO_DERNIER'),
    avancement: enCours ? avancementDuRecalcul(d.lireEtatDuRecalcul()) : null,
  };
}

const refusDesReglages = (lus) => ({ ok: false, erreur: 'reglages_invalides', defauts: lus.defauts });
const anneesPourLeRecalcul = (d) => listerAnneesDuJournal(d.listerNomsDeProprietes());

// Sous le verrou. Rend le refus des réglages, ou null si la tranche est prise.
function prendreLaTranche(ordre, idCompte, d) {
  const date = d.maintenant();
  const tranche = lireJsonDePropriete(d, 'RECALCUL_ELO_TRANCHE');
  if (tranche !== null && Date.parse(date) - Date.parse(tranche.debut) < DUREE_MAX_D_UNE_TRANCHE_MS) throw creerErreur('recalcul_deja_en_cours');
  const enCours = recalculEstEnCours(d);
  if (ordre === 'lancer' && enCours) throw creerErreur('recalcul_deja_en_cours');
  if (ordre === 'continuer' && !enCours) throw creerErreur('recalcul_non_lance');
  if (ordre === 'lancer') {
    const { empreinte, lus } = reglagesDuRecalcul(d);
    if (!lus.valide) return refusDesReglages(lus);
    d.ecrireEtatDuRecalcul(creerEtatDeRecalcul(empreinte, anneesPourLeRecalcul(d), date, idCompte, 0));
    d.ecrirePropriete('RECALCUL_ELO_ETAT', 'en_cours');
  }
  d.ecrirePropriete('RECALCUL_ELO_TRANCHE', JSON.stringify({ debut: date }));
  return null;
}

// Un réglage, ou une question déjà lue, a changé : tout repart de zéro, sinon le résultat mêlerait deux réglages.
function controlerLeRecalcul(etat, d) {
  const { empreinte, lus } = reglagesDuRecalcul(d);
  if (!lus.valide) return { refus: refusDesReglages(lus) };
  const questions = indexerQuestionsElo(d.lireQuestions());
  const redemarre = empreinte !== etat.empreinte || questionsChangees(etat, questions);
  const suite = redemarre ? creerEtatDeRecalcul(empreinte, anneesPourLeRecalcul(d), etat.lanceLe, etat.lancePar, etat.redemarrages + 1) : etat;
  return { refus: null, redemarre, etat: suite, questions, reglagesLus: lus.reglages };
}

function lireUnBlocDuRecalcul(etat, taille, questions, reglagesLus, d) {
  const lignes = d.lireBlocDuJournal(etat.annees[etat.position.rang], etat.position.ligne, taille);
  appliquerLignesDuJournal(etat, lignes, questions, reglagesLus);
  avancerLaPosition(etat, lignes.length, taille);
}

// Sous le verrou : une synchronisation ne peut pas écrire l'ELO entre les dernières lignes lues et les résultats écrits.
function basculerLeRecalcul(depart, taille, d) {
  const controle = controlerLeRecalcul(depart, d);
  if (controle.refus !== null) {
    d.ecrireEtatDuRecalcul(depart);
    return controle.refus;
  }
  const { etat, questions, reglagesLus } = controle;
  if (controle.redemarre) {
    d.ecrireEtatDuRecalcul(etat);
    return { ok: true, termine: false, avancement: avancementDuRecalcul(etat) };
  }
  reprendreLaDerniereAnnee(etat);
  completerLesAnnees(etat, anneesPourLeRecalcul(d));
  while (!estALaFin(etat)) lireUnBlocDuRecalcul(etat, taille, questions, reglagesLus, d);
  etat.phase = 'bascule';
  d.ecrireEtatDuRecalcul(etat);
  const date = d.maintenant();
  const { scores, etalonnage, suivi } = d.lireOngletsDeLaBascule();
  const ecritures = ecrituresDeLaBascule(etat, scores, etalonnage, suivi, reglagesLus, date);
  d.ecrireLaBascule(ecritures);
  d.ecrirePropriete('ELO_EMPREINTE', etat.empreinte);
  d.effacerPropriete('ELO_A_RECALCULER');
  d.ecrirePropriete('RECALCUL_ELO_DERNIER', JSON.stringify(Object.assign({}, ecritures.resume, { termineLe: date })));
  const avancement = avancementDuRecalcul(etat);
  d.ecrireEtatDuRecalcul({});
  d.ecrirePropriete('RECALCUL_ELO_ETAT', 'aucun');
  return { ok: true, termine: true, avancement, resume: ecritures.resume };
}

function executerLaTranche(d) {
  const taille = d.tailleDuBloc === undefined ? TAILLE_BLOC_RECALCUL : d.tailleDuBloc;
  const duree = d.dureeDeTravailMs === undefined ? DUREE_TRAVAIL_PAR_TRANCHE_MS : d.dureeDeTravailMs;
  const lu = d.lireEtatDuRecalcul();
  reprendreLaDerniereAnnee(lu);
  completerLesAnnees(lu, anneesPourLeRecalcul(d));
  const controle = controlerLeRecalcul(lu, d);
  if (controle.refus !== null) {
    d.ecrireEtatDuRecalcul(lu);
    return controle.refus;
  }
  const { etat, questions, reglagesLus } = controle;
  if (etat.phase === 'lecture') {
    let sauvegarde = d.tempsEcouleMs();
    // Au moins un bloc par appel : le recalcul avance toujours.
    let premier = true;
    while (!estALaFin(etat) && (premier || d.tempsEcouleMs() < duree)) {
      premier = false;
      lireUnBlocDuRecalcul(etat, taille, questions, reglagesLus, d);
      if (d.tempsEcouleMs() - sauvegarde >= INTERVALLE_SAUVEGARDE_MS) {
        d.ecrireEtatDuRecalcul(etat);
        sauvegarde = d.tempsEcouleMs();
      }
    }
    if (!estALaFin(etat)) {
      d.ecrireEtatDuRecalcul(etat);
      return { ok: true, termine: false, avancement: avancementDuRecalcul(etat) };
    }
  }
  return d.sousVerrou(() => basculerLeRecalcul(etat, taille, d), ATTENTE_VERROU_BASCULE_MS);
}

function traiterTrancheDeRecalcul(message, idCompte, dependances) {
  const d = dependances;
  d.exigerDroit(idCompte, 'contenu');
  if (!ORDRES_DE_RECALCUL.includes(message.ordre)) throw creerErreur('message_invalide');
  const refus = d.sousVerrou(() => prendreLaTranche(message.ordre, idCompte, d));
  if (refus !== null) return refus;
  try {
    return executerLaTranche(d);
  } catch (erreur) {
    d.journaliserErreur('eloRecalculTranche', erreur);
    throw erreur;
  } finally {
    d.effacerPropriete('RECALCUL_ELO_TRANCHE');
  }
}

if (typeof module !== 'undefined') {
  module.exports = { traiterEtatDuRecalcul, traiterTrancheDeRecalcul };
}
