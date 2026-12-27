// Textes, constantes et règles pures des outils de correction du mode test (lot-315.md § 6.8 et § 6.9).
// Ni page, ni adresse, ni stockage, ni heure, ni hasard : tout arrive par les paramètres.
import { formater, preparerNiveauPourLeJeu } from '../../jeu/ecran/regles-ecran.js';
import { FORMES_PAR_MECANIQUE, TYPES_JOUABLES } from '../../jeu/moteur/constantes.js';
import { lireChamps, lireListe, lireReferences, texte } from '../../jeu/moteur/lecture.js';
import { lireReglesDuBoss } from '../../progression/regles-du-boss.js';

// Les textes marqués d'une coche au § 6.8 sont confirmés ; les autres sont à confirmer par l'auteur.
export const TEXTES_DES_OUTILS = Object.freeze({
  bouton: 'Outils',
  titre: 'Outils',
  choixQuestion: 'Question',
  archivee: '{id} · archivée',
  corriger: 'Corriger la rédaction',
  suggerer: 'Suggérer une correction',
  archiver: 'Archiver la question',
  retablir: 'Rétablir la question',
  champEnonce: 'Énoncé',
  champExplication: 'Explication',
  champReponse: 'Bonne réponse',
  champReponses: 'Bonnes réponses, une par ligne',
  champReponsesOrdre: 'Bonnes réponses, une par ligne, dans l\'ordre des faits',
  champLeurres: 'Leurres, un par ligne',
  noteReponse: 'La réponse de cette question est lue dans le tableur : elle ne se corrige pas ici. En cas de doute, suggère une correction.',
  champDoute: 'Ce qui te fait douter',
  champPropose: 'Ce que tu crois juste (facultatif)',
  enregistrer: 'Enregistrer',
  envoyer: 'Envoyer',
  retour: 'Retour',
  enCours: 'Enregistrement…',
  enregistre: 'Enregistré',
  questionArchivee: 'Question archivée',
  questionRetablie: 'Question rétablie',
  suggestionEnvoyee: 'Suggestion envoyée',
  erreurPointVirgule: 'Pas de point-virgule dans une réponse ou un leurre.',
  erreurDouble: 'Deux lignes sont identiques.',
  erreurEgale: 'Un leurre est identique à une bonne réponse.',
  erreurVide: 'La réponse ne peut pas être vide.',
  titreSortie: 'Enregistrer ?',
  titreArchiver: 'Archiver la question ?',
  sortie: 'Elle sort du jeu des internes jusqu\'à validation.',
  sortieArchive: 'Elle sort du jeu des internes.',
  niveauVide: 'Le niveau « {titre} » n\'aura plus aucune question.',
  bossFerme: 'Le boss « {titre} » fermera : il lui restera {r} questions sur les {n} demandées.',
  bossFermeUn: 'Le boss « {titre} » fermera : il lui restera 1 question sur les {n} demandées.',
  bossFermeZero: 'Le boss « {titre} » fermera : il ne lui restera aucune question.',
  plusPosee: 'Elle ne sera plus posée dans « {titre} » ({motif}).',
  retablirPossible: 'Tu peux la rétablir tant que tu restes en mode test.',
  boutonArchiver: 'Archiver',
  annuler: 'Annuler',
  erreurReseau: 'Le serveur n\'a pas répondu. Ta saisie est gardée : réessaie.',
  erreurOccupe: 'Le serveur est occupé. Réessaie dans un instant.',
  erreurImport: 'Un import est en cours. Réessaie quand il sera fini.',
  erreurModifiee: 'Cette question a changé entre-temps. Quitte le mode test et rouvre-le pour voir la nouvelle version.',
  erreurDroit: 'Ce compte n\'a pas le droit de contenu.',
  erreurRelecture: 'L\'enregistrement est à vérifier : la question relue n\'est pas celle que tu as écrite.',
  erreurAutre: 'L\'enregistrement a échoué ({code}).',
  // Lot 316 (§ 6.6). Les clés finies par « Une » sont le singulier.
  corrigerReponse: 'Corriger la réponse',
  valider: 'Valider',
  choixFait: 'Fait à corriger',
  valeurActuelle: 'Valeur actuelle',
  nouvelleValeur: 'Nouvelle valeur',
  autreValeur: 'Autre valeur…',
  champAutreValeur: 'Autre valeur',
  groupeLues: 'Valeurs lues par les niveaux',
  groupeAutres: 'Autres valeurs du tableur',
  noteReponsePropre: 'La réponse de cette question est écrite à part : corriger ce fait ne la change pas. Elle se corrige dans « Corriger la rédaction ».',
  noteValeurInconnue: 'Aucun niveau ne sait lire cette valeur.',
  touche: 'Cette correction touche {n} questions. Elles sortent du jeu des internes jusqu\'à validation.',
  toucheUne: 'Cette correction touche 1 question. Elle sort du jeu des internes jusqu\'à validation.',
  montreesAussi: '{n} autres questions montrent cette valeur : elles sortent aussi.',
  montreesAussiUne: '1 autre question montre cette valeur : elle sort aussi.',
  aRelire: '{n} questions sont à relire une par une : elles ont une réponse, des leurres ou une explication à elles.',
  aRelireUne: '1 question est à relire : elle a une réponse, des leurres ou une explication à elle.',
  plusPoseesNullePart: 'Avec cette valeur, {n} questions ne seront plus posées, même validées.',
  plusPoseesNullePartUne: 'Avec cette valeur, 1 question ne sera plus posée, même validée.',
  boutonValiderSource: 'Valider · {source}',
  resteAValider: '{id} · encore {n} à valider',
  reponseDansLeJeu: 'Réponse dans le jeu',
  reponseDansLeNiveau: 'Réponse dans « {titre} »',
  champSource: 'Source',
  sansSource: 'Aucune source notée',
  vide: '(vide)',
  voirLaLigne: 'Voir toute la ligne',
  noteACorriger: 'Noté « À corriger » dans le tableur. {commentaire}',
  reviennentAussi: '{n} autres questions déjà validées reviennent avec elle.',
  reviennentAussiUne: '1 autre question déjà validée revient avec elle.',
  resteHorsJeu: 'Une fois validée, elle restera hors du jeu des internes : {motifs}.',
  nullePart: 'Aucun niveau ne pose cette question : il n\'y a rien à valider. {motifs}',
  passer: 'Passer',
  validee: '{id} validée',
  validationEchouee: '{id} n\'est pas validée. {erreur}',
  toutValide: 'Plus rien à valider',
  erreurFaitModifie: 'Une valeur a changé entre-temps. Quitte le mode test et rouvre-le pour voir la nouvelle version.',
  erreurFaitIllisible: 'Ce fait ne peut pas être modifié ici ({code}).',
});

