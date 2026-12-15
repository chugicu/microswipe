// Fonctions pures de la conversion du tableur : lecture, identifiants, rapprochements, conversion d'un onglet et préparation complète (lot-305.md § 6.4 à § 6.7).
// Aucun nom d'onglet ni de colonne de faits ici : tout vient de conversion-plan.js.

const GRAVITE_DES_SIGNALEMENTS = {
  onglet_manquant: 'bloquant',
  colonne_manquante: 'bloquant',
  en_tete_en_double: 'bloquant',
  identifiant_en_double: 'bloquant',
  identifiant_absent: 'ecart',
  ligne_ecartee_par_le_plan: 'ecart',
  identifiant_inattendu: 'anomalie',
  cle_en_double: 'anomalie',
  id_espece_vide: 'anomalie',
  id_espece_inconnu: 'anomalie',
  source_absente: 'anomalie',
  source_ecartee_citee: 'anomalie',
  statut_inconnu: 'anomalie',
  date_convertie: 'anomalie',
  nombre_en_notation_scientifique: 'anomalie',
};

function aLaPropriete(objet, nom) {
  return Object.prototype.hasOwnProperty.call(objet, nom);
}

function signalement(type, onglet, ligne, id, colonne, detail) {
  return {
    gravite: GRAVITE_DES_SIGNALEMENTS[type],
    onglet,
    ligne,
    id: id || '',
    type,
    colonne: colonne || '',
    detail: detail || '',
  };
}

// En-tête de l'onglet cible : les colonnes du plan, `Champs validés` si l'onglet porte la validation, puis les trois colonnes ajoutées.
function enTeteCibleDe(entree) {
  const enTete = entree.colonnes.slice();
  if (entree.validation) enTete.push(COLONNE_DES_CHAMPS_VALIDES);
  return enTete.concat(COLONNES_COMMUNES_AJOUTEES);
}

// ---- Lecture du tableur (§ 6.4) ----

function classerLesOnglets(noms) {
  const propres = noms.map((nom) => String(nom).trim());
  const dansLePlan = (nom) => PLAN_DE_CONVERSION.some((entree) => entree.onglet === nom);
  return {
    repris: propres.filter((nom) => dansLePlan(nom)),
    nonRepris: propres.filter((nom) => ONGLETS_NON_REPRIS.includes(nom)),
    inconnus: propres.filter((nom) => !dansLePlan(nom) && !ONGLETS_NON_REPRIS.includes(nom)),
    manquants: PLAN_DE_CONVERSION.map((entree) => entree.onglet).filter((nom) => !propres.includes(nom)),
  };
}

function estUneDate(valeur) {
  return Object.prototype.toString.call(valeur) === '[object Date]';
}

function lireOngletDuTableur(matrice) {
  const rangEnTete = LIGNE_D_EN_TETE_DU_TABLEUR - 1;
  if (!Array.isArray(matrice) || matrice.length <= rangEnTete) return { enTete: [], enDouble: [], lignes: [] };
  const enTete = matrice[rangEnTete].map((cellule) => texteDeCellule(cellule));
  const vus = [];
  const enDouble = [];
  enTete.forEach((nom) => {
    if (nom === '') return;
    if (vus.includes(nom)) {
      if (!enDouble.includes(nom)) enDouble.push(nom);
    } else {
      vus.push(nom);
    }
  });
  const lignes = [];
  for (let rang = rangEnTete + 1; rang < matrice.length; rang++) {
    const brute = matrice[rang];
    const cellules = {};
    enTete.forEach((nom, position) => {
      if (nom !== '') cellules[nom] = brute[position];
    });
    const vide = brute.every((cellule) => texteDeCellule(cellule) === '');
    lignes.push({ numero: rang + 1, vide, cellules });
  }
  return { enTete, enDouble, lignes };
}

// ---- Identifiants et rapprochements (§ 6.5) ----

function formaterIdentifiant(prefixe, chiffres, numero) {
  if (!Number.isInteger(numero) || numero < 1) throw creerErreur('erreur_interne');
  return prefixe + String(numero).padStart(chiffres, '0');
}

// Fournie pour les lots 505 et 506 ; ce lot ne l'appelle que dans ses tests.
function prochainNumero(identifiants, prefixe) {
  let plusGrand = 0;
  identifiants.forEach((texte) => {
    if (typeof texte !== 'string' || !texte.startsWith(prefixe)) return;
    const suite = texte.slice(prefixe.length);
    if (!/^[0-9]+$/.test(suite)) return;
    plusGrand = Math.max(plusGrand, parseInt(suite, 10));
  });
  return plusGrand + 1;
}

function aLaFormeDUnIdentifiant(texte) {
  return new RegExp(FORME_D_IDENTIFIANT).test(texte);
}

function motsDUneCellule(texte) {
  return String(texte).split(new RegExp('[^A-Za-z0-9]+')).filter((mot) => mot !== '');
}

