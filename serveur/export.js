// Branchements de l'action `exporterResultats` et fonction d'essai (lot-314.md § 6.2 et § 6.7). N'écrit rien, hors la clé des codes, une fois.
// Jamais dans le journal d'exécution : une ligne, un code, une réponse ni la clé.

// Une année n'est jamais sautée, et un fichier Journal n'est jamais créé ici.
function lireBlocDuJournalDeLAnnee(annee, colonnes, premiereLigne, nombre) {
  const id = lirePropriete('JOURNAL_' + annee);
  if (!id) throw creerErreur('journal_introuvable');
  let present = false;
  try {
    present = ongletExiste(id, 'Reponses');
  } catch (erreur) {
    // Le fichier ne s'ouvre pas.
  }
  if (!present) throw creerErreur('journal_introuvable');
  try {
    return lireIntervalle(id, 'Reponses', colonnes, premiereLigne, nombre);
  } catch (erreur) {
    const code = codeDeLErreur(erreur);
    if (code === 'colonne_introuvable' || code === 'en_tete_en_double') throw creerErreur('journal_incomplet');
    throw erreur;
  }
}

function codeurDeLExport() {
  return creerCodeurDeLExport(() => obtenirLaCleDeLExport({
    lirePropriete: lirePropriete,
    ecrirePropriete: ecrirePropriete,
    sousVerrou: sousVerrou,
    tirerUneCle: () => Utilities.getUuid() + Utilities.getUuid(),
  }), signerAvecCle);
}

function dependancesDeLExport() {
  const debut = Date.parse(maintenant());
  const contenu = (onglet) => lireOnglet(lirePropriete('ID_CONTENU'), onglet).lignes;
  return {
    exigerDroit: exigerDroit,
    maintenant: maintenant,
    tempsEcouleMs: () => Date.parse(maintenant()) - debut,
    lireProfils: () => lireColonnes(lirePropriete('ID_JOUEURS'), 'Profils', COLONNES_DE_PROFILS_DE_L_EXPORT),
    listerNomsDeProprietes: listerNomsDeProprietes,
    lireBloc: lireBlocDuJournalDeLAnnee,
    lireQuestions: () => contenu('Questions'),
    lireMondes: () => contenu('Mondes'),
    coder: codeurDeLExport(),
    journaliserErreur: journaliserErreur,
  };
}

function actionExporterResultats(message, contexte) {
  return preparerLExport(contexte.idCompte, dependancesDeLExport());
}

// ---- Essai, depuis l'éditeur ----

// Trois comptes fictifs : pré-test seul ; pré-test et un post-test ; pré-test et deux post-tests.
function journalFictifDeLExport() {
  const questions = ['Q-000001', 'Q-000002', 'Q-000003'];
  const lignes = [];
  [['compte-essai-314a', 1], ['compte-essai-314b', 2], ['compte-essai-314c', 3]].forEach(([compte, passages], c) => {
    for (let p = 0; p < passages; p++) {
      // Dix caractères, comme un identifiant d'installation.
      const installation = 'pessai314' + String.fromCharCode(97 + c);
      questions.forEach((question, rang) => lignes.push({
        'ID': installation + '-' + String(p * questions.length + rang + 1).padStart(6, '0'),
        'ID compte': compte,
        'Question': question,
        'Mode': p === 0 ? 'pré-test' : 'post-test',
        'Partie': installation + p,
        'Questions de la partie': questions.length,
        'Résultat': 1,
        'Réponse donnée': 'Réponse fictive',
        'Temps': 1500,
        'Re-test': 'non',
        'Reçu le': '2027-0' + (p + 1) + '-03T12:00:00.000Z',
        'Version du contenu': 1,
        'Réponses proposées': 2,
      }));
    }
  });
  return lignes;
}

// Trois comptes, trois questions : 3 + 6 + 9 réponses, et une ligne de dictionnaire par colonne.
function lignesAttenduesDeLEssai() {
  const colonnes = Object.keys(TABLES_DE_L_EXPORT).reduce((total, nom) => total + TABLES_DE_L_EXPORT[nom].length, 0);
  return [1, 3, 18, 3, colonnes];
}

function codesDeLExport(reponse) {
  return reponse.fichiers[1].lignes.map((ligne) => ligne[0]);
}

function essaiExport() {
  if (lirePropriete('ENVIRONNEMENT') !== 'test') throw new Error('essaiExport ne se lance qu\'en environnement de test.');
  const comptes = ['compte-essai-314a', 'compte-essai-314b', 'compte-essai-314c'];
  const fictif = preparerLExport('compte-essai-314a', Object.assign(dependancesDeLExport(), {
    exigerDroit: () => {},
    lireProfils: () => comptes.map((compte) => ({ valeurs: { 'ID compte': compte, 'Consentement le': '2027-01-01', 'Origine': 'service' } })),
    listerNomsDeProprietes: () => ['JOURNAL_2027'],
    lireBloc: journalFictifDeLExport,
    lireQuestions: () => [],
    lireMondes: () => [],
  }));
  const nombres = fictif.fichiers.map((f) => f.lignes.length);
  const attendus = lignesAttenduesDeLEssai();
  console.log('Journal fictif : lignes par fichier ' + JSON.stringify(nombres) + ', attendu ' + JSON.stringify(attendus));
  if (JSON.stringify(nombres) !== JSON.stringify(attendus)) throw new Error('essaiExport : nombres de lignes inattendus.');

  const debut = Date.parse(maintenant());
  let lignesLues = 0;
  const reel = preparerLExport('compte-essai-314a', Object.assign(dependancesDeLExport(), {
    exigerDroit: () => {},
    lireBloc: (...demande) => {
      const bloc = lireBlocDuJournalDeLAnnee(...demande);
      lignesLues += bloc.length;
      return bloc;
    },
  }));
  console.log('Export du test : ' + JSON.stringify({
    dureeMs: Date.parse(maintenant()) - debut,
    lignesDuJournal: lignesLues,
    internes: codesDeLExport(reel).length,
    lignesParFichier: reel.fichiers.map((f) => f.lignes.length),
    caracteresDeLaReponse: JSON.stringify(reel).length,
    controle: reel.controle,
  }));
  // Les empreintes, pas les codes : deux lancements doivent écrire les mêmes.
  console.log('Empreinte des codes fictifs : ' + empreinteDuJeton(codesDeLExport(fictif).join(',')));
  console.log('Empreinte des codes du test : ' + empreinteDuJeton(codesDeLExport(reel).join(',')));
}