// Mêmes valeurs que COLONNES_CORRIGEABLES du serveur (serveur/logique/ecriture-contenu.js) : si l'une change, l'autre suit.
export const LONGUEURS_DES_CHAMPS = Object.freeze({ 'Énoncé': 1000, 'Explication': 3000, 'Réponse propre': 1000, 'Leurres': 1000 });
export const DELAI_DES_OUTILS_MS = 60000;

const STATUT_VALIDE = 'Validé';
const STATUT_A_VALIDER = 'À valider';
const MOTIF_NON_VALIDEE = 'question_non_validee';
const MOTIF_FAIT_NON_VALIDE = 'fait_non_valide';
const COLONNES_QUI_REVALIDENT = ['Réponse propre', 'Leurres'];

const aLeChamp = (objet, cle) => Object.prototype.hasOwnProperty.call(objet, cle);
const questionsDe = (lignes) => (lignes ?? []).map((l) => texte(l.Question));

export const estEnListe = (ligne) => (FORMES_PAR_MECANIQUE[texte(ligne?.['Mécanique'])] ?? 'unique') !== 'unique';

export const perdSaValidation = (ligne, changements) => texte(ligne?.Statut) === STATUT_VALIDE
  && changements.some(({ colonne }) => COLONNES_QUI_REVALIDENT.includes(colonne));

export function ligneApresCorrection(ligne, changements) {
  const apres = { ...ligne };
  for (const changement of changements) apres[changement.colonne] = changement.apres;
  if (perdSaValidation(ligne, changements)) apres.Statut = STATUT_A_VALIDER;
  return apres;
}

// Les colonnes que le serveur ne sert jamais (COLONNES_RESERVEES de serveur/logique/paquets-filtre.js).
export const COLONNES_RESERVEES = Object.freeze(['Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur', 'Champs validés', 'Archivé le', 'Modifié le', 'Modifié par']);

export function couplesDe(ligne) {
  const references = lireReferences(ligne?.Fait);
  if (references === null) return [];
  const champs = lireChamps(ligne.Champ, references.length);
  if (champs === null) return [];
  return references.map(({ onglet, identifiant }, rang) => ({ onglet, identifiant, champ: champs[rang] }));
}

