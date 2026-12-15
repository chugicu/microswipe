// Fonctions lancées à la main depuis l'éditeur Apps Script : conversion du tableur, tableur fictif et essai (lot-305.md § 6.9 et § 6.10).
// `analyserTableur` et `convertirTableur` lisent du contenu réel : seul l'auteur les lance (§ 6.11).

function analyserTableur() {
  analyserTableurDe(CIBLE_CONVERSION_REELLE);
}

function convertirTableur() {
  convertirTableurVers(CIBLE_CONVERSION_REELLE);
}

// Tout est écrit en texte : dans la Sheet fictive, il n'y a ni cellule nombre ni cellule date.
// `protegerTexte` est nécessaire ici aussi : sans lui, Sheets prend `=Valeur` pour une formule (#NAME?).
function lignesTexteDuTableurFictif(matrice) {
  const largeur = matrice.reduce((plusGrande, ligne) => Math.max(plusGrande, ligne.length), 0);
  const titres = [];
  for (let i = 1; i <= largeur; i++) titres.push('Titre fictif ' + i);
  const autres = matrice.slice(1).map((ligne) => {
    const texte = ligne.map((valeur) => protegerTexte(texteDeCellule(valeur)));
    while (texte.length < largeur) texte.push('');
    return texte;
  });
  return { titres, autres };
}

function installerTableurFictif() {
  exigerEnvironnementDeTestPourConversion();
  if (lirePropriete('ID_TABLEUR_FICTIF') !== null || lirePropriete('ID_CONTENU_ESSAI_CONVERSION') !== null) {
    throw new Error('Installation refusée : le tableur fictif existe déjà. Rien n\'a été créé.');
  }

  const tableur = tableurFictifDEssai();
  const nomDuTableur = 'Microbio – test – Tableur fictif';
  let idTableur = null;
  tableur.noms.forEach((nom, rang) => {
    const { titres, autres } = lignesTexteDuTableurFictif(matriceFictiveDe(tableur, nom));
    if (rang === 0) {
      idTableur = creerClasseur(nomDuTableur, nom, titres);
      mettreAuFormatTexte(idTableur, nom, 'toutes');
    } else {
      creerOnglet(idTableur, nom, titres);
    }
    ajouterLignes(idTableur, nom, autres);
  });
  console.log(nomDuTableur + ' : ' + idTableur);

  const nomDuContenu = 'Microbio – test – Contenu d\'essai de conversion';
  const idContenu = creerClasseur(nomDuContenu, 'Reglages', EN_TETES_DES_REGLAGES);
  mettreAuFormatTexte(idContenu, 'Reglages', 'toutes');
  ajouterLignes(idContenu, 'Reglages', [['contenu.version', '0', 'Version du contenu', maintenant(), 'installation']]);
  ecrirePropriete('ID_CONTENU_ESSAI_CONVERSION', idContenu);
  console.log(nomDuContenu + ' : ' + idContenu);

  ecrirePropriete('ID_TABLEUR_FICTIF', idTableur);
}

function comptesParType(signalements) {
  const comptes = {};
  signalements.forEach((s) => { comptes[s.type] = (comptes[s.type] || 0) + 1; });
  return comptes;
}

