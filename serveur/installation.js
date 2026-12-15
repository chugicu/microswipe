// Fonctions lancées à la main depuis l'éditeur Apps Script : installation de l'environnement de test et essai du stockage (lot-301.md § 6.10 et § 6.11).

const EN_TETES_DES_REGLAGES = ['Clé', 'Valeur', 'Description', 'Modifié le', 'Modifié par'];
const EN_TETES_DES_PROFILS = [
  'ID compte', 'Pseudo', 'Classement', 'Droit contenu', 'Droit résultats', 'Équipe',
  'Origine', 'Consentement le', 'Version de la notice', 'Pré-test le', 'Post-test le', 'Créé le',
];

function installerEnvironnementDeTest() {
  const proprietes = {};
  ['ENVIRONNEMENT', 'ID_DOSSIER_DONNEES', 'ID_CONTENU', 'ID_JOUEURS'].forEach((nom) => {
    const valeur = lirePropriete(nom);
    if (valeur !== null) proprietes[nom] = valeur;
  });
  if (!peutInstaller(proprietes)) {
    throw new Error('Installation refusée : propriété déjà présente (' + Object.keys(proprietes).join(', ') + '). Rien n\'a été créé.');
  }
  ecrirePropriete('ENVIRONNEMENT', 'test');

  const nomDuDossier = 'Microbio – test – données';
  const idDossier = creerDossier(nomDuDossier);
  ecrirePropriete('ID_DOSSIER_DONNEES', idDossier);
  console.log(nomDuDossier + ' : ' + idDossier);

  const nomDuContenu = 'Microbio – test – Contenu';
  const idContenu = creerClasseur(nomDuContenu, 'Reglages', EN_TETES_DES_REGLAGES);
  mettreAuFormatTexte(idContenu, 'Reglages', 'toutes');
  ajouterLignes(idContenu, 'Reglages', [['contenu.version', '0', 'Version du contenu', maintenant(), 'installation']]);
  ecrirePropriete('ID_CONTENU', idContenu);
  console.log(nomDuContenu + ' : ' + idContenu);

  const nomDesJoueurs = 'Microbio – test – Joueurs';
  const idJoueurs = creerClasseur(nomDesJoueurs, 'Profils', EN_TETES_DES_PROFILS);
  mettreAuFormatTexte(idJoueurs, 'Profils', 'toutes');
  ecrirePropriete('ID_JOUEURS', idJoueurs);
  console.log(nomDesJoueurs + ' : ' + idJoueurs);
}

function essaiStockage() {
  if (lirePropriete('ENVIRONNEMENT') !== 'test') throw new Error('essaiStockage ne se lance qu\'en environnement de test.');
  const idJoueurs = lirePropriete('ID_JOUEURS');
  if (!ongletExiste(idJoueurs, 'Essai 301')) creerOnglet(idJoueurs, 'Essai 301', ['Clé', 'Valeur']);

  sousVerrou(() => {
    const avant = lireOnglet(idJoueurs, 'Essai 301').lignes.length;
    ajouterLignes(idJoueurs, 'Essai 301', [['essai-A', '1'], ['essai-B', '2']]);
    const apres = lireOnglet(idJoueurs, 'Essai 301').lignes.length;
    if (apres !== avant + 2) throw new Error('Ajout : ' + avant + ' lignes avant, ' + apres + ' après.');
    console.log('Étape 3 réussie : ' + avant + ' → ' + apres + ' lignes.');
  });

  const ligne = trouverLigne(idJoueurs, 'Essai 301', 'Clé', 'essai-B');
  if (ligne === null) throw new Error('essai-B introuvable.');
  sousVerrou(() => ecrireLigne(idJoueurs, 'Essai 301', ligne.numero, { Valeur: '3' }));
  const relue = trouverLigne(idJoueurs, 'Essai 301', 'Clé', 'essai-B');
  if (relue === null || texteDeCellule(relue.valeurs['Valeur']) !== '3' || relue.numero !== ligne.numero) {
    throw new Error('Écriture de la ligne ' + ligne.numero + ' non retrouvée.');
  }
  console.log('Étape 4 réussie : ligne ' + ligne.numero + ' = 3.');

  let code = null;
  try {
    verifierEcritureAutorisee('x', 'x');
  } catch (erreur) {
    code = codeDeLErreur(erreur);
  }
  if (code !== 'ecriture_interdite') throw new Error('Le garde-fou de Carnet Réa n\'a pas levé ecriture_interdite.');
  console.log('Étape 5 réussie : ecriture_interdite.');
  console.log('contenu.version = ' + lireVersionContenu());
}