export const champValide = (fait, champ) => texte(fait.Statut) === STATUT_VALIDE || lireListe(fait['Champs validés']).includes(champ);

// Comme le filtre du serveur : `fait_non_valide` à la fin ; un fait absent du paquet (archivé) laisse le motif tel qu'il était.
function motifsDesFaits(index, ligne, avait) {
  let inconnu = false;
  for (const { onglet, identifiant, champ } of couplesDe(ligne)) {
    const lignes = index.faitsParCle.get(`${onglet}:${identifiant}`);
    if (!lignes || lignes.length !== 1) {
      inconnu = true;
      continue;
    }
    if (!aLeChamp(lignes[0], champ) || COLONNES_RESERVEES.includes(champ)) continue;
    if (!champValide(lignes[0], champ)) return true;
  }
  return inconnu && avait;
}

function etatModifie(index, entree, ligne) {
  if (!entree) return entree;
  const avant = entree.motifs ?? [];
  const motifs = avant.filter((motif) => motif !== MOTIF_NON_VALIDEE && motif !== MOTIF_FAIT_NON_VALIDE);
  if (texte(ligne.Statut) !== STATUT_VALIDE) motifs.unshift(MOTIF_NON_VALIDEE);
  if (motifsDesFaits(index, ligne, avant.includes(MOTIF_FAIT_NON_VALIDE))) motifs.push(MOTIF_FAIT_NON_VALIDE);
  return { servie: motifs.length === 0, motifs };
}

// Les lignes de faits remplacées, dans les faits du paquet et dans les espèces du bestiaire.
function faitsModifies(base, faits) {
  const faitsParCle = new Map(base.faitsParCle);
  const especesParId = new Map(base.especesParId);
  let especes = base.especes;
  const ongletDesEspeces = texte(base.reglages?.['bestiaire.onglet']);
  for (const [cle, ligne] of faits) {
    if (faitsParCle.has(cle)) faitsParCle.set(cle, [ligne]);
    const coupure = cle.indexOf(':');
    if (cle.slice(0, coupure) !== ongletDesEspeces) continue;
    const id = cle.slice(coupure + 1);
    if (!especesParId.has(id)) continue;
    especesParId.set(id, ligne);
    especes = especes.map((espece) => (texte(espece.ID) === id ? ligne : espece));
  }
  return { faitsParCle, especesParId, especes };
}

// L'index que donnerait le paquet reconstruit par le serveur ; `base` n'est jamais modifié.
// `modifications` : Map question → { ligne, archivee }, ou { questions, faits } avec `faits` : Map « Onglet:ID » → ligne (lot 316).
export function indexModifie(base, modifications) {
  const parties = modifications instanceof Map ? { questions: modifications } : modifications ?? {};
  const questions = parties.questions ?? new Map();
  const faits = parties.faits ?? new Map();
  if (!base || (questions.size === 0 && faits.size === 0)) return base;
  const questionsParId = new Map(base.questionsParId);
  const compositionParNiveau = new Map(base.compositionParNiveau);
  const etat = base.etatDesQuestions ? { ...base.etatDesQuestions } : base.etatDesQuestions;
  const index = { ...base, ...faitsModifies(base, faits), questionsParId, compositionParNiveau, etatDesQuestions: etat };
  const aRecalculer = new Set();
  for (const [id, { ligne, archivee }] of questions) {
    if (!questionsParId.has(id)) continue;
    if (archivee) {
      questionsParId.delete(id);
      if (etat) delete etat[id];
      for (const [niveau, lignes] of compositionParNiveau) {
        if (questionsDe(lignes).includes(id)) compositionParNiveau.set(niveau, lignes.filter((l) => texte(l.Question) !== id));
      }
    } else {
      questionsParId.set(id, ligne);
      aRecalculer.add(id);
    }
  }
  if (faits.size > 0) {
    for (const [id, ligne] of questionsParId) {
      if (couplesDe(ligne).some((c) => faits.has(`${c.onglet}:${c.identifiant}`))) aRecalculer.add(id);
    }
  }
  for (const id of aRecalculer) {
    if (etat && aLeChamp(etat, id)) etat[id] = etatModifie(index, etat[id], questionsParId.get(id));
  }
  return index;
}