// Les sept étapes du § 6.10 ; le journal ne reçoit que des nombres et des noms de types.
function essaiConversion() {
  exigerEnvironnementDeTestPourConversion();
  const cible = CIBLE_CONVERSION_ESSAI;
  const { idTableur, idContenu } = lireLaCible(cible);
  const attendu = attenduDuTableurFictif(true);
  const verifier = (condition, message) => {
    if (!condition) throw new Error('Essai de conversion : ' + message);
  };
  const premiereFois = lirePropriete(cible.proprieteEtat) === null;
  const nombresDeLignes = () => PLAN_DE_CONVERSION.map((entree) => lireOnglet(idContenu, entree.onglet).lignes.length);

  // Étape 1 : analyse du tableur fictif.
  if (premiereFois) {
    verifier(JSON.stringify(listerOnglets(idContenu)) === JSON.stringify(['Reglages']), 'étape 1, le fichier Contenu d\'essai n\'est pas vierge.');
  }
  const preparation = analyserTableurDe(cible);
  verifier(preparation.convertible === attendu.convertible, 'étape 1, convertible différent.');
  verifier(lirePropriete(cible.proprieteRapport) !== null, 'étape 1, aucun rapport.');
  let nombreDeSignalements = 0;
  PLAN_DE_CONVERSION.forEach((entree, rang) => {
    const resultat = preparation.onglets.find((o) => o.onglet === entree.onglet);
    const prevu = attendu.onglets[entree.onglet];
    verifier(resultat !== undefined && JSON.stringify(resultat.compte) === JSON.stringify(prevu.compte), 'étape 1, compte différent pour l\'onglet n° ' + (rang + 1) + '.');
    const obtenus = comptesParType(resultat.signalements);
    const prevus = comptesParType(prevu.signalements);
    verifier(JSON.stringify(Object.keys(obtenus).sort().map((t) => [t, obtenus[t]])) === JSON.stringify(Object.keys(prevus).sort().map((t) => [t, prevus[t]])), 'étape 1, signalements différents pour l\'onglet n° ' + (rang + 1) + '.');
    nombreDeSignalements += resultat.signalements.length;
  });
  console.log('Étape 1 réussie : ' + preparation.onglets.length + ' onglets, ' + nombreDeSignalements + ' signalements.');

  // Étape 2 : conversion, une seule fois.
  if (premiereFois) {
    convertirTableurVers(cible);
    console.log('Étape 2 réussie : conversion faite.');
  } else {
    console.log('Étape 2 : déjà faite.');
  }

  // Étape 3 : onglets, en-têtes et nombres de lignes.
  PLAN_DE_CONVERSION.forEach((entree, rang) => {
    const lu = lireOnglet(idContenu, entree.onglet);
    verifier(JSON.stringify(lu.enTete) === JSON.stringify(enTeteCibleDe(entree)), 'étape 3, en-tête différent pour l\'onglet n° ' + (rang + 1) + '.');
    verifier(lu.lignes.length === attendu.onglets[entree.onglet].compte.converties, 'étape 3, nombre de lignes différent pour l\'onglet n° ' + (rang + 1) + '.');
  });
  ONGLETS_CREES_VIDES.forEach((entree, rang) => {
    const lu = lireOnglet(idContenu, entree.onglet);
    verifier(JSON.stringify(lu.enTete) === JSON.stringify(entree.enTete), 'étape 3, en-tête différent pour l\'onglet vide n° ' + (rang + 1) + '.');
    verifier(lu.lignes.length === 0, 'étape 3, l\'onglet vide n° ' + (rang + 1) + ' a des lignes.');
  });
  console.log('Étape 3 réussie : ' + PLAN_DE_CONVERSION.length + ' onglets de faits et ' + ONGLETS_CREES_VIDES.length + ' onglets vides.');

  // Étape 4 : lectures par identifiant.
  attendu.controles.forEach((controle, rang) => {
    const entree = PLAN_DE_CONVERSION.find((e) => e.onglet === controle.onglet);
    const ligne = trouverLigne(idContenu, controle.onglet, entree.identifiant.colonne, controle.cle);
    verifier((ligne !== null) === controle.present, 'étape 4, contrôle n° ' + (rang + 1) + ' : présence différente.');
    if (controle.colonne !== undefined) {
      verifier(ligne !== null && texteDeCellule(ligne.valeurs[controle.colonne]) === controle.valeur, 'étape 4, contrôle n° ' + (rang + 1) + ' : valeur relue différente.');
    }
  });
  console.log('Étape 4 réussie : ' + attendu.controles.length + ' contrôles.');

  // Étape 5 : réglages et version.
  REGLAGES_CREES_PAR_LA_CONVERSION.forEach((reglage, rang) => {
    const ligne = trouverLigne(idContenu, 'Reglages', 'Clé', reglage.cle);
    verifier(ligne !== null && texteDeCellule(ligne.valeurs['Valeur']) === '', 'étape 5, réglage n° ' + (rang + 1) + ' absent ou rempli.');
  });
  oublierReglages();
  const versionApresConversion = versEntier(texteDeCellule(trouverLigne(idContenu, 'Reglages', 'Clé', 'contenu.version').valeurs['Valeur']));
  verifier(versionApresConversion === 1, 'étape 5, version ' + versionApresConversion + ' au lieu de 1.');
  console.log('Étape 5 réussie : ' + REGLAGES_CREES_PAR_LA_CONVERSION.length + ' réglages vides, version ' + versionApresConversion + '.');

  // Étape 6 : une seconde conversion est refusée et ne change rien.
  const avant = nombresDeLignes();
  let code = null;
  try {
    convertirTableurVers(cible);
  } catch (erreur) {
    code = codeDeLErreur(erreur);
  }
  verifier(code === 'conversion_deja_faite', 'étape 6, la seconde conversion n\'a pas levé conversion_deja_faite.');
  verifier(JSON.stringify(nombresDeLignes()) === JSON.stringify(avant), 'étape 6, des lignes ont changé.');
  const versionFinale = versEntier(texteDeCellule(trouverLigne(idContenu, 'Reglages', 'Clé', 'contenu.version').valeurs['Valeur']));
  verifier(versionFinale === 1, 'étape 6, version ' + versionFinale + ' au lieu de 1.');
  console.log('Étape 6 réussie : conversion_deja_faite, version ' + versionFinale + '.');

  // Étape 7 : le tableur fictif n'a pas bougé.
  const fictif = tableurFictifDEssai();
  verifier(JSON.stringify(listerOnglets(idTableur)) === JSON.stringify(fictif.noms), 'étape 7, onglets différents.');
  fictif.noms.forEach((nom, rang) => {
    const attenduLignes = matriceFictiveDe(fictif, nom).length;
    verifier(lireValeursBrutes(idTableur, nom).length === attenduLignes, 'étape 7, nombre de lignes différent pour l\'onglet n° ' + (rang + 1) + '.');
  });
  console.log('Étape 7 réussie : ' + fictif.noms.length + ' onglets inchangés.');
}
