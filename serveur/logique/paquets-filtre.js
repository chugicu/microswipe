// Filtre des paquets de contenu « internes » et « admin » (lot-306.md § 6.3 à § 6.5), écrit en avance par le lot 214 : fonctions pures, aucun service Google.
// Aucun nom d'onglet ni de colonne de faits n'est écrit ici : ils viennent des colonnes Fait, Champ, Champs validés et de la clé bestiaire.onglet.
// Dans le doute, exclu : ce que le filtre ne sait pas lire n'est pas servi aux internes.

const STATUT_VALIDE = 'Validé';
const VISIBLE_OUI = 'oui';
const SEPARATEUR_DE_LISTE = ';';
const COLONNES_RESERVEES = [
  'Statut',
  'Validé par',
  'Date de validation',
  'Commentaire du validateur',
  'Champs validés',
  'Archivé le',
  'Modifié le',
  'Modifié par',
];
const ONGLETS_DE_STRUCTURE = ['Mondes', 'Niveaux', 'Composition', 'Questions', 'Signalements', 'Historique', 'Reglages'];
const TYPES_DE_NIVEAU_NON_OUVERTS = ['test'];
const COLONNES_OBLIGATOIRES = {
  Mondes: ['ID', 'Visible', 'Archivé le'],
  Niveaux: ['ID', 'Monde', 'Type', 'Archivé le'],
  Composition: ['ID', 'Niveau', 'Question', 'Archivé le'],
  Questions: ['ID', 'Monde', 'Fait', 'Champ', 'Statut', 'Archivé le'],
  Reglages: ['Clé', 'Valeur'],
};
const CLES_SEUILS_ETOILES = ['etoiles.seuil_1', 'etoiles.seuil_2', 'etoiles.seuil_3'];
const MOTIFS = [
  'question_non_validee',
  'monde_introuvable',
  'monde_archive',
  'monde_invisible',
  'reference_illisible',
  'champ_illisible',
  'fait_introuvable',
  'fait_en_double',
  'fait_archive',
  'champ_introuvable',
  'fait_non_valide',
];

// Clé du contenu brut pour chaque onglet de structure lu par le filtre.
const CLES_DU_CONTENU_BRUT = {
  Mondes: 'mondes',
  Niveaux: 'niveaux',
  Composition: 'composition',
  Questions: 'questions',
  Reglages: 'reglages',
};
// Lot 210 (§ 6.11) : clé de Reglages qui nomme l'onglet des espèces ; seul nom de clé du bestiaire lu ici.
const CLE_ONGLET_DES_ESPECES = 'bestiaire.onglet';

// Une clé venue du contenu peut valoir « __proto__ » : elle est posée comme propriété propre, jamais comme prototype.
function poserProprieteDuPaquet(objet, cle, valeur) {
  Object.defineProperty(objet, cle, { value: valeur, enumerable: true, writable: true, configurable: true });
}

function celluleDuFiltre(valeurs, colonne) {
  if (!valeurs || !Object.prototype.hasOwnProperty.call(valeurs, colonne)) return '';
  return texteDeCellule(valeurs[colonne]);
}

function enTeteDuFiltre(onglet) {
  if (!onglet || !Array.isArray(onglet.enTete)) return [];
  return onglet.enTete.map((nom) => texteDeCellule(nom));
}

// Lignes dont l'ID n'est pas vide, dans l'ordre de la feuille : une ligne sans ID est ignorée partout.
function lignesIdentifiees(onglet) {
  if (!onglet || !Array.isArray(onglet.lignes)) return [];
  return onglet.lignes.filter((ligne) => ligne && celluleDuFiltre(ligne.valeurs, 'ID') !== '');
}

function estArchivee(valeurs) {
  return celluleDuFiltre(valeurs, 'Archivé le') !== '';
}

function estValidee(valeurs) {
  return celluleDuFiltre(valeurs, 'Statut') === STATUT_VALIDE;
}