function indexerLesEspeces(lignesConverties) {
  const parLibelle = {};
  const identifiants = [];
  lignesConverties.forEach((ligne) => {
    const id = ligne[REFERENCE_DES_ESPECES.identifiant];
    const libelle = ligne[REFERENCE_DES_ESPECES.libelle];
    identifiants.push(id);
    if (!aLaPropriete(parLibelle, libelle)) parLibelle[libelle] = [];
    parLibelle[libelle].push(id);
  });
  return { parLibelle, identifiants };
}

function lireLesIdEspece(texte) {
  return String(texte).split(SEPARATEUR_DES_ID_ESPECE).map((partie) => partie.trim()).filter((partie) => partie !== '');
}

function chercherIdEspece(libelle, indexDesEspeces) {
  const { parLibelle } = indexDesEspeces;
  if (!aLaPropriete(parLibelle, libelle)) return null;
  return parLibelle[libelle].length === 1 ? parLibelle[libelle][0] : null;
}

// ---- Conversion d'un onglet (§ 6.6) ----

function convertirUnOnglet(entree, ongletLu, contexte) {
  const onglet = entree.onglet;
  const enTete = enTeteCibleDe(entree);
  const colonneDeLId = entree.identifiant.colonne;
  const idCree = typeof entree.identifiant.prefixe === 'string';
  const signalements = [];
  const colonnesIgnorees = [];
  const colonnesEcartees = [];
  const compte = { lues: 0, vides: 0, converties: 0, ecartees: 0, enAnomalie: 0 };

  // 1. Colonnes du tableur que la conversion ne reprend pas : jamais une erreur.
  ongletLu.enTete.forEach((nom) => {
    if (nom === '' || entree.colonnes.includes(nom)) return;
    const liste = nom.endsWith(SUFFIXE_DE_COLONNE_CALCULEE) ? colonnesEcartees : colonnesIgnorees;
    if (!liste.includes(nom)) liste.push(nom);
  });
  if (idCree && ongletLu.enTete.includes(colonneDeLId)) colonnesIgnorees.push(colonneDeLId);

  // 2. Défauts bloquants de structure : rien n'est converti.
  ongletLu.enDouble.forEach((nom) => signalements.push(signalement('en_tete_en_double', onglet, 0, '', nom)));
  entree.colonnes.forEach((nom) => {
    if (ongletLu.enTete.includes(nom)) return;
    if (entree.facultatives.includes(nom) || (idCree && nom === colonneDeLId)) return;
    signalements.push(signalement('colonne_manquante', onglet, 0, '', nom));
  });
  if (signalements.length > 0) {
    return { onglet, enTete, lignes: [], compte, signalements, colonnesIgnorees, colonnesEcartees };
  }

  // 3. Chaque ligne, dans l'ordre de la feuille.
  const lignes = [];
  const identifiantsVus = [];
  const clesVues = [];
  const idsDesSources = contexte.idsDesSources;
  const index = contexte.especes || { parLibelle: {}, identifiants: [] };
  let rang = 0;

  ongletLu.lignes.forEach((ligneLue) => {
    if (ligneLue.vide) {
      compte.vides += 1;
      return;
    }
    compte.lues += 1;
    rang += 1;
    const cellules = ligneLue.cellules;
    const signalementsDeLaLigne = [];
    const signaler = (type, colonne, detail) => {
      signalementsDeLaLigne.push(signalement(type, onglet, ligneLue.numero, id, colonne, detail));
    };

    let id;
    if (idCree) {
      id = formaterIdentifiant(entree.identifiant.prefixe, entree.identifiant.chiffres, rang);
    } else {
      id = texteDeCellule(cellules[colonneDeLId]);
      if (id === '') {
        signalements.push(signalement('identifiant_absent', onglet, ligneLue.numero, '', colonneDeLId));
        return;
      }
      if (entree.lignesEcartees.includes(id)) {
        signalements.push(signalement('ligne_ecartee_par_le_plan', onglet, ligneLue.numero, id, colonneDeLId));
        return;
      }
      if (identifiantsVus.includes(id)) signaler('identifiant_en_double', colonneDeLId);
      identifiantsVus.push(id);
      if (!aLaFormeDUnIdentifiant(id)) signaler('identifiant_inattendu', colonneDeLId);
    }

    if (entree.cleNaturelle !== null) {
      const cle = JSON.stringify(entree.cleNaturelle.map((colonne) => texteDeCellule(cellules[colonne])));
      if (clesVues.includes(cle)) signaler('cle_en_double', '');
      clesVues.push(cle);
    }

    const textes = {};
    entree.colonnes.forEach((colonne) => {
      if (colonne === COLONNE_ID_ESPECE && entree.taxon !== null) return;
      if (idCree && colonne === colonneDeLId) return;
      const brute = cellules[colonne];
      textes[colonne] = texteDeCellule(brute);
      if (estUneDate(brute)) signaler('date_convertie', colonne);
      else if (typeof brute === 'number' && /[eE]/.test(String(brute))) signaler('nombre_en_notation_scientifique', colonne);
    });
    if (idCree) textes[colonneDeLId] = id;

    if (entree.taxon !== null) {
      const saisi = texteDeCellule(cellules[COLONNE_ID_ESPECE]);
      if (saisi !== '') {
        textes[COLONNE_ID_ESPECE] = saisi;
        if (lireLesIdEspece(saisi).some((partie) => !index.identifiants.includes(partie))) {
          signaler('id_espece_inconnu', COLONNE_ID_ESPECE, saisi);
        }
      } else {
        const libelle = texteDeCellule(cellules[entree.taxon]);
        const trouve = chercherIdEspece(libelle, index);
        textes[COLONNE_ID_ESPECE] = trouve === null ? '' : trouve;
        if (trouve === null) signaler('id_espece_vide', COLONNE_ID_ESPECE, libelle);
      }
    }

    if (entree.sources.length > 0) {
      const mots = [];
      entree.sources.forEach((colonne) => {
        motsDUneCellule(textes[colonne]).forEach((mot) => {
          if (!mots.includes(mot)) mots.push(mot);
        });
      });
      if (!mots.some((mot) => idsDesSources.includes(mot))) signaler('source_absente', entree.sources[0]);
      mots.filter((mot) => contexte.sourcesEcartees.includes(mot)).forEach((mot) => signaler('source_ecartee_citee', entree.sources[0], mot));
    }

    if (entree.validation && !STATUTS_DU_TABLEUR.includes(textes[COLONNES_DE_VALIDATION_DU_TABLEUR[0]])) {
      signaler('statut_inconnu', COLONNES_DE_VALIDATION_DU_TABLEUR[0]);
    }

    // Colonnes ajoutées par la conversion ; `Champs validés` et `Archivé le` restent vides.
    if (entree.validation) textes[COLONNE_DES_CHAMPS_VALIDES] = '';
    textes[COLONNES_COMMUNES_AJOUTEES[0]] = '';
    textes[COLONNES_COMMUNES_AJOUTEES[1]] = contexte.maintenant;
    textes[COLONNES_COMMUNES_AJOUTEES[2]] = AUTEUR_DE_LA_CONVERSION;

    lignes.push(enTete.map((colonne) => textes[colonne]));
    compte.converties += 1;
    if (signalementsDeLaLigne.some((s) => s.gravite === 'anomalie')) compte.enAnomalie += 1;
    signalementsDeLaLigne.forEach((s) => signalements.push(s));
  });

  compte.ecartees = compte.lues - compte.converties;
  return { onglet, enTete, lignes, compte, signalements, colonnesIgnorees, colonnesEcartees };
}