// Ce que les internes perdraient si la ou les questions sortaient de leur jeu ; les mondes invisibles ne comptent pas.
export function effetSurLesInternes(index, ids) {
  const sortantes = new Set(Array.isArray(ids) ? ids : [ids]);
  const servie = (q) => index.etatDesQuestions?.[q]?.servie === true;
  const effet = { servie: [...sortantes].some(servie), niveauxVides: [], bossFermes: [] };
  if (!effet.servie) return effet;
  const mondes = new Map(index.mondes.filter((m) => texte(m.Visible) === 'oui').map((m) => [texte(m.ID), m]));
  for (const niveau of index.niveaux) {
    const monde = mondes.get(texte(niveau.Monde));
    if (!monde || !TYPES_JOUABLES.includes(texte(niveau.Type))) continue;
    const idNiveau = texte(niveau.ID);
    const servies = new Set(questionsDe(index.compositionParNiveau.get(idNiveau)).filter(servie));
    const reste = [...servies].filter((q) => !sortantes.has(q)).length;
    if (reste === servies.size) continue;
    const regles = texte(niveau.Type) === 'boss' ? lireReglesDuBoss(monde) : null;
    if (regles && servies.size >= regles.questions && reste < regles.questions) {
      effet.bossFermes.push({ niveau: idNiveau, reste, demandees: regles.questions });
    } else if (reste === 0) {
      effet.niveauxVides.push(idNiveau);
    }
  }
  return effet;
}

// Map niveau → motif d'écart de la question, ou null si elle y est posée.
export function motifsParNiveau(index, id, registre) {
  const motifs = new Map();
  for (const niveau of index.niveaux) {
    const idNiveau = texte(niveau.ID);
    if (!TYPES_JOUABLES.includes(texte(niveau.Type)) || !questionsDe(index.compositionParNiveau.get(idNiveau)).includes(id)) continue;
    const { niveauPrepare, ecarteesParLeJeu } = preparerNiveauPourLeJeu(index, idNiveau, registre);
    const ecart = [...niveauPrepare.ecartees, ...ecarteesParLeJeu].find((e) => e.question === id);
    motifs.set(idNiveau, ecart ? ecart.motif : null);
  }
  return motifs;
}

export function nouveauxMotifs(avant, apres) {
  const nouveaux = [];
  for (const [niveau, motif] of apres) {
    if (motif !== null && avant.has(niveau) && avant.get(niveau) === null) nouveaux.push({ niveau, motif });
  }
  return nouveaux;
}

export function champsDeLaQuestion(ligne) {
  const liste = estEnListe(ligne);
  const parLigne = (colonne) => lireListe(ligne[colonne]).join('\n');
  const champs = [
    { colonne: 'Énoncé', cle: 'champEnonce', texte: texte(ligne['Énoncé']), taille: 'moyenne' },
    { colonne: 'Explication', cle: 'champExplication', texte: texte(ligne.Explication), taille: 'message' },
  ];
  const noteReponse = texte(ligne['Réponse propre']) === '';
  if (!noteReponse) {
    let cle = 'champReponse';
    if (liste) cle = FORMES_PAR_MECANIQUE[texte(ligne['Mécanique'])] === 'multiple' ? 'champReponsesOrdre' : 'champReponses';
    champs.push({
      colonne: 'Réponse propre', cle, texte: liste ? parLigne('Réponse propre') : texte(ligne['Réponse propre']), taille: 'reponse',
    });
  }
  if (texte(ligne['Mécanique']) !== 'swipe' || lireListe(ligne.Leurres).length > 0) {
    champs.push({ colonne: 'Leurres', cle: 'champLeurres', texte: parLigne('Leurres'), taille: 'moyenne' });
  }
  return { champs, noteReponse };
}

const unifier = (brut) => String(brut ?? '').replace(/\r\n?/g, '\n').trim();

// Même nettoyage que le serveur pour les champs pris en entier.
const nettoyerTexte = (colonne, brut) => (colonne === 'Explication' ? unifier(brut) : unifier(brut).replace(/\s*\n\s*/g, ' '));

const lignesSaisies = (brut) => unifier(brut).split('\n').map((l) => l.trim()).filter((l) => l !== '');