function lireListe(texte) {
  return texteDeCellule(texte)
    .split(SEPARATEUR_DE_LISTE)
    .map((partie) => partie.trim())
    .filter((partie) => partie !== '');
}

function lireReferences(texteFait) {
  const parties = lireListe(texteFait);
  if (parties.length === 0) return null;
  const references = [];
  for (const partie of parties) {
    const morceaux = partie.split(':');
    if (morceaux.length !== 2) return null;
    const onglet = morceaux[0].trim();
    const identifiant = morceaux[1].trim();
    if (onglet === '' || identifiant === '') return null;
    if (ONGLETS_DE_STRUCTURE.includes(onglet)) return null;
    references.push({ onglet, identifiant });
  }
  return references;
}

function lireChamps(texteChamp, nombreDeFaits) {
  const noms = lireListe(texteChamp);
  if (noms.length === 0) return null;
  if (noms.length === 1) return Array.from({ length: nombreDeFaits }, () => noms[0]);
  if (noms.length === nombreDeFaits) return noms;
  return null;
}

function ongletsDeFaitsCites(questions) {
  const noms = new Set();
  for (const ligne of lignesIdentifiees(questions)) {
    if (estArchivee(ligne.valeurs)) continue;
    const references = lireReferences(celluleDuFiltre(ligne.valeurs, 'Fait'));
    if (!references) continue;
    for (const reference of references) noms.add(reference.onglet);
  }
  return [...noms].sort();
}

function verifierStructure(contenu) {
  for (const nomOnglet of Object.keys(COLONNES_OBLIGATOIRES)) {
    const onglet = contenu ? contenu[CLES_DU_CONTENU_BRUT[nomOnglet]] : undefined;
    if (!onglet || !Array.isArray(onglet.enTete) || !Array.isArray(onglet.lignes)) throw creerErreur('contenu_incomplet');
    const enTete = enTeteDuFiltre(onglet);
    for (const colonne of COLONNES_OBLIGATOIRES[nomOnglet]) {
      if (!enTete.includes(colonne)) throw creerErreur('contenu_incomplet');
    }
  }
  for (const nomOnglet of ['Mondes', 'Niveaux', 'Composition']) {
    if (enTeteDuFiltre(contenu[CLES_DU_CONTENU_BRUT[nomOnglet]]).includes('Statut')) throw creerErreur('structure_inattendue');
  }
  for (const nomOnglet of ['Mondes', 'Niveaux', 'Composition', 'Questions']) {
    const vus = new Set();
    for (const ligne of lignesIdentifiees(contenu[CLES_DU_CONTENU_BRUT[nomOnglet]])) {
      const id = celluleDuFiltre(ligne.valeurs, 'ID');
      if (vus.has(id)) throw creerErreur('contenu_incoherent');
      vus.add(id);
    }
  }
}

function champValide(ligneFait, champ) {
  if (estValidee(ligneFait.valeurs)) return true;
  return lireListe(celluleDuFiltre(ligneFait.valeurs, 'Champs validés')).includes(champ);
}

