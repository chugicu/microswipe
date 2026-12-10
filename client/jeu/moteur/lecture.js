// Lecture du paquet de contenu pour le moteur de niveaux (lot-201.md § 6.3) : fonctions pures, aucun nom d'onglet ni de colonne de faits.

import { CLES_SEUILS_ETOILES, POURCENT, SEPARATEUR_DE_LISTE } from './constantes.js';

const aPropriete = (objet, cle) => Object.prototype.hasOwnProperty.call(objet, cle);

const estObjetSimple = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);

// Une clé venue du contenu peut valoir « __proto__ » : elle est posée comme propriété propre, jamais comme prototype.
function poser(objet, cle, valeur) {
  Object.defineProperty(objet, cle, { value: valeur, enumerable: true, writable: true, configurable: true });
}

export function creerErreurDeJeu(code) {
  const erreur = new Error(code);
  erreur.code = code;
  return erreur;
}

export function texte(valeur) {
  if (valeur === null || valeur === undefined) return '';
  return String(valeur).trim();
}

export function lireListe(texteBrut) {
  return texte(texteBrut)
    .split(SEPARATEUR_DE_LISTE)
    .map((partie) => partie.trim())
    .filter((partie) => partie !== '');
}

export function lireReferences(texteFait) {
  const parties = lireListe(texteFait);
  if (parties.length === 0) return null;
  const references = [];
  for (const partie of parties) {
    const cotes = partie.split(':');
    if (cotes.length !== 2) return null;
    const onglet = cotes[0].trim();
    const identifiant = cotes[1].trim();
    if (onglet === '' || identifiant === '') return null;
    references.push({ onglet, identifiant });
  }
  return references;
}

export function lireChamps(texteChamp, nombreDeFaits) {
  const noms = lireListe(texteChamp);
  if (noms.length === 1) return Array.from({ length: nombreDeFaits }, () => noms[0]);
  if (noms.length > 0 && noms.length === nombreDeFaits) return noms;
  return null;
}

export function lireEntier(texteBrut) {
  const t = texte(texteBrut);
  return /^[0-9]+$/.test(t) ? Number(t) : null;
}

const ILLISIBLE = () => ({ lisible: false, correspondances: {} });

// Une clé de table sans « : » est gardée telle quelle (passée par texte) : la spec ne la déclare pas illisible,
// et elle ne peut correspondre à aucun couple Onglet:Champ.
function cleDeTable(cle) {
  const position = cle.indexOf(':');
  if (position < 0) return texte(cle);
  return `${texte(cle.slice(0, position))}:${texte(cle.slice(position + 1))}`;
}

export function lireReglagesDuNiveau(texteReglages) {
  const brut = texte(texteReglages);
  if (brut === '') return { lisible: true, correspondances: {} };
  let bloc;
  try {
    bloc = JSON.parse(brut);
  } catch {
    return ILLISIBLE();
  }
  if (!estObjetSimple(bloc) || bloc.v !== 1) return ILLISIBLE();
  const correspondances = {};
  if (aPropriete(bloc, 'correspondances')) {
    if (!estObjetSimple(bloc.correspondances)) return ILLISIBLE();
    for (const [cle, table] of Object.entries(bloc.correspondances)) {
      if (!estObjetSimple(table)) return ILLISIBLE();
      const lue = {};
      for (const [valeur, reponse] of Object.entries(table)) {
        if (typeof reponse !== 'string' || reponse.trim() === '') return ILLISIBLE();
        poser(lue, texte(valeur), texte(reponse));
      }
      poser(correspondances, cleDeTable(cle), lue);
    }
  }
  return { lisible: true, correspondances };
}

export function lireSeuilsEtoiles(reglages) {
  if (!estObjetSimple(reglages)) return null;
  const seuils = [];
  for (const cle of CLES_SEUILS_ETOILES) {
    if (!aPropriete(reglages, cle)) return null;
    const seuil = lireEntier(reglages[cle]);
    if (seuil === null || seuil < 1 || seuil > POURCENT) return null;
    if (seuils.length > 0 && seuil < seuils[seuils.length - 1]) return null;
    seuils.push(seuil);
  }
  return seuils;
}

const lignes = (section) => (Array.isArray(section) ? section : []);

export function indexerPaquet(paquet) {
  const niveauxParId = new Map();
  for (const ligne of lignes(paquet.niveaux)) {
    const id = texte(ligne.ID);
    if (!niveauxParId.has(id)) niveauxParId.set(id, ligne);
  }
  const questionsParId = new Map();
  for (const ligne of lignes(paquet.questions)) {
    const id = texte(ligne.ID);
    if (!questionsParId.has(id)) questionsParId.set(id, ligne);
  }
  // Lot 207 : les sources des faits (colonnes ID, Source, Version), pour montrer « Référentiel, p. N » sous une explication.
  const sourcesParId = new Map();
  for (const ligne of lignes(paquet.sources)) {
    const id = texte(ligne.ID);
    if (!sourcesParId.has(id)) sourcesParId.set(id, ligne);
  }
  // Lot 210 : les espèces du bestiaire (section `especes`), par identifiant, la première gardée.
  const especesParId = new Map();
  for (const ligne of lignes(paquet.especes)) {
    const id = texte(ligne.ID);
    if (!especesParId.has(id)) especesParId.set(id, ligne);
  }
  const compositionParNiveau = new Map();
  for (const ligne of lignes(paquet.composition)) {
    const niveau = texte(ligne.Niveau);
    if (!compositionParNiveau.has(niveau)) compositionParNiveau.set(niveau, []);
    compositionParNiveau.get(niveau).push(ligne);
  }
  const faitsParCle = new Map();
  const faits = estObjetSimple(paquet.faits) ? paquet.faits : {};
  for (const [onglet, lignesDeLOnglet] of Object.entries(faits)) {
    for (const ligne of lignes(lignesDeLOnglet)) {
      const cle = `${texte(onglet)}:${texte(ligne.ID)}`;
      if (!faitsParCle.has(cle)) faitsParCle.set(cle, []);
      faitsParCle.get(cle).push(ligne);
    }
  }
  return {
    type: paquet.type,
    versionContenu: paquet.versionContenu,
    reglages: estObjetSimple(paquet.reglages) ? paquet.reglages : {},
    mondes: lignes(paquet.mondes),
    niveaux: lignes(paquet.niveaux),
    niveauxParId,
    questionsParId,
    sourcesParId,
    especes: lignes(paquet.especes),
    especesParId,
    compositionParNiveau,
    faitsParCle,
    compositionPrevue: estObjetSimple(paquet.compositionPrevue) ? paquet.compositionPrevue : {},
    etatDesQuestions: paquet.etatDesQuestions ?? null,
  };
}
