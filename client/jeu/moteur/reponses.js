// Réponse attendue d'une question et correction d'une réponse (lot-201.md § 6.4) ; jamais de repli sur la valeur brute d'un fait.

import { FORMES_PAR_MECANIQUE, LONGUEUR_MAX_REPONSE_DONNEE } from './constantes.js';
import { creerErreurDeJeu, lireChamps, lireListe, lireReferences, texte } from './lecture.js';

const aPropriete = (objet, cle) => Object.prototype.hasOwnProperty.call(objet, cle);

const ecartee = (motif) => ({ jouable: false, motif });

// Contrôle 7 : réponse du jeu pour un fait, par la table Onglet:Champ du niveau ; `null` accompagné du motif sinon.
function parCorrespondance(fait, ligne, reglagesDuNiveau) {
  if (!reglagesDuNiveau.lisible) return { motif: 'reglages_illisibles' };
  const valeur = texte(ligne[fait.champ]);
  if (valeur === '') return { motif: 'valeur_sans_correspondance' };
  const cle = `${fait.onglet}:${fait.champ}`;
  const correspondances = reglagesDuNiveau.correspondances;
  if (!aPropriete(correspondances, cle)) return { motif: 'valeur_sans_correspondance' };
  const table = correspondances[cle];
  if (!aPropriete(table, valeur)) return { motif: 'valeur_sans_correspondance' };
  return { reponse: table[valeur] };
}

export function preparerQuestion(question, reglagesDuNiveau, index) {
  const mecanique = texte(question['Mécanique']);
  if (!aPropriete(FORMES_PAR_MECANIQUE, mecanique)) return ecartee('mecanique_inconnue');
  const forme = FORMES_PAR_MECANIQUE[mecanique];

  const references = lireReferences(question.Fait);
  if (references === null) return ecartee('reference_illisible');
  const champs = lireChamps(question.Champ, references.length);
  if (champs === null) return ecartee('champ_illisible');

  const faits = [];
  const lignesDesFaits = [];
  for (let i = 0; i < references.length; i += 1) {
    const { onglet, identifiant } = references[i];
    const champ = champs[i];
    const lignes = index.faitsParCle.get(`${onglet}:${identifiant}`);
    if (!lignes || lignes.length === 0) return ecartee('fait_absent');
    if (lignes.length > 1) return ecartee('fait_en_double');
    if (!aPropriete(lignes[0], champ)) return ecartee('champ_absent');
    faits.push({ onglet, identifiant, champ });
    lignesDesFaits.push(lignes[0]);
  }

  let attendu;
  if (forme === 'unique') {
    const propre = texte(question['Réponse propre']);
    if (propre !== '') {
      attendu = [propre];
    } else if (faits.length > 1) {
      return ecartee('reponse_indeterminee');
    } else {
      const resultat = parCorrespondance(faits[0], lignesDesFaits[0], reglagesDuNiveau);
      if (resultat.motif) return ecartee(resultat.motif);
      attendu = [resultat.reponse];
    }
  } else if (forme === 'ensemble') {
    // Plusieurs bonnes réponses sans ordre, toutes dans `Réponse propre` ; jamais déduites des faits.
    const propres = lireListe(question['Réponse propre']);
    if (propres.length === 0) return ecartee('reponse_indeterminee');
    if (new Set(propres).size !== propres.length) return ecartee('reponse_propre_illisible');
    attendu = propres;
  } else {
    const propres = lireListe(question['Réponse propre']);
    if (propres.length === 0) {
      attendu = [];
      for (let i = 0; i < faits.length; i += 1) {
        const resultat = parCorrespondance(faits[i], lignesDesFaits[i], reglagesDuNiveau);
        if (resultat.motif) return ecartee(resultat.motif);
        attendu.push(resultat.reponse);
      }
    } else if (propres.length === faits.length) {
      attendu = propres;
    } else {
      return ecartee('reponse_propre_illisible');
    }
  }

  const leurres = lireListe(question.Leurres);
  if (leurres.some((leurre) => attendu.includes(leurre))) return ecartee('leurre_egal_reponse');

  return {
    jouable: true,
    question: { id: texte(question.ID), mecanique, forme, faits, attendu, leurres },
  };
}

const couper = (t) => t.slice(0, LONGUEUR_MAX_REPONSE_DONNEE);

export function corriger(questionPreparee, reponse) {
  if (questionPreparee.forme === 'multiple') {
    const nombre = questionPreparee.faits.length;
    if (!Array.isArray(reponse) || reponse.length !== nombre || reponse.some((element) => typeof element !== 'string')) {
      throw creerErreurDeJeu('reponse_mal_formee');
    }
    const donnees = reponse.map(texte);
    const detail = donnees.map((donnee, i) => donnee === questionPreparee.attendu[i]);
    return {
      resultat: detail.filter(Boolean).length / nombre,
      reponseDonnee: couper(JSON.stringify(donnees)),
      detail,
    };
  }
  if (questionPreparee.forme === 'ensemble') {
    // Tout ou rien : l'ensemble choisi doit être exactement l'ensemble attendu, quel que soit l'ordre.
    if (!Array.isArray(reponse) || reponse.length === 0 || reponse.some((element) => typeof element !== 'string')) {
      throw creerErreurDeJeu('reponse_mal_formee');
    }
    const donnees = [...new Set(reponse.map(texte))];
    const juste = donnees.length === questionPreparee.attendu.length && donnees.every((d) => questionPreparee.attendu.includes(d));
    return { resultat: juste ? 1 : 0, reponseDonnee: couper(JSON.stringify(donnees)), detail: [juste] };
  }
  if (typeof reponse !== 'string') throw creerErreurDeJeu('reponse_mal_formee');
  const donnee = texte(reponse);
  const juste = donnee === questionPreparee.attendu[0];
  return { resultat: juste ? 1 : 0, reponseDonnee: couper(donnee), detail: [juste] };
}