function evaluerQuestion(question, contenu) {
  const trouves = new Set();
  const valeurs = question.valeurs;

  if (!estValidee(valeurs)) trouves.add('question_non_validee');

  const idMonde = celluleDuFiltre(valeurs, 'Monde');
  const monde = idMonde === ''
    ? undefined
    : lignesIdentifiees(contenu.mondes).find((ligne) => celluleDuFiltre(ligne.valeurs, 'ID') === idMonde);
  if (!monde) {
    trouves.add('monde_introuvable');
  } else {
    if (estArchivee(monde.valeurs)) trouves.add('monde_archive');
    if (celluleDuFiltre(monde.valeurs, 'Visible') !== VISIBLE_OUI) trouves.add('monde_invisible');
  }

  const references = lireReferences(celluleDuFiltre(valeurs, 'Fait'));
  if (!references) {
    trouves.add('reference_illisible');
  } else {
    const champs = lireChamps(celluleDuFiltre(valeurs, 'Champ'), references.length);
    if (!champs) {
      trouves.add('champ_illisible');
    } else {
      references.forEach((reference, position) => {
        const champ = champs[position];
        const faits = contenu.faits || {};
        const onglet = Object.prototype.hasOwnProperty.call(faits, reference.onglet) ? faits[reference.onglet] : undefined;
        const enTete = enTeteDuFiltre(onglet);
        if (!onglet || !enTete.includes('ID')) {
          trouves.add('fait_introuvable');
          return;
        }
        const lignes = lignesIdentifiees(onglet).filter((ligne) => celluleDuFiltre(ligne.valeurs, 'ID') === reference.identifiant);
        if (lignes.length === 0) {
          trouves.add('fait_introuvable');
          return;
        }
        if (lignes.length > 1) {
          trouves.add('fait_en_double');
          return;
        }
        const ligneFait = lignes[0];
        if (estArchivee(ligneFait.valeurs)) trouves.add('fait_archive');
        if (!enTete.includes(champ) || COLONNES_RESERVEES.includes(champ)) {
          trouves.add('champ_introuvable');
        } else if (!champValide(ligneFait, champ)) {
          trouves.add('fait_non_valide');
        }
      });
    }
  }

  const motifs = MOTIFS.filter((motif) => trouves.has(motif));
  return { servie: motifs.length === 0, motifs };
}

function evaluerQuestions(contenu) {
  const etat = {};
  for (const ligne of lignesIdentifiees(contenu.questions)) {
    if (estArchivee(ligne.valeurs)) continue;
    poserProprieteDuPaquet(etat, celluleDuFiltre(ligne.valeurs, 'ID'), evaluerQuestion(ligne, contenu));
  }
  return etat;
}

function colonnesServies(onglet, ligneFait) {
  const enTete = enTeteDuFiltre(onglet).filter((nom) => nom !== '' && nom !== 'ID' && !COLONNES_RESERVEES.includes(nom));
  if (estValidee(ligneFait.valeurs)) return ['ID', ...enTete];
  const citees = lireListe(celluleDuFiltre(ligneFait.valeurs, 'Champs validés'));
  return ['ID', ...enTete.filter((nom) => citees.includes(nom))];
}

function construireReglages(contenu) {
  const reglages = {};
  const onglet = contenu ? contenu.reglages : undefined;
  const lignes = onglet && Array.isArray(onglet.lignes) ? onglet.lignes : [];
  for (const ligne of lignes) {
    if (!ligne) continue;
    const cle = celluleDuFiltre(ligne.valeurs, 'Clé');
    if (cle === '') continue;
    if (Object.prototype.hasOwnProperty.call(reglages, cle)) throw creerErreur('reglage_en_double');
    poserProprieteDuPaquet(reglages, cle, celluleDuFiltre(ligne.valeurs, 'Valeur'));
  }
  return reglages;
}

// Même règle que lireSeuilsEtoiles du téléphone (lot-201.md § 6.3) : si l'une change, l'autre suit.
function verifierSeuilsEtoiles(reglages) {
  const seuils = CLES_SEUILS_ETOILES.map((cle) => {
    if (!reglages || !Object.prototype.hasOwnProperty.call(reglages, cle)) throw creerErreur('reglage_invalide');
    const valeur = reglages[cle];
    if (typeof valeur !== 'string' || !/^[0-9]+$/.test(valeur)) throw creerErreur('reglage_invalide');
    const entier = Number(valeur);
    if (entier < 1 || entier > 100) throw creerErreur('reglage_invalide');
    return entier;
  });
  if (!(seuils[0] <= seuils[1] && seuils[1] <= seuils[2])) throw creerErreur('reglage_invalide');
  return seuils;
}

