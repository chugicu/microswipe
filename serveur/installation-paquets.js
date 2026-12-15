// Fonctions lancées à la main depuis l'éditeur Apps Script : création du Contenu fictif et essai des paquets (lot-306.md § 6.9).
// Elles ne touchent jamais au fichier Contenu réel et ne journalisent aucune valeur de contenu.

function exigerEnvironnementDeTest(nom) {
  if (lirePropriete('ENVIRONNEMENT') !== 'test') throw new Error(nom + ' ne se lance qu\'en environnement de test.');
}

function installerContenuFictif() {
  exigerEnvironnementDeTest('installerContenuFictif');
  if (lirePropriete('ID_CONTENU_FICTIF')) throw new Error('Le Contenu fictif existe déjà. Rien n\'a été créé.');
  const contenu = contenuFictifDEssai();
  const onglets = [
    ['Reglages', contenu.reglages],
    ['Mondes', contenu.mondes],
    ['Niveaux', contenu.niveaux],
    ['Composition', contenu.composition],
    ['Questions', contenu.questions],
    ['Sources', contenu.sources],
    ['Faits_fictifs', contenu.faits.Faits_fictifs],
  ];
  const nom = 'Microbio – test – Contenu fictif';
  const idFichier = creerClasseur(nom, 'Reglages', contenu.reglages.enTete);
  mettreAuFormatTexte(idFichier, 'Reglages', 'toutes');
  onglets.slice(1).forEach(([onglet, donnees]) => creerOnglet(idFichier, onglet, donnees.enTete));
  onglets.forEach(([onglet, donnees]) => {
    const lignes = donnees.lignes.map((ligne) => donnees.enTete.map((colonne) => (ligne.valeurs[colonne] === undefined ? '' : ligne.valeurs[colonne])));
    ajouterLignes(idFichier, onglet, lignes);
  });
  ecrirePropriete('ID_CONTENU_FICTIF', idFichier);
  console.log(nom + ' : ' + idFichier);
}

