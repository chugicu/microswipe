// Fonctions pures de la correction d'un fait et de la validation d'une question, et déroulé sous verrou (lot-316.md § 6.2 à § 6.4). Ni service Google ni lecture de l'heure.

const COLONNES_DE_TEXTE_PROPRE = ['Réponse propre', 'Leurres', 'Explication'];
const COLONNES_VUES_D_UNE_QUESTION = ['Énoncé', 'Réponse propre', 'Leurres', 'Explication', 'Mécanique', 'Fait', 'Champ'];
const COLONNES_EXIGEES_D_UN_FAIT = ['ID', 'Statut', 'Champs validés', 'Archivé le', 'Modifié le', 'Modifié par'];
// Ces cellules changent sans ligne d'Historique.
const COLONNES_SANS_HISTORIQUE = ['Modifié le', 'Modifié par', 'Validé par', 'Date de validation'];
const FAITS_VUS_MAX = 20;
const COLONNES_VUES_PAR_FAIT_MAX = 20;
const LONGUEUR_MAX_D_UNE_VALEUR = 1000;

// Comparaison de deux textes de cellule : retours à la ligne unifiés.
const texteDeValeur = (valeur) => texteDeCellule(valeur).replace(/\r\n?/g, '\n');

const estUnObjet = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);
const aLaColonne = (objet, cle) => Object.prototype.hasOwnProperty.call(objet, cle);
const cleDeReference = ({ onglet, identifiant }) => onglet + ':' + identifiant;

// `Onglet:ID` d'un seul fait, ou message_invalide.
function lireUneReference(texte) {
  const references = typeof texte === 'string' ? lireReferences(texte) : null;
  if (references === null || references.length !== 1) throw creerErreur('message_invalide');
  return references[0];
}

function lireDemandeDeCorrectionDuFait(message) {
  const { fait, champ, avant, apres, nombre } = message || {};
  const reference = lireUneReference(fait);
  if (typeof champ !== 'string' || champ === '' || typeof avant !== 'string' || typeof apres !== 'string') throw creerErreur('message_invalide');
  if (!Number.isInteger(nombre) || nombre < 0) throw creerErreur('message_invalide');
  return { couple: { onglet: reference.onglet, identifiant: reference.identifiant, champ }, avant, apres, nombre };
}

function lireVu(message) {
  const vu = message ? message.vu : null;
  if (!estUnObjet(vu) || !estUnObjet(vu.question) || !Array.isArray(vu.faits)) throw creerErreur('message_invalide');
  const noms = Object.keys(vu.question);
  if (noms.length !== COLONNES_VUES_D_UNE_QUESTION.length
    || !COLONNES_VUES_D_UNE_QUESTION.every((nom) => aLaColonne(vu.question, nom) && typeof vu.question[nom] === 'string')) {
    throw creerErreur('message_invalide');
  }
  if (vu.faits.length === 0 || vu.faits.length > FAITS_VUS_MAX) throw creerErreur('message_invalide');
  const faits = vu.faits.map((entree) => {
    if (!estUnObjet(entree) || !estUnObjet(entree.colonnes)) throw creerErreur('message_invalide');
    const colonnes = Object.keys(entree.colonnes);
    if (colonnes.length === 0 || colonnes.length > COLONNES_VUES_PAR_FAIT_MAX || colonnes.some((nom) => typeof entree.colonnes[nom] !== 'string')) {
      throw creerErreur('message_invalide');
    }
    return { reference: lireUneReference(entree.fait), colonnes: entree.colonnes };
  });
  return { question: vu.question, faits };
}

function couplesDeLaQuestion(valeurs) {
  const references = lireReferences(celluleDuFiltre(valeurs, 'Fait'));
  if (!references) return null;
  const champs = lireChamps(celluleDuFiltre(valeurs, 'Champ'), references.length);
  if (!champs) return null;
  return references.map(({ onglet, identifiant }, rang) => ({ onglet, identifiant, champ: champs[rang] }));
}

const memeCouple = (a, b) => a.onglet === b.onglet && a.identifiant === b.identifiant && a.champ === b.champ;

