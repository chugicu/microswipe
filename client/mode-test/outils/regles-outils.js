// Textes, constantes et règles pures des outils de correction du mode test (lot-315.md § 6.8 et § 6.9).
// Ni page, ni adresse, ni stockage, ni heure, ni hasard : tout arrive par les paramètres.
import { formater, preparerNiveauPourLeJeu } from '../../jeu/ecran/regles-ecran.js';
import { FORMES_PAR_MECANIQUE, TYPES_JOUABLES } from '../../jeu/moteur/constantes.js';
import { lireListe, texte } from '../../jeu/moteur/lecture.js';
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
});

// Mêmes valeurs que COLONNES_CORRIGEABLES du serveur (serveur/logique/ecriture-contenu.js) : si l'une change, l'autre suit.
export const LONGUEURS_DES_CHAMPS = Object.freeze({ 'Énoncé': 1000, 'Explication': 3000, 'Réponse propre': 1000, 'Leurres': 1000 });
export const DELAI_DES_OUTILS_MS = 60000;

const STATUT_VALIDE = 'Validé';
const STATUT_A_VALIDER = 'À valider';
const MOTIF_NON_VALIDEE = 'question_non_validee';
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

function etatModifie(entree, ligne) {
  if (!entree) return entree;
  const autres = (entree.motifs ?? []).filter((motif) => motif !== MOTIF_NON_VALIDEE);
  const motifs = texte(ligne.Statut) === STATUT_VALIDE ? autres : [MOTIF_NON_VALIDEE, ...autres];
  return { servie: motifs.length === 0, motifs };
}

// L'index que donnerait le paquet reconstruit par le serveur ; `base` n'est jamais modifié.
export function indexModifie(base, modifications) {
  if (!base || !modifications || modifications.size === 0) return base;
  const questionsParId = new Map(base.questionsParId);
  const compositionParNiveau = new Map(base.compositionParNiveau);
  const etat = base.etatDesQuestions ? { ...base.etatDesQuestions } : base.etatDesQuestions;
  for (const [id, { ligne, archivee }] of modifications) {
    if (!questionsParId.has(id)) continue;
    if (archivee) {
      questionsParId.delete(id);
      if (etat) delete etat[id];
      for (const [niveau, lignes] of compositionParNiveau) {
        if (questionsDe(lignes).includes(id)) compositionParNiveau.set(niveau, lignes.filter((l) => texte(l.Question) !== id));
      }
    } else {
      questionsParId.set(id, ligne);
      if (etat && aLeChamp(etat, id)) etat[id] = etatModifie(etat[id], ligne);
    }
  }
  return { ...base, questionsParId, compositionParNiveau, etatDesQuestions: etat };
}

// Ce que les internes perdraient si la question sortait de leur jeu ; les mondes invisibles ne comptent pas.
export function effetSurLesInternes(index, id) {
  const servie = (q) => index.etatDesQuestions?.[q]?.servie === true;
  const effet = { servie: servie(id), niveauxVides: [], bossFermes: [] };
  if (!effet.servie) return effet;
  const mondes = new Map(index.mondes.filter((m) => texte(m.Visible) === 'oui').map((m) => [texte(m.ID), m]));
  for (const niveau of index.niveaux) {
    const monde = mondes.get(texte(niveau.Monde));
    if (!monde || !TYPES_JOUABLES.includes(texte(niveau.Type))) continue;
    const idNiveau = texte(niveau.ID);
    const servies = new Set(questionsDe(index.compositionParNiveau.get(idNiveau)).filter(servie));
    if (!servies.has(id)) continue;
    const reste = servies.size - 1;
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

const titreDuNiveau = (index, idNiveau) => texte(index.niveauxParId.get(idNiveau)?.Titre) || idNiveau;

// Le texte du dialogue, vide s'il n'y a rien à prévenir. `effet` est null quand la question ne sort pas du jeu.
export function phrasesDuDialogue({ action, effet, motifs = [], index }) {
  const T = TEXTES_DES_OUTILS;
  const phrases = [];
  const archivage = action === 'archiver';
  if (effet?.servie) {
    phrases.push(archivage ? T.sortieArchive : T.sortie);
    for (const niveau of effet.niveauxVides) phrases.push(formater(T.niveauVide, { titre: titreDuNiveau(index, niveau) }));
    for (const { niveau, reste, demandees } of effet.bossFermes) {
      const modele = reste === 0 ? T.bossFermeZero : reste === 1 ? T.bossFermeUn : T.bossFerme;
      phrases.push(formater(modele, { titre: titreDuNiveau(index, niveau), r: reste, n: demandees }));
    }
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
});

export function texteDeLErreur(codeOuRejet) {
  const code = typeof codeOuRejet === 'string' ? codeOuRejet : codeOuRejet?.code ?? 'erreur_interne';
  return aLeChamp(TEXTES_PAR_CODE, code) ? TEXTES_DES_OUTILS[TEXTES_PAR_CODE[code]] : formater(TEXTES_DES_OUTILS.erreurAutre, { code });
}