// ---- Préparation complète (§ 6.7) ----

function preparerConversion(tableur, maintenant) {
  const classement = classerLesOnglets(tableur.noms);
  const signalements = classement.manquants.map((nom) => signalement('onglet_manquant', nom, 0, '', ''));
  const onglets = [];
  const contexte = { maintenant, idsDesSources: [], sourcesEcartees: [], especes: null };

  PLAN_DE_CONVERSION.forEach((entree) => {
    if (!classement.repris.includes(entree.onglet)) return;
    const ongletLu = lireOngletDuTableur(tableur.matrices[entree.onglet]);
    const resultat = convertirUnOnglet(entree, ongletLu, contexte);
    onglets.push(resultat);
    resultat.signalements.forEach((s) => signalements.push(s));
    const lignesConverties = resultat.lignes.map((ligne) => {
      const objet = {};
      resultat.enTete.forEach((nom, position) => { objet[nom] = ligne[position]; });
      return objet;
    });
    if (entree.onglet === REFERENCE_DES_SOURCES.onglet) {
      contexte.idsDesSources = lignesConverties.map((ligne) => ligne[REFERENCE_DES_SOURCES.identifiant]);
      contexte.sourcesEcartees = entree.lignesEcartees.slice();
    }
    if (entree.onglet === REFERENCE_DES_ESPECES.onglet) contexte.especes = indexerLesEspeces(lignesConverties);
  });

  const libellesSansEspece = [];
  signalements.filter((s) => s.type === 'id_espece_vide').forEach((s) => {
    const existant = libellesSansEspece.find((entree) => entree.onglet === s.onglet && entree.libelle === s.detail);
    if (existant) existant.lignes += 1;
    else libellesSansEspece.push({ onglet: s.onglet, libelle: s.detail, lignes: 1 });
  });

  return {
    convertible: !signalements.some((s) => s.gravite === 'bloquant'),
    onglets,
    classement,
    noms: tableur.noms.map((nom) => String(nom).trim()),
    signalements,
    libellesSansEspece,
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    enTeteCibleDe,
    classerLesOnglets,
    lireOngletDuTableur,
    estUneDate,
    formaterIdentifiant,
    prochainNumero,
    aLaFormeDUnIdentifiant,
    motsDUneCellule,
    indexerLesEspeces,
    lireLesIdEspece,
    chercherIdEspece,
    convertirUnOnglet,
    preparerConversion,
  };
}