function questionsDuCouple(lignes, couple) {
  return lignesIdentifiees({ lignes }).filter((ligne) => !estArchivee(ligne.valeurs)
    && (couplesDeLaQuestion(ligne.valeurs) || []).some((c) => memeCouple(c, couple)));
}

function colonnesValidables(enTete) {
  return enTete.map((nom) => texteDeCellule(nom))
    .filter((nom) => nom !== '' && nom !== 'ID' && !COLONNES_RESERVEES.includes(nom) && !nom.includes(SEPARATEUR_DE_LISTE));
}

function verifierLigneDeFait(ligne) {
  if (!ligne) throw creerErreur('fait_introuvable');
  if (!COLONNES_EXIGEES_D_UN_FAIT.every((nom) => aLaColonne(ligne.valeurs, nom))) throw creerErreur('onglet_inattendu');
  if (estArchivee(ligne.valeurs)) throw creerErreur('fait_archive');
}

// La ligne unique d'un fait, parmi celles de même ID.
function ligneUniqueDuFait(lignes) {
  verifierLigneDeFait(lignes[0]);
  if (lignes.length > 1) throw creerErreur('fait_en_double');
  return lignes[0];
}

const historiqueDesCellules = (valeurs, trace, onglet, motif) => (cellules) => Object.keys(cellules)
  .filter((colonne) => !COLONNES_SANS_HISTORIQUE.includes(colonne))
  .map((colonne) => construireLigneDHistorique({
    date: trace.date,
    auteur: trace.auteur,
    canal: trace.canal,
    onglet,
    ligne: texteDeCellule(valeurs['ID']),
    colonne,
    avant: texteDeCellule(valeurs[colonne]),
    apres: cellules[colonne],
    motif,
  }));

function exigerQuestionModifiable(question) {
  if (!question) throw creerErreur('question_introuvable');
  if (estArchivee(question.valeurs)) throw creerErreur('question_archivee');
}

// `fait` : les lignes de l'onglet qui portent l'ID du couple ; `questions` : toutes les lignes de Questions.
// Les questions d'abord, le fait ensuite : coupé entre les deux, rien de non relu n'est servi.
function planDeCorrectionDuFait({ question, couple, avant, apres, nombre, fait, questions, trace }) {
  exigerQuestionModifiable(question);
  if (!(couplesDeLaQuestion(question.valeurs) || []).some((c) => memeCouple(c, couple))) throw creerErreur('question_modifiee');
  const ligne = ligneUniqueDuFait(fait);
  const validables = colonnesValidables(Object.keys(ligne.valeurs));
  const champ = couple.champ;
  if (!validables.includes(champ)) throw creerErreur('champ_introuvable');
  const valeur = apres.replace(/\r\n?/g, '\n').trim().replace(/\s*\n\s*/g, ' ');
  if (valeur === '' || valeur.length > LONGUEUR_MAX_D_UNE_VALEUR) throw creerErreur('valeur_invalide');
  const actuelle = texteDeValeur(ligne.valeurs[champ]);
  if (actuelle === valeur) return null;
  if (actuelle !== texteDeValeur(avant)) throw creerErreur('fait_modifie');
  const touchees = questionsDuCouple(questions, couple);
  if (touchees.length !== nombre) throw creerErreur('questions_differentes');

  const historique = [];
  const etapes = [];
  const ecritures = [];
  for (const touchee of touchees) {
    if (!estValidee(touchee.valeurs) || !COLONNES_DE_TEXTE_PROPRE.some((colonne) => celluleDuFiltre(touchee.valeurs, colonne) !== '')) continue;
    const cellules = { 'Statut': STATUT_A_VALIDER };
    ecritures.push({ numero: touchee.numero, cellules });
    historique.push(...historiqueDesCellules(touchee.valeurs, trace, 'Questions', MOTIFS_DE_L_HISTORIQUE.faitCorrige)(cellules));
  }
  if (ecritures.length > 0) etapes.push({ onglet: 'Questions', ecritures });

  const cellules = { [champ]: valeur };
  const listeActuelle = lireListe(celluleDuFiltre(ligne.valeurs, 'Champs validés'));
  // Une ligne « Validé » garde ses autres colonnes validées (décision 4).
  const liste = (estValidee(ligne.valeurs) ? validables : listeActuelle).filter((nom) => nom !== champ);
  if (estValidee(ligne.valeurs)) cellules['Statut'] = STATUT_A_VALIDER;
  if (estValidee(ligne.valeurs) || liste.length !== listeActuelle.length) cellules['Champs validés'] = liste.join(SEPARATEUR_DE_LISTE);
  etapes.push({ onglet: couple.onglet, ecritures: [{ numero: ligne.numero, cellules }] });
  historique.push(...historiqueDesCellules(ligne.valeurs, trace, couple.onglet, MOTIFS_DE_L_HISTORIQUE.correctionDeReponse)(cellules));
  return { etapes, historique };
}