// `saisie` : colonne → texte du champ. `erreurs` : colonne → clé de TEXTES_DES_OUTILS.
export function changementsDepuis(ligne, saisie) {
  const changements = [];
  const erreurs = {};
  const enListe = estEnListe(ligne);
  const listes = {};
  for (const [colonne, brut] of Object.entries(saisie)) {
    const avant = String(ligne[colonne] ?? '');
    const estListe = colonne === 'Leurres' || (colonne === 'Réponse propre' && enListe);
    if (estListe) {
      const lignes = lignesSaisies(brut);
      listes[colonne] = lignes;
      if (JSON.stringify(lignes) === JSON.stringify(lireListe(avant))) continue;
      if (lignes.some((l) => l.includes(';'))) erreurs[colonne] = 'erreurPointVirgule';
      else if (new Set(lignes).size !== lignes.length) erreurs[colonne] = 'erreurDouble';
      else if (colonne === 'Réponse propre' && lignes.length === 0) erreurs[colonne] = 'erreurVide';
      changements.push({ colonne, avant, apres: lignes.join('; ') });
    } else {
      const apres = nettoyerTexte(colonne, brut);
      if (apres === nettoyerTexte(colonne, avant)) continue;
      if (colonne === 'Réponse propre' && apres === '') erreurs[colonne] = 'erreurVide';
      changements.push({ colonne, avant, apres });
    }
  }
  const change = (colonne) => changements.find((c) => c.colonne === colonne);
  if (COLONNES_QUI_REVALIDENT.some(change)) {
    const reponse = texte(change('Réponse propre')?.apres ?? ligne['Réponse propre']);
    const bonnes = enListe ? [reponse, ...(listes['Réponse propre'] ?? lireListe(reponse))] : [reponse];
    const leurres = listes.Leurres ?? lireListe(ligne.Leurres);
    if (leurres.some((leurre) => bonnes.includes(leurre))) {
      const fautif = change('Leurres') ? 'Leurres' : 'Réponse propre';
      erreurs[fautif] ??= 'erreurEgale';
    }
  }
  return { changements, erreurs };
}

export const titreDuNiveau = (index, idNiveau) => texte(index.niveauxParId.get(idNiveau)?.Titre) || idNiveau;

// Niveaux vidés et boss fermés.
export function phrasesDesNiveaux(effet, index) {
  const T = TEXTES_DES_OUTILS;
  const phrases = effet.niveauxVides.map((niveau) => formater(T.niveauVide, { titre: titreDuNiveau(index, niveau) }));
  for (const { niveau, reste, demandees } of effet.bossFermes) {
    const modele = reste === 0 ? T.bossFermeZero : reste === 1 ? T.bossFermeUn : T.bossFerme;
    phrases.push(formater(modele, { titre: titreDuNiveau(index, niveau), r: reste, n: demandees }));
  }
  return phrases;
}

// Le texte du dialogue, vide s'il n'y a rien à prévenir. `effet` est null quand la question ne sort pas du jeu.
export function phrasesDuDialogue({ action, effet, motifs = [], index }) {
  const T = TEXTES_DES_OUTILS;
  const phrases = [];
  const archivage = action === 'archiver';
  if (effet?.servie) {
    phrases.push(archivage ? T.sortieArchive : T.sortie);
    phrases.push(...phrasesDesNiveaux(effet, index));
  }
  for (const { niveau, motif } of motifs) phrases.push(formater(T.plusPosee, { titre: titreDuNiveau(index, niveau), motif }));
  if (archivage) phrases.push(T.retablirPossible);
  return phrases.join(' ');
}

const TEXTES_PAR_CODE = Object.freeze({
  reseau: 'erreurReseau',
  delai: 'erreurReseau',
  reponse_illisible: 'erreurReseau',
  adresse_absente: 'erreurReseau',
  occupe: 'erreurOccupe',
  import_en_cours: 'erreurImport',
  question_modifiee: 'erreurModifiee',
  droit_refuse: 'erreurDroit',
  relecture_differente: 'erreurRelecture',
  leurre_egal_reponse: 'erreurEgale',
  leurre_en_double: 'erreurDouble',
  reponse_propre_interdite: 'erreurVide',
  fait_modifie: 'erreurFaitModifie',
  questions_differentes: 'erreurFaitModifie',
  fait_introuvable: 'erreurFaitIllisible',
  fait_en_double: 'erreurFaitIllisible',
  fait_archive: 'erreurFaitIllisible',
  onglet_inattendu: 'erreurFaitIllisible',
  champ_introuvable: 'erreurFaitIllisible',
});

export function texteDeLErreur(codeOuRejet) {
  const code = typeof codeOuRejet === 'string' ? codeOuRejet : codeOuRejet?.code ?? 'erreur_interne';
  return aLeChamp(TEXTES_PAR_CODE, code) ? formater(TEXTES_DES_OUTILS[TEXTES_PAR_CODE[code]], { code }) : formater(TEXTES_DES_OUTILS.erreurAutre, { code });
}