// Lot 214 (lot-207.md § 6.10) : lignes non archivées de Sources, réduites à ID, Source, Version ; aucun filtre de validation.
function construireSources(contenu) {
  if (!contenu || !contenu.sources) return [];
  return lignesIdentifiees(contenu.sources)
    .filter((ligne) => !estArchivee(ligne.valeurs))
    .map((ligne) => ({
      ID: celluleDuFiltre(ligne.valeurs, 'ID'),
      Source: celluleDuFiltre(ligne.valeurs, 'Source'),
      Version: celluleDuFiltre(ligne.valeurs, 'Version'),
    }));
}

function ligneDuPaquet(ligne, colonnes) {
  const objet = {};
  for (const colonne of colonnes) poserProprieteDuPaquet(objet, colonne, celluleDuFiltre(ligne.valeurs, colonne));
  return objet;
}

function toutesLesColonnes(onglet) {
  return enTeteDuFiltre(onglet).filter((nom) => nom !== '');
}

function colonnesDeStructure(onglet, estInternes) {
  const colonnes = toutesLesColonnes(onglet);
  return estInternes ? colonnes.filter((nom) => !COLONNES_RESERVEES.includes(nom)) : colonnes;
}

// Lot 214, contrat du lot 210 (§ 6.11) : lignes non archivées de l'onglet nommé par bestiaire.onglet ; colonnes servies aux internes, toutes à l'admin.
function construireEspeces(contenu, type) {
  const nom = celluleDuFiltre(construireReglages(contenu), CLE_ONGLET_DES_ESPECES);
  const faits = contenu.faits || {};
  if (nom === '' || ONGLETS_DE_STRUCTURE.includes(nom) || !Object.prototype.hasOwnProperty.call(faits, nom)) return [];
  const onglet = faits[nom];
  const estInternes = type !== 'admin';
  return lignesIdentifiees(onglet)
    .filter((ligne) => !estArchivee(ligne.valeurs))
    .map((ligne) => ligneDuPaquet(ligne, estInternes ? colonnesServies(onglet, ligne) : toutesLesColonnes(onglet)));
}