// `faits` : « Onglet:ID » → les lignes de l'onglet qui portent cet ID. Les faits d'abord, la question ensuite.
// Seule fonction du serveur qui écrit « Validé ».
function planDeValidation({ question, vu, faits, trace }) {
  exigerQuestionModifiable(question);
  if (COLONNES_VUES_D_UNE_QUESTION.some((colonne) => texteDeValeur(question.valeurs[colonne]) !== texteDeValeur(vu.question[colonne]))) {
    throw creerErreur('question_modifiee');
  }
  const couples = couplesDeLaQuestion(question.valeurs);
  const vus = vu.faits.map((entree) => cleDeReference(entree.reference));
  const cites = new Set((couples || []).map(cleDeReference));
  if (!couples || new Set(vus).size !== vus.length || vus.length !== cites.size || !vus.every((cle) => cites.has(cle))) {
    throw creerErreur('message_invalide');
  }
  if (!couples.every((couple) => vu.faits.some((entree) => cleDeReference(entree.reference) === cleDeReference(couple) && aLaColonne(entree.colonnes, couple.champ)))) {
    throw creerErreur('message_invalide');
  }

  const parOnglet = new Map();
  const historique = [];
  for (const { reference, colonnes } of vu.faits) {
    const ligne = ligneUniqueDuFait(faits[cleDeReference(reference)] || []);
    const validables = colonnesValidables(Object.keys(ligne.valeurs));
    for (const colonne of Object.keys(colonnes)) {
      if (!validables.includes(colonne)) throw creerErreur('champ_introuvable');
      if (texteDeValeur(ligne.valeurs[colonne]) !== texteDeValeur(colonnes[colonne])) throw creerErreur('fait_modifie');
    }
    if (estValidee(ligne.valeurs)) continue;
    const liste = lireListe(celluleDuFiltre(ligne.valeurs, 'Champs validés'));
    const ajoutees = Object.keys(colonnes).filter((colonne) => !liste.includes(colonne));
    if (ajoutees.length === 0) continue;
    const cellules = { 'Champs validés': [...liste, ...ajoutees].join(SEPARATEUR_DE_LISTE) };
    if (!parOnglet.has(reference.onglet)) parOnglet.set(reference.onglet, []);
    parOnglet.get(reference.onglet).push({ numero: ligne.numero, cellules });
    historique.push(...historiqueDesCellules(ligne.valeurs, trace, reference.onglet, MOTIFS_DE_L_HISTORIQUE.validation)(cellules));
  }

  const etapes = [...parOnglet].map(([onglet, ecritures]) => ({ onglet, ecritures }));
  if (!estValidee(question.valeurs)) {
    const cellules = { 'Statut': STATUT_VALIDE, 'Validé par': trace.auteur, 'Date de validation': trace.date };
    etapes.push({ onglet: 'Questions', ecritures: [{ numero: question.numero, cellules }] });
    historique.push(...historiqueDesCellules(question.valeurs, trace, 'Questions', MOTIFS_DE_L_HISTORIQUE.validation)(cellules));
  }
  return etapes.length === 0 ? null : { etapes, historique };
}

function ligneRelue(enTete, valeurs) {
  const ligne = {};
  enTete.forEach((nom) => { if (nom !== '') poserProprieteDuPaquet(ligne, nom, texteDeCellule(valeurs[nom])); });
  return ligne;
}

