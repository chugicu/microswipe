// Progression officielle : traitement dérivé de la synchronisation, lecture de l'état de l'interne et fonction d'essai (lot-310.md § 6.5, § 6.6, § 6.9).
// Écrit seulement dans Progression, la colonne Étoiles de Scores et la propriété PROGRESSION_A_RECALCULER ; le fichier Contenu n'est que lu.

// Passe `faire`, et note la raison si une erreur en sort : l'appelant la relance, le lot 308 garde alors l'état d'avant.
function avecNoteDeRecalcul(dependances, raison, recuLe, faire) {
  try {
    return faire();
  } catch (erreur) {
    try {
      dependances.noterProgressionARecalculer(raison, recuLe);
    } catch (autre) {
      // La note ne doit pas masquer la vraie erreur.
    }
    throw erreur;
  }
}

function creerTraitementProgression(dependances) {
  const d = dependances;

  // Tout est lu et vérifié avant la première écriture : un en-tête inattendu ou une ligne illisible n'écrit rien.
  function enregistrer(idCompte, recuLe, terminees, regles) {
    const lues = avecNoteDeRecalcul(d, 'ecriture_interrompue', recuLe, () => d.lireLignesDeProgression(idCompte));
    const parNiveau = new Map();
    avecNoteDeRecalcul(d, 'progression_illisible', recuLe, () => {
      lues.forEach(({ numeroDeLigne, cellules }) => {
        const ligne = celluleVersLigne(cellules);
        if (ligne === null) throw creerErreur('progression_illisible');
        if (parNiveau.has(ligne.niveau)) d.journaliserErreur('progression:niveau_en_double', creerErreur('niveau_en_double'));
        else parNiveau.set(ligne.niveau, { numeroDeLigne, ligne });
      });
    });
    avecNoteDeRecalcul(d, 'ecriture_interrompue', recuLe, () => {
      const scores = d.lireLigneDeScores(idCompte);
      const changees = new Set();
      terminees.forEach((terminee) => {
        const avant = parNiveau.get(terminee.niveau) || { numeroDeLigne: null, ligne: null };
        parNiveau.set(terminee.niveau, { numeroDeLigne: avant.numeroDeLigne, ligne: appliquerPartieTerminee(avant.ligne, terminee, idCompte) });
        changees.add(terminee.niveau);
      });
      changees.forEach((niveau) => {
        const { numeroDeLigne, ligne } = parNiveau.get(niveau);
        d.ecrireLigneDeProgression(numeroDeLigne, ligneVersCellules(ligne));
      });
      const total = totalDesEtoiles(Array.from(parNiveau.values()).map((l) => l.ligne), regles);
      d.ecrireEtoilesDeScores(scores === null ? null : scores.numeroDeLigne, idCompte, total);
    });
  }

  return {
    nom: 'progression',
    appliquer({ idCompte, recuLe, reponses, etatSuivi }) {
      const concernees = reponses.some((r) => MODES_DE_LA_PROGRESSION.includes(r.mode) || MODES_DES_RENCONTRES.includes(r.mode));
      if (!concernees) return etatSuivi;
      const avant = avecNoteDeRecalcul(d, 'etat_illisible', recuLe, () => lireEtatDeProgression(etatSuivi));
      let regles = null;
      const lireLesRegles = () => {
        if (regles === null) regles = d.lireReglesDuContenu();
        return regles;
      };
      const { etat, terminees, anomalies } = avecNoteDeRecalcul(d, 'ecriture_interrompue', recuLe, () => (
        avancerProgression({ etat: avant, reponses, regles: lireLesRegles })
      ));
      anomalies.forEach(({ partie, raison }) => {
        if (RAISONS_DE_RECALCUL_PROGRESSION.includes(raison)) d.noterProgressionARecalculer(raison, recuLe);
        else d.journaliserErreur('progression:' + partie, creerErreur(raison));
      });
      if (terminees.length > 0) enregistrer(idCompte, recuLe, terminees, regles);
      return Object.assign({}, etatSuivi, {
        [CLE_PARTIES_DU_SUIVI]: etat.parties,
        [CLE_RENCONTRES_DU_SUIVI]: etat.rencontres,
      });
    },
  };
}

