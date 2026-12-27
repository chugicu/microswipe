// Fonction d'essai de l'écriture de contenu, lancée à la main depuis l'éditeur Apps Script (lot-315.md § 6.6).
// N'écrit que dans le Contenu fictif, n'ajoute aucune suggestion, ne journalise que des codes et des nombres.

const COMPTE_D_ESSAI_DE_L_ECRITURE = 'compte-essai-315';
const QUESTION_D_ESSAI_DE_L_ECRITURE = 'Q-000001';

function essaiEcritureDeContenu() {
  exigerEnvironnementDeTest('essaiEcritureDeContenu');
  const idFictif = lirePropriete('ID_CONTENU_FICTIF');
  if (!idFictif) throw new Error('Lance d\'abord installerContenuFictif.');
  const id = QUESTION_D_ESSAI_DE_L_ECRITURE;
  const compte = COMPTE_D_ESSAI_DE_L_ECRITURE;
  const reelles = dependancesDEcriture('ID_CONTENU_FICTIF');
  const dependances = Object.assign({}, reelles, { exigerDroit: () => {} });
  const origine = lireQuestionDe(idFictif, id);
  essaiExiger(origine !== null, id + ' introuvable');
  const lignesDHistorique = () => (ongletExiste(idFictif, 'Historique') ? lireColonnes(idFictif, 'Historique', ['Date']).length : 0);
  const historiqueAvant = lignesDHistorique();

  const ecrire = (etape, construirePlan) => {
    const debut = Date.now();
    const reponse = ecrireUneQuestion(compte, id, CANAL_DU_MODE_TEST, construirePlan, dependances);
    console.log(etape + ' : ' + (reponse.dejaFait ? 'déjà fait' : 'réussie') + ', ' + (Date.now() - debut) + ' ms');
    return reponse;
  };
  const corriger = (etape, colonne, avant, apres) => {
    const changements = lireDemandeDeCorrection({ changements: [{ colonne, avant, apres }] });
    return ecrire(etape, (valeurs, trace) => planDeCorrection(valeurs, changements, trace));
  };
  // Reconstruits par la demande « internes » ; « admin » est relu tel qu'écrit.
  const paquets = () => {
    const dependancesPaquets = dependancesDesPaquets(CIBLE_PAQUETS_ESSAI);
    const internes = servirContenu({ paquet: 'internes', versionLocale: null }, compte, dependancesPaquets).paquet;
    return { internes, admin: JSON.parse(dependancesPaquets.lirePaquet('admin')) };
  };
  const contient = (paquet) => essaiIds(paquet.questions).includes(id);

  try {
    let code = null;
    try {
      ecrireUneQuestion(compte, id, CANAL_DU_MODE_TEST, planDArchivage, reelles);
    } catch (erreur) {
      code = codeDeLErreur(erreur);
    }
    essaiExiger(code === 'droit_refuse', 'étape 1 : droit_refuse attendu, reçu ' + code);
    console.log('1 : droit_refuse');

    const statut = texteDeCellule(origine.valeurs['Statut']);
    let enonce = texteDeCellule(origine.valeurs['Énoncé']);
    let avantLeDernier = enonce;
    ['=', '+', '-', '@'].forEach((signe, rang) => {
      const apres = signe + ' essai 315';
      const reponse = corriger('2.' + (rang + 1), 'Énoncé', enonce, apres);
      essaiExiger(reponse.ligne['Énoncé'] === apres, 'étape 2 : texte relu différent (rang ' + (rang + 1) + ')');
      essaiExiger(reponse.ligne['Statut'] === statut, 'étape 2 : statut changé');
      avantLeDernier = enonce;
      enonce = apres;
    });

    const version = lireVersionDe(idFictif);
    const renvoi = corriger('3', 'Énoncé', avantLeDernier, enonce);
    essaiExiger(renvoi.dejaFait === true && renvoi.versionContenu === version, 'étape 3 : le renvoi a écrit');

    const leurres = corriger('4', 'Leurres', texteDeCellule(origine.valeurs['Leurres']), 'Leurre 1; Leurre 2');
    essaiExiger(leurres.ligne['Statut'] === STATUT_A_VALIDER, 'étape 4 : statut inattendu');
    let lus = paquets();
    essaiExiger(!contient(lus.internes), 'étape 4 : encore dans « internes »');
    essaiExiger(contient(lus.admin) && lus.admin.etatDesQuestions[id].motifs.includes('question_non_validee'), 'étape 4 : motif absent de « admin »');
    console.log('4 : filtre réussi');

    const archivee = ecrire('5.1', planDArchivage);
    lus = paquets();
    essaiExiger(!contient(lus.internes) && !contient(lus.admin), 'étape 5 : encore dans un paquet');
    ecrire('5.2', (valeurs, trace) => planDeRetablissement(valeurs, archivee.ligne['Archivé le'], trace));
    essaiExiger(contient(paquets().admin), 'étape 5 : absente de « admin » après rétablissement');
    console.log('5 : filtre réussi');
  } finally {
    // La ligne d'origine est remise telle quelle, même après un échec.
    sousVerrou(() => {
      const actuelle = lireQuestionDe(idFictif, id);
      ecrireLigneEntiere(idFictif, 'Questions', actuelle.numero,
        origine.enTete.map((nom) => protegerTexte(texteDeCellule(origine.valeurs[nom]))));
      augmenterVersionDuContenu(idFictif, maintenant(), compte);
    });
    console.log('6 : ligne d\'origine remise ; lignes d\'Historique ajoutées : ' + (lignesDHistorique() - historiqueAvant));
  }
}

