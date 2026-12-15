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