// État renvoyé au téléphone. Chaque champ vaut null si sa lecture échoue : la synchronisation reste réussie.
function creerLectureDeLEtat({ lireLignesDeProgression, lireSuivi, journaliserErreur: journaliser }) {
  const sinonNull = (contexte, lire) => {
    try {
      return lire();
    } catch (erreur) {
      journaliser(contexte, erreur);
      return null;
    }
  };
  return (idCompte, { rencontres }) => ({
    progression: sinonNull('etat:progression', () => lireLignesDeProgression(idCompte)
      .map(({ cellules }) => celluleVersLigne(cellules))
      .filter((ligne) => ligne !== null)
      .map(({ niveau, etoiles, meilleurScore, tentatives, reussites, derniereReussite }) => (
        { niveau, etoiles, meilleurScore, tentatives, reussites, derniereReussite }
      ))),
    rencontres: rencontres
      ? sinonNull('etat:rencontres', () => lireEtatDeProgression(lireEtatSuivi(lireSuivi(idCompte))).rencontres)
      : null,
  });
}

// ---- Branchements ----

// Un onglet absent se crée à la première écriture ; un autre en-tête arrête tout : l'auteur décide.
function lignesDuCompteDansJoueurs(onglet, enTete, idCompte) {
  const idJoueurs = lirePropriete('ID_JOUEURS');
  if (!ongletExiste(idJoueurs, onglet)) return [];
  if (JSON.stringify(lireEnTete(idJoueurs, onglet)) !== JSON.stringify(enTete)) throw creerErreur('entete_inattendu');
  return lireLignesOuColonneVaut(idJoueurs, onglet, 'ID compte', idCompte);
}

function lireLignesDeProgressionDuCompte(idCompte) {
  return lignesDuCompteDansJoueurs('Progression', EN_TETE_PROGRESSION, idCompte);
}

function lireLigneDeScoresDuCompte(idCompte) {
  const lignes = lignesDuCompteDansJoueurs('Scores', EN_TETE_SCORES, idCompte);
  return lignes.length === 0 ? null : lignes[0];
}

function ajouterLigneDansJoueurs(onglet, enTete, cellules) {
  const idJoueurs = lirePropriete('ID_JOUEURS');
  if (!ongletExiste(idJoueurs, onglet)) creerOnglet(idJoueurs, onglet, enTete);
  ajouterLignes(idJoueurs, onglet, [cellules]);
}

function lireReglesDuFichierContenu(idContenu) {
  return lireReglesDeProgression({
    reglages: lireOnglet(idContenu, 'Reglages'),
    niveaux: lireOnglet(idContenu, 'Niveaux'),
    mondes: lireOnglet(idContenu, 'Mondes'),
  });
}

function dependancesDeProgression(lireIdContenu) {
  return {
    lireReglesDuContenu: () => lireReglesDuFichierContenu(lireIdContenu()),
    lireLignesDeProgression: lireLignesDeProgressionDuCompte,
    ecrireLigneDeProgression: (numeroDeLigne, cellules) => {
      if (numeroDeLigne === null) ajouterLigneDansJoueurs('Progression', EN_TETE_PROGRESSION, cellules);
      else ecrireLigneEntiere(lirePropriete('ID_JOUEURS'), 'Progression', numeroDeLigne, cellules);
    },
    lireLigneDeScores: lireLigneDeScoresDuCompte,
    ecrireEtoilesDeScores: (numeroDeLigne, idCompte, total) => {
      if (numeroDeLigne === null) {
        const valeurs = { 'ID compte': idCompte, 'Étoiles': String(total) };
        ajouterLigneDansJoueurs('Scores', EN_TETE_SCORES, EN_TETE_SCORES.map((nom) => valeurs[nom] || ''));
      } else {
        ecrireLigne(lirePropriete('ID_JOUEURS'), 'Scores', numeroDeLigne, { 'Étoiles': String(total) });
      }
    },
    noterProgressionARecalculer: (raison, recuLe) => ecrirePropriete('PROGRESSION_A_RECALCULER', raison + ';' + recuLe),
    journaliserErreur: journaliserErreur,
  };
}