function essaiEgal(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function essaiExiger(condition, message) {
  if (!condition) throw new Error(message);
}

function essaiIds(lignes) {
  return lignes.map((ligne) => ligne.ID);
}

// Réglages attendus, sauf contenu.version comparée à la version rendue.
function essaiComparerReglages(reglages, attendus, version) {
  const voulus = Object.assign({}, attendus, { 'contenu.version': String(version) });
  essaiExiger(essaiEgal(reglages, voulus), 'reglages différents de l\'attendu');
}

function essaiComparerPaquet(paquet, attendu, version, avecEtat) {
  ['mondes', 'niveaux', 'questions', 'composition'].forEach((section) => {
    essaiExiger(essaiEgal(essaiIds(paquet[section]), attendu[section]), 'section ' + section + ' : identifiants différents');
  });
  const ongletsAttendus = Object.keys(attendu.faits);
  essaiExiger(essaiEgal(Object.keys(paquet.faits).sort(), ongletsAttendus.slice().sort()), 'faits : onglets différents');
  ongletsAttendus.forEach((onglet) => {
    const lignes = paquet.faits[onglet];
    essaiExiger(essaiEgal(essaiIds(lignes), attendu.faits[onglet].map((fait) => fait.ID)), 'faits : identifiants différents');
    lignes.forEach((ligne, rang) => {
      essaiExiger(essaiEgal(Object.keys(ligne), attendu.faits[onglet][rang].colonnes), 'faits : colonnes différentes');
    });
  });
  essaiExiger(essaiEgal(paquet.compositionPrevue, attendu.compositionPrevue), 'compositionPrevue différente');
  essaiComparerReglages(paquet.reglages, attendu.reglages, version);
  if (avecEtat) {
    const motifs = attenduDuContenuFictif().motifs;
    const etat = {};
    Object.keys(paquet.etatDesQuestions).forEach((id) => { etat[id] = paquet.etatDesQuestions[id].motifs; });
    essaiExiger(essaiEgal(etat, motifs), 'etatDesQuestions : motifs différents');
  }
}

function modifierQuestionFictive(idFictif, valeurs) {
  sousVerrou(() => {
    const question = trouverLigne(idFictif, 'Questions', 'ID', 'Q-000001');
    essaiExiger(question !== null, 'Q-000001 introuvable');
    ecrireLigne(idFictif, 'Questions', question.numero, valeurs);
    const reglage = trouverLigne(idFictif, 'Reglages', 'Clé', 'contenu.version');
    essaiExiger(reglage !== null, 'contenu.version introuvable');
    ecrireLigne(idFictif, 'Reglages', reglage.numero, { Valeur: String(versEntier(texteDeCellule(reglage.valeurs['Valeur'])) + 1) });
  });
}

function essaiPaquets() {
  exigerEnvironnementDeTest('essaiPaquets');
  const idFictif = lirePropriete('ID_CONTENU_FICTIF');
  if (!idFictif) throw new Error('Lance d\'abord installerContenuFictif.');
  const dependances = dependancesDesPaquets(CIBLE_PAQUETS_ESSAI);
  const attendu = attenduDuContenuFictif();
  const demande = (paquet, versionLocale) => servirContenu({ paquet, versionLocale }, 'compte-essai-A', dependances);

  const reponse1 = demande('internes', null);
  essaiExiger(reponse1.ok && reponse1.aJour === false, 'étape 1 : réponse inattendue');
  essaiComparerPaquet(reponse1.paquet, attendu.internes, reponse1.versionContenu, false);
  console.log('Étape 1 réussie (version ' + reponse1.versionContenu + ').');

  const reponse2 = demande('internes', reponse1.versionContenu);
  essaiExiger(reponse2.aJour === true && !Object.prototype.hasOwnProperty.call(reponse2, 'paquet'), 'étape 2 : le téléphone devait être à jour');
  console.log('Étape 2 réussie.');

  let code = null;
  try {
    demande('admin', null);
  } catch (erreur) {
    code = codeDeLErreur(erreur);
  }
  essaiExiger(code === 'droit_refuse', 'étape 3 : droit_refuse attendu, reçu ' + code);
  console.log('Étape 3 réussie : droit_refuse.');

  const admin = JSON.parse(dependances.lirePaquet('admin'));
  essaiComparerPaquet(admin, attendu.admin, reponse1.versionContenu, true);
  console.log('Étape 4 réussie.');

  modifierQuestionFictive(idFictif, { 'Archivé le': maintenant() });
  const reponse5 = demande('internes', null);
  essaiExiger(reponse5.versionContenu > reponse1.versionContenu, 'étape 5 : la version n\'a pas augmenté');
  essaiExiger(!essaiIds(reponse5.paquet.questions).includes('Q-000001'), 'étape 5 : Q-000001 est encore dans le paquet');
  essaiExiger(!essaiIds(reponse5.paquet.composition).includes('CMP-000001'), 'étape 5 : CMP-000001 est encore dans le paquet');
  console.log('Étape 5 réussie (version ' + reponse5.versionContenu + ').');

  modifierQuestionFictive(idFictif, { 'Archivé le': '' });
  const reponse6 = demande('internes', null);
  essaiExiger(reponse6.versionContenu > reponse5.versionContenu, 'étape 6 : la version n\'a pas augmenté');
  essaiComparerPaquet(reponse6.paquet, attendu.internes, reponse6.versionContenu, false);
  console.log('Étape 6 réussie (version ' + reponse6.versionContenu + ').');

  const debut = Date.now();
  const reelle = servirContenu({ paquet: 'internes', versionLocale: null }, 'compte-essai-A', dependancesDesPaquets(CIBLE_PAQUETS_REELLE));
  const duree = Date.now() - debut;
  essaiExiger(reelle.ok === true, 'étape 7 : réponse refusée');
  console.log('Étape 7 réussie : ' + duree + ' ms ; ' + JSON.stringify(resumerPaquet(reelle.paquet)) + ' ; ' + JSON.stringify(reelle.paquet).length + ' caractères.');
}
