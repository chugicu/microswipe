// Passage du classeur lu au contenu brut du filtre (lot-306.md § 6.3), avec les anomalies du classeur (lot-214.md § 6.4).
// Aucun signalement ne porte une valeur de cellule : des noms d'onglets et de colonnes, des numéros de ligne, des identifiants.
import { chargerServeur } from '../tests/serveur/charger-serveur.js';
import { creerErreurOutil } from './paquets-locaux-regles.js';

const { ongletsDeFaitsCites, ONGLETS_DE_STRUCTURE, CLE_ONGLET_DES_ESPECES } = chargerServeur();

// Onglets de structure obligatoires et leur clé dans le contenu brut.
export const ONGLETS_OBLIGATOIRES = Object.freeze({
  Mondes: 'mondes',
  Niveaux: 'niveaux',
  Composition: 'composition',
  Questions: 'questions',
  Reglages: 'reglages',
});
export const ONGLET_DES_SOURCES = 'Sources';

// Formats du schéma § 2 (« Nouveaux identifiants »).
export const FORMATS_D_IDENTIFIANT = Object.freeze({
  Mondes: /^MON-[0-9]{2}$/,
  Niveaux: /^NIV-[0-9]{4}$/,
  Composition: /^CMP-[0-9]{6}$/,
  Questions: /^Q-[0-9]{6}$/,
});

const nettoyer = (valeur) => String(valeur ?? '').trim();

export function ongletEnObjets(onglet) {
  const premiere = onglet.lignes[0] || [];
  const colonnes = [];
  const vus = new Set();
  const enDouble = [];
  premiere.forEach((brut, position) => {
    const nom = nettoyer(brut);
    if (nom === '') return;
    if (vus.has(nom)) {
      if (!enDouble.includes(nom)) enDouble.push(nom);
      return;
    }
    vus.add(nom);
    colonnes.push({ nom, position });
  });
  const lignes = [];
  onglet.lignes.slice(1).forEach((cellules, position) => {
    if (!cellules || cellules.every((cellule) => nettoyer(cellule) === '')) return;
    const valeurs = {};
    for (const { nom, position: colonne } of colonnes) {
      Object.defineProperty(valeurs, nom, { value: cellules[colonne] ?? '', enumerable: true, writable: true, configurable: true });
    }
    lignes.push({ numero: position + 2, valeurs });
  });
  return { enTete: colonnes.map(({ nom }) => nom), lignes, enDouble };
}

function cellule(ligne, colonne) {
  return Object.prototype.hasOwnProperty.call(ligne.valeurs, colonne) ? nettoyer(ligne.valeurs[colonne]) : '';
}

function erreurDOnglet(code, onglet) {
  const erreur = creerErreurOutil(code);
  erreur.onglet = onglet;
  return erreur;
}

// Nom de l'onglet des espèces (clé bestiaire.onglet de Reglages, lot 210) ; '' sans clé.
function ongletDesEspeces(reglages) {
  const ligne = reglages.lignes.find((l) => cellule(l, 'Clé') === CLE_ONGLET_DES_ESPECES);
  return ligne ? cellule(ligne, 'Valeur') : '';
}

export function contenuDuClasseur(classeur) {
  const signalements = [...classeur.signalements];
  const parNom = new Map(classeur.onglets.map((onglet) => [onglet.nom, onglet]));
  const lus = new Map();
  const lire = (nom) => {
    if (!lus.has(nom)) {
      const objets = ongletEnObjets(parNom.get(nom));
      if (objets.enDouble.length > 0) throw erreurDOnglet('en_tete_en_double', nom);
      lus.set(nom, objets);
    }
    return lus.get(nom);
  };

  for (const nom of Object.keys(ONGLETS_OBLIGATOIRES)) {
    if (!parNom.has(nom)) throw erreurDOnglet('onglet_manquant', nom);
  }
  const contenu = {};
  for (const [nom, cle] of Object.entries(ONGLETS_OBLIGATOIRES)) {
    const { enTete, lignes } = lire(nom);
    contenu[cle] = { enTete, lignes };
  }
  if (parNom.has(ONGLET_DES_SOURCES)) {
    const { enTete, lignes } = lire(ONGLET_DES_SOURCES);
    contenu.sources = { enTete, lignes };
  }

  const cites = ongletsDeFaitsCites(contenu.questions);
  const especes = ongletDesEspeces(contenu.reglages);
  const ongletsDeFaits = [...cites];
  if (especes !== '' && !ongletsDeFaits.includes(especes) && !ONGLETS_DE_STRUCTURE.includes(especes)) ongletsDeFaits.push(especes);
  contenu.faits = {};
  for (const nom of ongletsDeFaits.sort()) {
    if (!parNom.has(nom)) {
      signalements.push({ type: nom === especes && !cites.includes(nom) ? 'onglet_des_especes_absent' : 'onglet_de_faits_absent', onglet: nom });
      continue;
    }
    const { enTete, lignes } = lire(nom);
    contenu.faits[nom] = { enTete, lignes };
  }

  const utilises = new Set([...Object.keys(ONGLETS_OBLIGATOIRES), ONGLET_DES_SOURCES, ...Object.keys(contenu.faits)]);
  for (const onglet of classeur.onglets) {
    if (!utilises.has(onglet.nom)) signalements.push({ type: 'onglet_ignore', onglet: onglet.nom });
  }

  // Lignes non vides sans identifiant, dans tous les onglets lus.
  for (const [nom, { lignes }] of lus) {
    const colonneCle = nom === 'Reglages' ? 'Clé' : 'ID';
    for (const ligne of lignes) {
      if (cellule(ligne, colonneCle) === '') signalements.push({ type: 'ligne_sans_identifiant', onglet: nom, ligne: ligne.numero });
    }
  }

  for (const [nom, format] of Object.entries(FORMATS_D_IDENTIFIANT)) {
    for (const ligne of lus.get(nom).lignes) {
      const id = cellule(ligne, 'ID');
      if (id !== '' && !format.test(id)) signalements.push({ type: 'identifiant_inattendu', onglet: nom, ligne: ligne.numero, id });
    }
  }

  const identifiants = (nom) => new Set(lus.get(nom).lignes.map((ligne) => cellule(ligne, 'ID')).filter((id) => id !== ''));
  const mondes = identifiants('Mondes');
  const niveaux = identifiants('Niveaux');
  const questions = identifiants('Questions');
  const verifier = (nom, colonne, connus) => {
    for (const ligne of lus.get(nom).lignes) {
      const id = cellule(ligne, 'ID');
      if (id === '') continue;
      if (!connus.has(cellule(ligne, colonne))) {
        signalements.push({ type: 'reference_inconnue', onglet: nom, ligne: ligne.numero, colonne, id });
      }
    }
  };
  verifier('Niveaux', 'Monde', mondes);
  verifier('Questions', 'Monde', mondes);
  verifier('Composition', 'Niveau', niveaux);
  verifier('Composition', 'Question', questions);

  return { contenu, signalements };
}