function lireEtatDeLInterne(idCompte, options) {
  return creerLectureDeLEtat({
    lireLignesDeProgression: lireLignesDeProgressionDuCompte,
    lireSuivi: lireSuiviDuCompte,
    journaliserErreur: journaliserErreur,
  })(idCompte, options);
}

// Lancée à la main depuis l'éditeur Apps Script ; jamais enregistrée dans le routeur.
// Sans question dans le Contenu de test, tout vient du Contenu fictif (lot 306) : questions, Reglages, Niveaux, Mondes. Le fichier n'est que lu.
function essaiProgression() {
  if (lirePropriete('ENVIRONNEMENT') !== 'test') throw new Error('essaiProgression ne se lance qu\'en environnement de test.');
  let idContenu = lirePropriete('ID_CONTENU');
  let questions = questionsDuFichier(idContenu);
  if (questions.length === 0) {
    idContenu = lirePropriete('ID_CONTENU_FICTIF');
    if (!idContenu) throw new Error('Aucune question dans le Contenu de test et pas de Contenu fictif : lance installerContenuFictif.');
    questions = questionsDuFichier(idContenu);
  }
  if (questions.length < 2) throw new Error('Il faut au moins deux questions pour l\'essai.');
  const niveauNormal = lireOnglet(idContenu, 'Niveaux').lignes.find((ligne) => texteDeCellule(ligne.valeurs['Type']) === 'normal');
  if (niveauNormal === undefined) throw new Error('Aucun niveau de type normal pour l\'essai.');
  const niveau = texteDeCellule(niveauNormal.valeurs['ID']);

  const compte = 'compte-essai-B';
  const installation = 'essaibbbb1';
  const version = lireVersionContenu();
  const elements = [0, 1].map((rang) => ({
    type: 'reponse',
    id: installation + '-' + String(rang + 1).padStart(6, '0'),
    question: questions[rang],
    mode: 'campagne',
    niveau,
    partie: 'pessai0001',
    questionsDeLaPartie: 2,
    resultat: 1,
    reponseDonnee: 'Réponse A',
    temps: 1500,
    certitude: '',
    reTest: false,
    dateTelephone: maintenant(),
    versionContenu: version,
    reponsesProposees: 2,
  }));
  const dependances = Object.assign(dependancesDeSynchronisation(() => compte), {
    lireQuestionsConnues: () => new Set(questions),
    listerTraitementsDerives: () => [creerTraitementProgression(dependancesDeProgression(() => idContenu))],
  });
  const envoyer = (message) => traiterSynchronisation(
    Object.assign({ action: 'synchroniser', session: 'essai', installation }, message),
    dependances,
  );
  const resumer = (etape, reponse) => {
    if (!reponse.ok) {
      console.log(etape + ' : échec ' + reponse.erreur);
      return;
    }
    const lignes = reponse.progression;
    const ligne = (lignes || []).find((l) => l.niveau === niveau);
    console.log(etape + ' : ' + JSON.stringify({
      statuts: reponse.resultats.map((r) => r.statut),
      lignesDeProgression: lignes === null ? null : lignes.length,
      tentatives: ligne ? ligne.tentatives : null,
      etoiles: ligne ? ligne.etoiles : null,
      rencontres: Array.isArray(reponse.rencontres) ? reponse.rencontres.length : null,
      aRecalculer: lirePropriete('PROGRESSION_A_RECALCULER'),
    }));
  };
  resumer('1. envoi', envoyer({ elements }));
  resumer('2. renvoi', envoyer({ elements }));
  resumer('3. état complet', envoyer({ elements: [], etatComplet: true }));
}

if (typeof module !== 'undefined') {
  module.exports = { creerTraitementProgression, creerLectureDeLEtat };
}
