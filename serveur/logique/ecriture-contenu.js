// Fonctions pures de l'écriture d'une question et déroulé sous verrou (lot-315.md § 6.3 et § 6.4). Ni service Google ni lecture de l'heure.

const EN_TETE_HISTORIQUE = ['Date', 'Auteur', 'Canal', 'Onglet', 'Ligne', 'Colonne', 'Avant', 'Après', 'Motif'];
const CANAUX_D_ECRITURE = ['admin', 'mode test', 'import'];
const CANAL_DU_MODE_TEST = 'mode test';
// STATUT_A_REVALIDER est réservé au lot 506.
const STATUT_A_VALIDER = 'À valider';
// Mêmes valeurs que LONGUEURS_DES_CHAMPS du téléphone (client/mode-test/outils/regles-outils.js) : si l'une change, l'autre suit.
const COLONNES_CORRIGEABLES = { 'Énoncé': 1000, 'Explication': 3000, 'Réponse propre': 1000, 'Leurres': 1000 };
const COLONNES_QUI_REVALIDENT = ['Réponse propre', 'Leurres'];
// Leur réponse propre est une liste ; ailleurs elle est prise en entier, point-virgule compris.
const MECANIQUES_A_REPONSE_EN_LISTE = ['qcm', 'tri'];
const MOTIFS_DE_L_HISTORIQUE = {
  correction: 'correction en jeu',
  revalidation: 'leurres ou réponse propre modifiés',
  archivage: 'archivage en jeu',
  retablissement: 'archivage annulé',
  correctionDeReponse: 'réponse corrigée en jeu',
  faitCorrige: 'fait corrigé',
  validation: 'validation en jeu',
};
const CHANGEMENTS_MAX = 4;

const aLeChamp = (objet, cle) => Object.prototype.hasOwnProperty.call(objet, cle);

function construireLigneDHistorique({ date, auteur, canal, onglet, ligne, colonne, avant, apres, motif }) {
  if (!CANAUX_D_ECRITURE.includes(canal)) throw creerErreur('erreur_interne');
  return [date, auteur, canal, onglet, ligne, colonne, avant, apres, motif].map((valeur) => String(valeur));
}

function nettoyerCorrection(colonne, texte) {
  const unifie = texte.replace(/\r\n?/g, '\n').trim();
  if (colonne === 'Leurres') return lireListe(unifie).join('; ');
  if (colonne === 'Explication') return unifie;
  return unifie.replace(/\s*\n\s*/g, ' ');
}

function lireDemandeDeCorrection(message) {
  const changements = message ? message.changements : null;
  if (!Array.isArray(changements) || changements.length === 0 || changements.length > CHANGEMENTS_MAX) throw creerErreur('message_invalide');
  const vues = new Set();
  return changements.map((changement) => {
    const { colonne, avant, apres } = changement || {};
    if (typeof colonne !== 'string' || !aLeChamp(COLONNES_CORRIGEABLES, colonne) || vues.has(colonne)) throw creerErreur('message_invalide');
    if (typeof avant !== 'string' || typeof apres !== 'string') throw creerErreur('message_invalide');
    vues.add(colonne);
    const propre = nettoyerCorrection(colonne, apres);
    if (propre.length > COLONNES_CORRIGEABLES[colonne]) throw creerErreur('message_invalide');
    return { colonne, avant, apres: propre };
  });
}

const texteCompare = (valeur) => texteDeCellule(valeur).replace(/\r\n?/g, '\n');

// Les deux listes se comparent élément par élément : d'autres espaces ne changent rien.
function memeContenu(colonne, actuel, voulu) {
  if (COLONNES_QUI_REVALIDENT.includes(colonne)) return JSON.stringify(lireListe(actuel)) === JSON.stringify(lireListe(voulu));
  return texteCompare(actuel) === texteCompare(voulu);
}

const lignePourHistorique = (valeurs, trace, colonne, avant, apres, motif) => construireLigneDHistorique({
  date: trace.date, auteur: trace.auteur, canal: trace.canal, onglet: 'Questions', ligne: texteDeCellule(valeurs['ID']), colonne, avant, apres, motif,
});

const RIEN_A_ECRIRE = () => ({ ecriture: null, historique: [] });

function controlerLesLeurres(valeurs, ecriture) {
  if (!COLONNES_QUI_REVALIDENT.some((colonne) => aLeChamp(ecriture, colonne))) return;
  const apres = (colonne) => (aLeChamp(ecriture, colonne) ? ecriture[colonne] : texteDeCellule(valeurs[colonne]));
  const reponse = texteDeCellule(apres('Réponse propre'));
  const enListe = MECANIQUES_A_REPONSE_EN_LISTE.includes(texteDeCellule(valeurs['Mécanique']));
  const bonnes = enListe ? [reponse, ...lireListe(reponse)] : [reponse];
  const leurres = lireListe(apres('Leurres'));
  if (leurres.some((leurre) => bonnes.includes(leurre))) throw creerErreur('leurre_egal_reponse');
  if (aLeChamp(ecriture, 'Leurres') && new Set(leurres).size !== leurres.length) throw creerErreur('leurre_en_double');
}

