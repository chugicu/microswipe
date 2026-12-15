// Fonction lancée à la main depuis l'éditeur Apps Script : attribution des droits à un compte de Carnet Réa (lot-302.md § 6.8).
// Depuis le lot 303, le serveur de test lit les vrais comptes de Carnet Réa ; le fichier de comptes fictif et ses deux fonctions (installation, essai) sont retirés.

function appliquerDroitsDemandes() {
  const texte = lirePropriete('DROITS_A_ACCORDER');
  if (texte === null) throw new Error('Rien à faire : la propriété DROITS_A_ACCORDER est absente.');
  const demande = lireDemandeDeDroits(texte);

  const idCarnetRea = lirePropriete('ID_CARNET_REA');
  if (idCarnetRea === null) throw creerErreur('configuration_invalide');
  const compte = trouverCompte(lireColonnes(idCarnetRea, 'Utilisateurs', ['id', 'del', 'actif', 'anon']), demande.idCompte);
  if (compte === null || versBooleenCarnetRea(compte.valeurs.del) || versBooleenCarnetRea(compte.valeurs.anon)) {
    throw new Error('Compte inconnu : ' + demande.idCompte + '. Rien n\'a été écrit.');
  }

  const idJoueurs = lirePropriete('ID_JOUEURS');
  sousVerrou(() => {
    const lignes = lireColonnes(idJoueurs, 'Profils', ['ID compte'])
      .filter((ligne) => texteDeCellule(ligne.valeurs['ID compte']) === demande.idCompte);
    if (lignes.length > 1) throw new Error('Plusieurs lignes Profils pour ' + demande.idCompte + '. Rien n\'a été écrit.');
    if (lignes.length === 1) {
      ecrireLigne(idJoueurs, 'Profils', lignes[0].numero, {
        [COLONNE_DU_DROIT.contenu]: demande.contenu,
        [COLONNE_DU_DROIT.resultats]: demande.resultats,
      });
    } else {
      ajouterLignes(idJoueurs, 'Profils', [
        ligneProfilsNouvelle(lireEnTete(idJoueurs, 'Profils'), demande.idCompte, demande.contenu, demande.resultats, maintenant()),
      ]);
    }
  });
  effacerPropriete('DROITS_A_ACCORDER');
  console.log('Droits écrits pour ' + demande.idCompte + ' : contenu = ' + demande.contenu + ', résultats = ' + demande.resultats);
}

// Fonction lancée à la main depuis l'éditeur : dit quelle étape de la lecture de Carnet Réa échoue, sans rien écrire ni afficher de donnée ni d'identifiant.
function diagnostiquerCarnetRea() {
  const id = lirePropriete('ID_CARNET_REA');
  if (id === null || id === '') {
    console.log('ID_CARNET_REA : absent ou vide');
    return;
  }
  console.log('ID_CARNET_REA : présent, ' + id.length + ' caractères' + (id !== id.trim() ? ', ESPACE ou retour à la ligne en trop' : ''));
  const etapes = [
    ['ouverture et onglet Sessions', () => ongletExiste(id, 'Sessions')],
    ['en-tête de Sessions', () => lireEnTete(id, 'Sessions').length + ' colonnes'],
    ['onglet Utilisateurs', () => ongletExiste(id, 'Utilisateurs')],
    ['colonnes id, del, actif, anon de Utilisateurs', () => lireColonnes(id, 'Utilisateurs', ['id', 'del', 'actif', 'anon']).length + ' lignes'],
    ['onglet Config', () => ongletExiste(id, 'Config')],
    ['ligne securite de Config', () => (trouverLigne(id, 'Config', 'id', 'securite') !== null ? 'trouvée' : 'absente')],
  ];
  etapes.forEach((etape) => {
    try {
      console.log(etape[0] + ' : ok (' + etape[1]() + ')');
    } catch (erreur) {
      // Le message est tronqué et les longues suites de caractères (identifiants) sont masquées.
      const message = String(erreur && erreur.message ? erreur.message : erreur).replace(/[A-Za-z0-9_-]{25,}/g, '…').slice(0, 200);
      console.log(etape[0] + ' : ÉCHEC — ' + message);
    }
  });
}
