// Correction d'un pré-test ou d'un post-test par le serveur (lot-313.md § 6.4).
// Copie de la règle du téléphone (client/jeu/moteur/reponses.js, lot 201) : si l'une change, l'autre suit (test 8).

const FORMES_DE_L_EVALUATION = { swipe: 'unique', qcu: 'unique', qcm: 'ensemble', tri: 'multiple' };
const LONGUEUR_MAX_REPONSE_DE_L_EVALUATION = 2000;

function estObjetDeLEvaluation(valeur) {
  return valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);
}

function cleDeTableDuTest(cle) {
  const position = cle.indexOf(':');
  if (position < 0) return texteDeCellule(cle);
  return texteDeCellule(cle.slice(0, position)) + ':' + texteDeCellule(cle.slice(position + 1));
}

// Tables « Onglet:Champ » des Réglages du niveau ; {} pour un texte vide, null si illisible.
function lireTablesDuTest(texteReglages) {
  const brut = texteDeCellule(texteReglages);
  if (brut === '') return {};
  let bloc;
  try {
    bloc = JSON.parse(brut);
  } catch (erreur) {
    return null;
  }
  if (!estObjetDeLEvaluation(bloc) || bloc.v !== 1) return null;
  const tables = {};
  if (!Object.prototype.hasOwnProperty.call(bloc, 'correspondances')) return tables;
  if (!estObjetDeLEvaluation(bloc.correspondances)) return null;
  for (const [cle, table] of Object.entries(bloc.correspondances)) {
    if (!estObjetDeLEvaluation(table)) return null;
    const lue = {};
    for (const [valeur, reponse] of Object.entries(table)) {
      if (typeof reponse !== 'string' || reponse.trim() === '') return null;
      poserProprieteDuPaquet(lue, texteDeCellule(valeur), texteDeCellule(reponse));
    }
    poserProprieteDuPaquet(tables, cleDeTableDuTest(cle), lue);
  }
  return tables;
}

function reponseParTableDuTest(fait, ligne, tables) {
  if (tables === null) return { motif: 'reglages_illisibles' };
  const valeur = texteDeCellule(ligne[fait.champ]);
  const cle = fait.onglet + ':' + fait.champ;
  const aPropriete = (objet, nom) => Object.prototype.hasOwnProperty.call(objet, nom);
  if (valeur === '' || !aPropriete(tables, cle) || !aPropriete(tables[cle], valeur)) return { motif: 'valeur_sans_correspondance' };
  return { reponse: tables[cle][valeur] };
}

// `faits` : la section `faits` du paquet « internes » (onglet → lignes). Mêmes motifs, dans le même ordre, que preparerQuestion.
function preparerQuestionDuTest(question, tables, faits) {
  const aPropriete = (objet, nom) => Object.prototype.hasOwnProperty.call(objet, nom);
  const ecartee = (motif) => ({ motif });
  const mecanique = texteDeCellule(question['Mécanique']);
  if (!aPropriete(FORMES_DE_L_EVALUATION, mecanique)) return ecartee('mecanique_inconnue');
  const forme = FORMES_DE_L_EVALUATION[mecanique];

  const references = lireReferences(question['Fait']);
  if (references === null) return ecartee('reference_illisible');
  const champs = lireChamps(question['Champ'], references.length);
  if (champs === null) return ecartee('champ_illisible');

  const cites = [];
  for (let i = 0; i < references.length; i++) {
    const { onglet, identifiant } = references[i];
    const champ = champs[i];
    const lignes = aPropriete(faits, onglet) ? faits[onglet].filter((l) => texteDeCellule(l['ID']) === identifiant) : [];
    if (lignes.length === 0) return ecartee('fait_absent');
    if (lignes.length > 1) return ecartee('fait_en_double');
    if (!aPropriete(lignes[0], champ)) return ecartee('champ_absent');
    cites.push({ fait: { onglet, champ }, ligne: lignes[0] });
  }

  const desTables = () => {
    const reponses = [];
    for (const { fait, ligne } of cites) {
      const resultat = reponseParTableDuTest(fait, ligne, tables);
      if (resultat.motif) return { motif: resultat.motif };
      reponses.push(resultat.reponse);
    }
    return { reponses };
  };

  let attendu;
  if (forme === 'unique') {
    const propre = texteDeCellule(question['Réponse propre']);
    if (propre !== '') attendu = [propre];
    else if (cites.length > 1) return ecartee('reponse_indeterminee');
    else {
      const lues = desTables();
      if (lues.motif) return ecartee(lues.motif);
      attendu = lues.reponses;
    }
  } else if (forme === 'ensemble') {
    const propres = lireListe(question['Réponse propre']);
    if (propres.length === 0) return ecartee('reponse_indeterminee');
    if (new Set(propres).size !== propres.length) return ecartee('reponse_propre_illisible');
    attendu = propres;
  } else {
    const propres = lireListe(question['Réponse propre']);
    if (propres.length === 0) {
      const lues = desTables();
      if (lues.motif) return ecartee(lues.motif);
      attendu = lues.reponses;
    } else if (propres.length === cites.length) attendu = propres;
    else return ecartee('reponse_propre_illisible');
  }

  if (lireListe(question['Leurres']).some((leurre) => attendu.includes(leurre))) return ecartee('leurre_egal_reponse');
  return { motif: null, forme, attendu };
}

// Rend null quand la réponse n'a pas la forme attendue.
function corrigerReponseDuTest(preparee, reponse) {
  const couper = (t) => t.slice(0, LONGUEUR_MAX_REPONSE_DE_L_EVALUATION);
  const textes = (liste) => Array.isArray(liste) && liste.every((e) => typeof e === 'string');
  const { forme, attendu } = preparee;
  if (forme === 'multiple') {
    if (!textes(reponse) || reponse.length !== attendu.length) return null;
    const donnees = reponse.map(texteDeCellule);
    const justes = donnees.filter((d, i) => d === attendu[i]).length;
    return { resultat: justes / attendu.length, reponseDonnee: couper(JSON.stringify(donnees)) };
  }
  if (forme === 'ensemble') {
    if (!textes(reponse) || reponse.length === 0) return null;
    const donnees = [...new Set(reponse.map(texteDeCellule))];
    const juste = donnees.length === attendu.length && donnees.every((d) => attendu.includes(d));
    return { resultat: juste ? 1 : 0, reponseDonnee: couper(JSON.stringify(donnees)) };
  }
  if (typeof reponse !== 'string') return null;
  const donnee = texteDeCellule(reponse);
  return { resultat: donnee === attendu[0] ? 1 : 0, reponseDonnee: couper(donnee) };
}

if (typeof module !== 'undefined') {
  module.exports = { FORMES_DE_L_EVALUATION, lireTablesDuTest, preparerQuestionDuTest, corrigerReponseDuTest };
}