const COMPTE_D_ESSAI_DES_FAITS = 'compte-essai-316';
const FAIT_D_ESSAI = { onglet: 'Faits_fictifs', identifiant: 'FF-01', champ: 'Colonne A' };

// Essai de la correction d'un fait et de la validation (lot-316.md § 6.5) : Contenu fictif seulement, codes, identifiants fictifs et durées au journal.
function essaiFaitsEtValidation() {
  exigerEnvironnementDeTest('essaiFaitsEtValidation');
  const idFictif = lirePropriete('ID_CONTENU_FICTIF');
  if (!idFictif) throw new Error('Lance d\'abord installerContenuFictif.');
  const id = QUESTION_D_ESSAI_DE_L_ECRITURE;
  const compte = COMPTE_D_ESSAI_DES_FAITS;
  const reelles = dependancesDesLignes('ID_CONTENU_FICTIF');
  const dependances = Object.assign({}, reelles, { exigerDroit: () => {} });
  const lireFait = () => lignesDuFait((nom) => lireOnglet(idFictif, nom), FAIT_D_ESSAI)[0];
  const origine = lireQuestionDe(idFictif, id);
  const faitDOrigine = lireFait();
  essaiExiger(origine !== null && faitDOrigine !== undefined, 'lignes d\'essai introuvables');
  const enTeteDuFait = lireEnTete(idFictif, FAIT_D_ESSAI.onglet);
  const avant = texteDeCellule(faitDOrigine.valeurs['Colonne A']);
  const apres = 'essai 316';

  const chronometrer = (etape, fn) => {
    const debut = Date.now();
    let code = 'réussie';
    let reponse = null;
    try {
      reponse = fn();
      if (reponse.dejaFait) code = 'déjà fait';
    } catch (erreur) {
      code = codeDeLErreur(erreur);
    }
    console.log(etape + ' : ' + code + ', ' + (Date.now() - debut) + ' ms');
    return { code, reponse };
  };
  const corriger = (etape, nombre) => chronometrer(etape, () => ecrirePlusieursLignes(compte, CANAL_DU_MODE_TEST,
    constructeurDeCorrectionDuFait(id, { couple: FAIT_D_ESSAI, avant, apres, nombre }), dependances));
  const valider = (etape, valeur) => chronometrer(etape, () => {
    const question = lireQuestionDe(idFictif, id).valeurs;
    const fait = lireFait().valeurs;
    const vu = { question: {}, faits: [{ reference: FAIT_D_ESSAI, colonnes: { 'Colonne A': valeur } }] };
    COLONNES_VUES_D_UNE_QUESTION.forEach((nom) => { vu.question[nom] = texteDeCellule(question[nom]); });
    ['Libellé', 'Source', 'Page'].forEach((nom) => { vu.faits[0].colonnes[nom] = texteDeCellule(fait[nom]); });
    return ecrirePlusieursLignes(compte, CANAL_DU_MODE_TEST, constructeurDeValidation(id, vu), dependances);
  });
  const internes = () => {
    const paquet = servirContenu({ paquet: 'internes', versionLocale: null }, compte, dependancesDesPaquets(CIBLE_PAQUETS_ESSAI)).paquet;
    const ids = essaiIds(paquet.questions);
    console.log('« internes » : ' + ids.join(', '));
    return ids.join(',');
  };
  const depart = 'Q-000001,Q-000004,Q-000009,Q-000010';

  try {
    const sansDroit = chronometrer('1', () => ecrirePlusieursLignes(compte, CANAL_DU_MODE_TEST,
      constructeurDeCorrectionDuFait(id, { couple: FAIT_D_ESSAI, avant, apres, nombre: 7 }), reelles));
    essaiExiger(sansDroit.code === 'droit_refuse', 'étape 1 : droit_refuse attendu');

    const explication = chronometrer('2', () => ecrireUneQuestion(compte, id, CANAL_DU_MODE_TEST,
      () => ({ ecriture: { 'Explication': 'Explication d\'essai' }, historique: [] }), dependances));
    essaiExiger(explication.code === 'réussie', 'étape 2 : écriture de l\'explication');
    essaiExiger(internes() === depart, 'étape 2 : paquet inattendu');

    essaiExiger(corriger('3.1', 6).code === 'questions_differentes', 'étape 3 : questions_differentes attendu');
    essaiExiger(corriger('3.2', 7).code === 'réussie', 'étape 3 : correction');
    essaiExiger(texteDeCellule(lireFait().valeurs['Champs validés']) === 'Libellé;Colonne B;Source;Page', 'étape 3 : Champs validés');
    essaiExiger(internes() === 'Q-000004', 'étape 3 : paquet inattendu');

    const version = lireVersionDe(idFictif);
    essaiExiger(corriger('4', 7).code === 'déjà fait' && lireVersionDe(idFictif) === version, 'étape 4 : le renvoi a écrit');

    essaiExiger(valider('5.1', avant).code === 'fait_modifie', 'étape 5 : fait_modifie attendu');
    essaiExiger(valider('5.2', apres).code === 'réussie', 'étape 5 : validation');
    essaiExiger(internes() === depart, 'étape 5 : paquet inattendu');

    essaiExiger(valider('6', apres).code === 'déjà fait', 'étape 6 : le renvoi a écrit');
  } finally {
    // Les lignes d'origine sont remises telles quelles, même après un échec.
    sousVerrou(() => {
      const question = lireQuestionDe(idFictif, id);
      ecrireLigneEntiere(idFictif, 'Questions', question.numero, origine.enTete.map((nom) => protegerTexte(texteDeCellule(origine.valeurs[nom]))));
      ecrireLigneEntiere(idFictif, FAIT_D_ESSAI.onglet, lireFait().numero, enTeteDuFait.map((nom) => protegerTexte(texteDeCellule(faitDOrigine.valeurs[nom]))));
      augmenterVersionDuContenu(idFictif, maintenant(), compte);
    });
    console.log('7 : lignes d\'origine remises');
  }
}