function construirePaquet(contenu, type, versionContenu, genereLe) {
  verifierStructure(contenu);
  const reglages = construireReglages(contenu);
  verifierSeuilsEtoiles(reglages);

  // Tout type autre que « admin » reçoit le filtre des internes.
  const estInternes = type !== 'admin';
  const etat = evaluerQuestions(contenu);
  const id = (ligne) => celluleDuFiltre(ligne.valeurs, 'ID');
  const nonArchivees = (onglet) => lignesIdentifiees(onglet).filter((ligne) => !estArchivee(ligne.valeurs));

  const mondes = nonArchivees(contenu.mondes)
    .filter((ligne) => !estInternes || celluleDuFiltre(ligne.valeurs, 'Visible') === VISIBLE_OUI);
  const idsMondes = new Set(mondes.map(id));

  const niveaux = nonArchivees(contenu.niveaux).filter((ligne) =>
    idsMondes.has(celluleDuFiltre(ligne.valeurs, 'Monde'))
    && !TYPES_DE_NIVEAU_NON_OUVERTS.includes(celluleDuFiltre(ligne.valeurs, 'Type')));
  const idsNiveaux = new Set(niveaux.map(id));

  const questions = nonArchivees(contenu.questions).filter((ligne) => !estInternes || etat[id(ligne)].servie);
  const idsQuestions = new Set(questions.map(id));

  const compositionNonArchivee = nonArchivees(contenu.composition);
  const composition = compositionNonArchivee.filter((ligne) =>
    idsNiveaux.has(celluleDuFiltre(ligne.valeurs, 'Niveau'))
    && idsQuestions.has(celluleDuFiltre(ligne.valeurs, 'Question')));

  const compositionPrevue = {};
  for (const niveau of niveaux) {
    const nombre = compositionNonArchivee.filter((ligne) => celluleDuFiltre(ligne.valeurs, 'Niveau') === id(niveau)).length;
    poserProprieteDuPaquet(compositionPrevue, id(niveau), nombre);
  }

  // Lignes de faits visées par au moins une question retenue, gardées par onglet dans l'ordre de la feuille.
  const faitsBruts = contenu.faits || {};
  const retenues = new Map();
  for (const question of questions) {
    const references = lireReferences(celluleDuFiltre(question.valeurs, 'Fait'));
    if (!references) continue;
    for (const reference of references) {
      if (!Object.prototype.hasOwnProperty.call(faitsBruts, reference.onglet)) continue;
      const onglet = faitsBruts[reference.onglet];
      if (!enTeteDuFiltre(onglet).includes('ID')) continue;
      if (!retenues.has(reference.onglet)) retenues.set(reference.onglet, new Set());
      for (const ligne of nonArchivees(onglet)) {
        if (id(ligne) === reference.identifiant) retenues.get(reference.onglet).add(ligne);
      }
    }
  }
  const faits = {};
  for (const nomOnglet of [...retenues.keys()].sort()) {
    const onglet = faitsBruts[nomOnglet];
    const lignes = nonArchivees(onglet)
      .filter((ligne) => retenues.get(nomOnglet).has(ligne))
      .map((ligne) => ligneDuPaquet(ligne, estInternes ? colonnesServies(onglet, ligne) : toutesLesColonnes(onglet)));
    if (lignes.length > 0) poserProprieteDuPaquet(faits, nomOnglet, lignes);
  }

  const paquet = {
    type,
    versionContenu,
    genereLe,
    mondes: mondes.map((ligne) => ligneDuPaquet(ligne, colonnesDeStructure(contenu.mondes, estInternes))),
    niveaux: niveaux.map((ligne) => ligneDuPaquet(ligne, colonnesDeStructure(contenu.niveaux, estInternes))),
    composition: composition.map((ligne) => ligneDuPaquet(ligne, colonnesDeStructure(contenu.composition, estInternes))),
    questions: questions.map((ligne) => ligneDuPaquet(ligne, colonnesDeStructure(contenu.questions, estInternes))),
    faits,
    compositionPrevue,
    reglages,
    sources: construireSources(contenu),
    especes: construireEspeces(contenu, type),
  };
  if (!estInternes) {
    const etatDesQuestions = {};
    for (const question of questions) poserProprieteDuPaquet(etatDesQuestions, id(question), etat[id(question)]);
    paquet.etatDesQuestions = etatDesQuestions;
  }
  return paquet;
}

function resumerPaquet(paquet) {
  const longueur = (section) => (Array.isArray(section) ? section.length : 0);
  const faits = paquet.faits || {};
  return {
    mondes: longueur(paquet.mondes),
    niveaux: longueur(paquet.niveaux),
    composition: longueur(paquet.composition),
    questions: longueur(paquet.questions),
    faits: Object.keys(faits).reduce((total, onglet) => total + longueur(faits[onglet]), 0),
    reglages: Object.keys(paquet.reglages || {}).length,
    sources: longueur(paquet.sources),
    especes: longueur(paquet.especes),
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    STATUT_VALIDE,
    VISIBLE_OUI,
    SEPARATEUR_DE_LISTE,
    COLONNES_RESERVEES,
    ONGLETS_DE_STRUCTURE,
    TYPES_DE_NIVEAU_NON_OUVERTS,
    COLONNES_OBLIGATOIRES,
    CLES_SEUILS_ETOILES,
    MOTIFS,
    CLES_DU_CONTENU_BRUT,
    CLE_ONGLET_DES_ESPECES,
    poserProprieteDuPaquet,
    celluleDuFiltre,
    enTeteDuFiltre,
    lignesIdentifiees,
    estArchivee,
    estValidee,
    lireListe,
    lireReferences,
    lireChamps,
    ongletsDeFaitsCites,
    verifierStructure,
    champValide,
    evaluerQuestion,
    evaluerQuestions,
    colonnesServies,
    construireReglages,
    verifierSeuilsEtoiles,
    construireSources,
    ligneDuPaquet,
    toutesLesColonnes,
    colonnesDeStructure,
    construireEspeces,
    construirePaquet,
    resumerPaquet,
  };
}
