// Fichier Journal de l'année : choix, création et ajout de lignes, par le seul module de stockage (lot-308.md § 6.8).

const COLONNES_JOURNAL_AU_FORMAT_TEXTE = [
  'ID', 'ID compte', 'Question', 'Mode', 'Niveau', 'Partie', 'Réponse donnée', 'Certitude', 'Re-test',
  'Date du téléphone', 'Reçu le',
];

// Appelée sous le verrou : deux créations simultanées feraient deux fichiers pour la même année.
function creerJournalDeLAnnee(annee) {
  const idFichier = creerClasseur('Journal ' + annee, 'Reponses', EN_TETE_REPONSES);
  supprimerColonnesApres(idFichier, 'Reponses', EN_TETE_REPONSES.length);
  mettreAuFormatTexte(idFichier, 'Reponses', COLONNES_JOURNAL_AU_FORMAT_TEXTE);
  ecrirePropriete('JOURNAL_' + annee, idFichier);
  return idFichier;
}

// Un fichier enregistré mais introuvable n'est jamais recréé : cela masquerait une perte de données.
function ouvrirJournalDeLAnnee(annee) {
  const id = lirePropriete('JOURNAL_' + annee);
  if (!id) return creerJournalDeLAnnee(annee);
  let enTete;
  try {
    if (!ongletExiste(id, 'Reponses')) throw creerErreur('journal_introuvable');
    enTete = lireEnTete(id, 'Reponses');
  } catch (erreur) {
    throw creerErreur('journal_introuvable');
  }
  // Un journal à 15 colonnes (créé avant l'amendement du 16 novembre) n'est pas modifié : l'auteur décide.
  if (JSON.stringify(enTete) !== JSON.stringify(EN_TETE_REPONSES)) throw creerErreur('journal_introuvable');
  return id;
}

function ajouterAuJournal(annee, lignes) {
  const id = ouvrirJournalDeLAnnee(annee);
  ajouterLignes(id, 'Reponses', lignes);
  forcerEcriture();
}
