// Fonctions lancées à la main depuis l'éditeur Apps Script : fichier de comptes fictif de l'environnement de test, attribution des droits, essai de la session (lot-302.md § 6.7 à § 6.9).
// Jusqu'au lot 303, le serveur de test lit ce fichier fictif ; aucune donnée réelle de Carnet Réa n'entre ici.

const LETTRES_DES_JETONS_D_ESSAI = ['A', 'B', 'C', 'D', 'E', 'F'];
const ACTIVITE_LOINTAINE_MS = '4102444800000';

function installerComptesFictifs() {
  if (lirePropriete('ENVIRONNEMENT') !== 'test') throw new Error('installerComptesFictifs ne se lance qu\'en environnement de test.');
  if (lirePropriete('ID_CARNET_REA') !== null) throw new Error('Installation refusée : ID_CARNET_REA existe déjà. Rien n\'a été créé.');

  const nom = 'Microbio – test – comptes fictifs';
  const enTeteSessions = ['jeton (empreinte)', 'uid', 'créé', 'dernière activité'];
  const id = creerClasseur(nom, 'Sessions', enTeteSessions);
  mettreAuFormatTexte(id, 'Sessions', 'toutes');
  creerOnglet(id, 'Utilisateurs', ['id', 'upd', 'del', 'colonne-fictive-A', 'actif', 'colonne-fictive-B', 'anon']);
  creerOnglet(id, 'Config', ['id', 'upd', 'del', 'valeur']);

  // Les jetons d'essai n'existent que dans les propriétés du script de test.
  const jetons = LETTRES_DES_JETONS_D_ESSAI.map((lettre) => {
    const jeton = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    ecrirePropriete('JETON_ESSAI_' + lettre, jeton);
    return jeton;
  });

  const utilisateur = (compte, del, actif, anon) => [compte, '0', del, 'ne-pas-lire', actif, 'ne-pas-lire', anon];
  ajouterLignes(id, 'Utilisateurs', [
    utilisateur('compte-essai-A', '0', '1', '0'),
    utilisateur('compte-essai-B', '0', '0', '0'),
    utilisateur('compte-essai-C', '0', '0', '1'),
    utilisateur('compte-essai-D', '1', '1', '0'),
    utilisateur('compte-essai-E', '0', '1', '0'),
  ]);
  const comptes = ['compte-essai-A', 'compte-essai-B', 'compte-essai-C', 'compte-essai-D', 'compte-essai-E', 'compte-essai-inconnu'];
  ajouterLignes(id, 'Sessions', jetons.map((jeton, i) => [
    empreinteDuJeton(jeton), comptes[i], '0', i === 4 ? '1000' : ACTIVITE_LOINTAINE_MS,
  ]));
  ajouterLignes(id, 'Config', [['securite', '0', '0', '{"sessionJours":14}']]);

  // En dernier : à partir de là, le module de stockage refuse toute écriture dans ce fichier.
  ecrirePropriete('ID_CARNET_REA', id);
  console.log(nom + ' : ' + id);
}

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

// Rend le code de l'erreur levée par fn, ou null si elle ne lève rien.
function codeLeve(fn) {
  try {
    fn();
  } catch (erreur) {
    return codeDeLErreur(erreur);
  }
  return null;
}

function exigerEgal(etape, obtenu, attendu) {
  if (obtenu !== attendu) throw new Error('Étape ' + etape + ' : obtenu « ' + obtenu + ' », attendu « ' + attendu + ' ».');
}

function essaiSession() {
  if (lirePropriete('ENVIRONNEMENT') !== 'test') throw new Error('essaiSession ne se lance qu\'en environnement de test.');
  if (lirePropriete('JETON_ESSAI_A') === null) throw new Error('JETON_ESSAI_A absent : lance installerComptesFictifs.');
  const idCarnetRea = lirePropriete('ID_CARNET_REA');

  const appeler = (session) => traiterRequete(JSON.stringify({ action: 'profil', session }), {
    lireConfiguration: lireConfigurationDuScript,
    actions: tableDesActions(),
    verifierSession: verifierSession,
    journaliserErreur: journaliserErreur,
  });

  exigerEgal(1, empreinteDuJeton('abc'), 'ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0');
  console.log('Étape 1 réussie : empreinte de contrôle.');

  LETTRES_DES_JETONS_D_ESSAI.forEach((lettre) => {
    const reponse = appeler(lirePropriete('JETON_ESSAI_' + lettre));
    if (lettre === 'A') {
      exigerEgal(2, reponse.ok + ' ' + reponse.idCompte, 'true compte-essai-A');
    } else {
      exigerEgal(2, reponse.ok + ' ' + reponse.erreur, 'false session_invalide');
    }
  });
  console.log('Étape 2 réussie : A valide, B à F refusés.');

  [null, 'trop-court'].forEach((session) => {
    const reponse = appeler(session);
    exigerEgal(3, reponse.ok + ' ' + reponse.erreur, 'false session_invalide');
  });
  console.log('Étape 3 réussie : sessions absente et mal formée refusées.');

  exigerEgal(4, codeLeve(() => ajouterLignes(idCarnetRea, 'Sessions', [['x', 'x', 'x', 'x']])), 'ecriture_interdite');
  exigerEgal(4, codeLeve(() => lireOnglet(idCarnetRea, 'Utilisateurs')), 'lecture_interdite');
  exigerEgal(4, codeLeve(() => lireColonnes(idCarnetRea, 'Utilisateurs', ['id', 'colonne-fictive-A'])), 'lecture_interdite');
  exigerEgal(4, codeLeve(() => trouverLigne(idCarnetRea, 'Config', 'id', 'autre')), 'lecture_interdite');
  console.log('Étape 4 réussie : lectures et écritures interdites refusées.');

  const jetonA = lirePropriete('JETON_ESSAI_A');
  ecrirePropriete('DROITS_A_ACCORDER', 'compte-essai-A;oui;non');
  appliquerDroitsDemandes();
  const profil = appeler(jetonA);
  exigerEgal(5, profil.droits.contenu + ' ' + profil.droits.resultats, 'true false');
  exigerEgal(5, codeLeve(() => exigerDroit('compte-essai-A', 'contenu')), null);
  exigerEgal(5, codeLeve(() => exigerDroit('compte-essai-A', 'resultats')), 'droit_refuse');
  console.log('Étape 5 réussie : droits accordés et relus.');

  ecrirePropriete('DROITS_A_ACCORDER', 'compte-essai-A;non;non');
  appliquerDroitsDemandes();
  exigerEgal(6, codeLeve(() => exigerDroit('compte-essai-A', 'contenu')), 'droit_refuse');
  console.log('Étape 6 réussie : droit retiré, refus dans la même exécution.');
}