function planDeCorrection(valeurs, changements, trace) {
  if (estArchivee(valeurs)) throw creerErreur('question_archivee');
  const restants = changements.filter(({ colonne, apres }) => !memeContenu(colonne, valeurs[colonne], apres));
  if (restants.length === 0) return RIEN_A_ECRIRE();
  if (restants.some(({ colonne, avant }) => texteCompare(valeurs[colonne]) !== texteCompare(avant))) throw creerErreur('question_modifiee');
  restants.forEach(({ colonne, apres }) => {
    if (colonne === 'Réponse propre' && (lireListe(valeurs[colonne]).length === 0) !== (lireListe(apres).length === 0)) {
      throw creerErreur('reponse_propre_interdite');
    }
  });

  const ecriture = {};
  restants.forEach(({ colonne, apres }) => { ecriture[colonne] = apres; });
  controlerLesLeurres(valeurs, ecriture);
  const historique = restants.map(({ colonne, apres }) => lignePourHistorique(valeurs, trace, colonne, texteDeCellule(valeurs[colonne]), apres, MOTIFS_DE_L_HISTORIQUE.correction));
  if (estValidee(valeurs) && restants.some(({ colonne }) => COLONNES_QUI_REVALIDENT.includes(colonne))) {
    ecriture['Statut'] = STATUT_A_VALIDER;
    historique.push(lignePourHistorique(valeurs, trace, 'Statut', texteDeCellule(valeurs['Statut']), STATUT_A_VALIDER, MOTIFS_DE_L_HISTORIQUE.revalidation));
  }
  return { ecriture, historique };
}

function planDArchivage(valeurs, trace) {
  if (estArchivee(valeurs)) return RIEN_A_ECRIRE();
  return {
    ecriture: { 'Archivé le': trace.date },
    historique: [lignePourHistorique(valeurs, trace, 'Archivé le', '', trace.date, MOTIFS_DE_L_HISTORIQUE.archivage)],
  };
}

// On n'annule que son propre archivage.
function planDeRetablissement(valeurs, archiveLe, trace) {
  if (!estArchivee(valeurs)) return RIEN_A_ECRIRE();
  const actuel = texteDeCellule(valeurs['Archivé le']);
  if (actuel !== texteDeCellule(archiveLe)) throw creerErreur('question_modifiee');
  return {
    ecriture: { 'Archivé le': '' },
    historique: [lignePourHistorique(valeurs, trace, 'Archivé le', actuel, '', MOTIFS_DE_L_HISTORIQUE.retablissement)],
  };
}

function ligneEnTextes(enTete, valeurs) {
  const ligne = {};
  enTete.forEach((nom) => { if (nom !== '') poserProprieteDuPaquet(ligne, nom, texteDeCellule(valeurs[nom])); });
  return ligne;
}

// Ordre voulu : version, puis Historique, puis la ligne entière en une seule écriture. Coupé n'importe où, rien de dangereux.
function ecrireUneQuestion(idCompte, idQuestion, canal, construirePlan, dependances) {
  const d = dependances;
  d.exigerDroit(idCompte, 'contenu');
  return d.sousVerrou(() => {
    d.exigerDroit(idCompte, 'contenu');
    d.exigerEcritureDeContenuPermise();
    const lue = d.lireQuestion(idQuestion);
    if (lue === null) throw creerErreur('question_introuvable');
    const trace = { date: d.maintenant(), auteur: idCompte, canal };
    const plan = construirePlan(lue.valeurs, trace);
    if (plan.ecriture === null) {
      return { ok: true, dejaFait: true, versionContenu: d.lireVersion(), ligne: ligneEnTextes(lue.enTete, lue.valeurs) };
    }

    d.assurerOngletHistorique();
    const versionContenu = d.augmenterVersionDuContenu(trace.date, idCompte);
    d.ajouterAHistorique(plan.historique);
    const voulues = Object.assign({}, lue.valeurs, plan.ecriture, { 'Modifié le': trace.date, 'Modifié par': idCompte });
    const cellules = lue.enTete.map((nom) => {
      const valeur = voulues[nom];
      return protegerTexte(typeof valeur === 'string' ? valeur : texteDeCellule(valeur));
    });
    d.ecrireQuestion(lue.numero, cellules);
    d.forcerEcriture();

    const relue = d.lireQuestion(idQuestion);
    const differentes = lue.enTete.filter((nom) => relue === null || texteCompare(relue.valeurs[nom]) !== texteCompare(voulues[nom]));
    if (differentes.length > 0) {
      d.journaliserErreur('ecrireUneQuestion', new Error('relecture_differente ' + idQuestion + ' : ' + differentes.join(', ')));
      throw creerErreur('relecture_differente');
    }
    return { ok: true, dejaFait: false, versionContenu, ligne: ligneEnTextes(relue.enTete, relue.valeurs) };
  });
}

if (typeof module !== 'undefined') {
  module.exports = {
    EN_TETE_HISTORIQUE,
    CANAUX_D_ECRITURE,
    CANAL_DU_MODE_TEST,
    STATUT_A_VALIDER,
    COLONNES_CORRIGEABLES,
    COLONNES_QUI_REVALIDENT,
    MECANIQUES_A_REPONSE_EN_LISTE,
    MOTIFS_DE_L_HISTORIQUE,
    construireLigneDHistorique,
    lireDemandeDeCorrection,
    planDeCorrection,
    planDArchivage,
    planDeRetablissement,
    ecrireUneQuestion,
  };
}