// `construirePlan({ lireOnglet, trace })` → { plan, demandes: { question, faits: [{ onglet, identifiant }] } }.
// Déroulé du lot 315 (§ 6.4), pour plusieurs lignes de plusieurs onglets.
function ecrirePlusieursLignes(idCompte, canal, construirePlan, dependances) {
  const d = dependances;
  d.exigerDroit(idCompte, 'contenu');
  return d.sousVerrou(() => {
    d.exigerDroit(idCompte, 'contenu');
    d.exigerEcritureDeContenuPermise();
    const lus = new Map();
    const lireOnglet = (nom) => {
      if (!lus.has(nom)) lus.set(nom, d.lireOnglet(nom));
      return lus.get(nom);
    };
    const trace = { date: d.maintenant(), auteur: idCompte, canal };
    const { plan, demandes } = construirePlan({ lireOnglet, trace });
    const lignesDe = (onglet, identifiant) => lignesIdentifiees(lireOnglet(onglet)).filter((l) => celluleDuFiltre(l.valeurs, 'ID') === identifiant);

    if (plan === null) {
      const question = lignesDe('Questions', demandes.question)[0];
      return {
        ok: true,
        dejaFait: true,
        versionContenu: d.lireVersion(),
        questions: [ligneRelue(lireOnglet('Questions').enTete, question.valeurs)],
        faits: demandes.faits.map(({ onglet, identifiant }) => ({ onglet, ligne: ligneRelue(lireOnglet(onglet).enTete, lignesDe(onglet, identifiant)[0].valeurs) })),
      };
    }

    d.assurerOngletHistorique();
    const versionContenu = d.augmenterVersionDuContenu(trace.date, idCompte);
    d.ajouterAHistorique(plan.historique);
    const attendues = [];
    for (const { onglet, ecritures } of plan.etapes) {
      const { enTete, lignes } = lireOnglet(onglet);
      const aEcrire = ecritures.map(({ numero, cellules }) => {
        const actuelle = lignes.find((l) => l.numero === numero).valeurs;
        const voulues = Object.assign({}, actuelle, cellules, { 'Modifié le': trace.date, 'Modifié par': idCompte });
        attendues.push({ onglet, numero, voulues });
        return {
          numero,
          valeurs: enTete.map((nom) => {
            const valeur = voulues[nom];
            return protegerTexte(typeof valeur === 'string' ? valeur : texteDeCellule(valeur));
          }),
        };
      });
      d.ecrireLignes(onglet, aEcrire);
      // Chaque étape est posée avant la suivante : l'ordre du plan est celui de la feuille.
      d.forcerEcriture();
    }

    const questions = [];
    const faits = [];
    const relus = new Map();
    for (const { onglet, numero, voulues } of attendues) {
      if (!relus.has(onglet)) relus.set(onglet, d.lireOnglet(onglet));
      const { enTete, lignes } = relus.get(onglet);
      const relue = lignes.find((l) => l.numero === numero);
      const differentes = enTete.filter((nom) => !relue || texteDeValeur(relue.valeurs[nom]) !== texteDeValeur(voulues[nom]));
      if (differentes.length > 0) {
        d.journaliserErreur('ecrirePlusieursLignes', new Error('relecture_differente ' + onglet + ' ' + texteDeCellule(voulues['ID']) + ' : ' + differentes.join(', ')));
        throw creerErreur('relecture_differente');
      }
      if (onglet === 'Questions') questions.push(ligneRelue(enTete, relue.valeurs));
      else faits.push({ onglet, ligne: ligneRelue(enTete, relue.valeurs) });
    }
    return { ok: true, dejaFait: false, versionContenu, questions, faits };
  });
}

if (typeof module !== 'undefined') {
  module.exports = {
    COLONNES_DE_TEXTE_PROPRE,
    COLONNES_VUES_D_UNE_QUESTION,
    lireDemandeDeCorrectionDuFait,
    lireVu,
    couplesDeLaQuestion,
    questionsDuCouple,
    colonnesValidables,
    verifierLigneDeFait,
    planDeCorrectionDuFait,
    planDeValidation,
    ecrirePlusieursLignes,
  };
}
