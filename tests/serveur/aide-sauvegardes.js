// Faux Drive, verrou, heure et propriétés en mémoire pour les tests des sauvegardes (lot 317). Données fictives.
import { chargerServeur } from './charger-serveur.js';

export const S = chargerServeur();

export const DOSSIER = 'dossier-sauvegardes';
export const DONNEES = 'dossier-donnees';

export function code(fn) {
  try {
    fn();
  } catch (erreur) {
    return S.codeDeLErreur(erreur);
  }
  return undefined;
}

// Un fichier : { nom, dossier, modifieLe, mesures, texte, version, identifiants, corbeille }.
export function monde({ journaux = [2027], maintenant = '2027-04-18T07:14:00.000Z' } = {}) {
  const fichiers = new Map();
  const appels = [];
  const erreurs = [];
  const pannes = new Set(); // noms d'opération, ou « operation:id »
  const etat = { maintenant, verrou: false, suivant: 1, ecoule: 0, coupureApres: null, ecritures: 0 };
  const proprietes = { ENVIRONNEMENT: 'test', ID_CONTENU: 'contenu', ID_JOUEURS: 'joueurs', PAQUETS_VERSION: '7' };
  const ancien = '2027-01-01T00:00:00.000Z';
  const ajouter = (id, champs) => fichiers.set(id, { dossier: DONNEES, modifieLe: ancien, mesures: [['Onglet fictif', 3, 2]], corbeille: false, ...champs });
  ajouter('contenu', { nom: 'Microbio – test – Contenu', version: 5, identifiants: { Questions: ['Q-000004'], Niveaux: ['NIV-0002'] } });
  ajouter('joueurs', { nom: 'Microbio – test – Joueurs' });
  journaux.forEach((annee) => {
    proprietes['JOURNAL_' + annee] = 'journal-' + annee;
    ajouter('journal-' + annee, { nom: 'Journal ' + annee });
  });

  function noter(operation, id) {
    appels.push([operation, id, etat.verrou]);
    if (etat.coupureApres !== null && appels.length > etat.coupureApres) throw new Error('coupure');
    if (pannes.has(operation) || pannes.has(operation + ':' + id)) throw new Error('panne');
  }
  const lire = (id) => {
    const f = fichiers.get(id);
    if (!f) throw new Error('introuvable');
    return f;
  };
  const creer = (champs) => {
    const id = 'f' + etat.suivant++;
    ajouter(id, { modifieLe: etat.maintenant, ...champs });
    return id;
  };
  const copier = (idSource, nom, dossier) => {
    const source = lire(idSource);
    return creer({ ...structuredClone(source), nom, dossier, modifieLe: etat.maintenant, corbeille: false });
  };

  const d = {
    margeMs: S.MARGE_DE_MODIFICATION_MS,
    maintenant: () => etat.maintenant,
    tempsEcouleMs: () => etat.ecoule,
    sousVerrou: (fn) => {
      noter('sousVerrou');
      etat.verrou = true;
      try { return fn(); } finally { etat.verrou = false; }
    },
    journaliserErreur: (contexte) => erreurs.push(contexte),
    lireToutesLesProprietes: () => { noter('lireToutesLesProprietes'); return { ...proprietes }; },
    listerSauvegardes: () => {
      noter('listerSauvegardes');
      return [...fichiers].filter(([, f]) => f.dossier === DOSSIER && !f.corbeille).map(([id, f]) => ({ id, nom: f.nom }));
    },
    dateDeModification: (id) => { noter('dateDeModification', id); return lire(id).modifieLe; },
    mesurerClasseur: (id) => { noter('mesurerClasseur', id); return structuredClone(lire(id).mesures); },
    copierVersSauvegardes: (id, nom) => { noter('copierVersSauvegardes', id); return copier(id, nom, DOSSIER); },
    mettreALaCorbeille: (id) => { noter('mettreALaCorbeille', id); lire(id).corbeille = true; },
    lireFichierTexte: (id) => { noter('lireFichierTexte', id); return lire(id).texte; },
    creerTexteDeSauvegarde: (nom, texte) => { noter('creerTexteDeSauvegarde'); creer({ nom, texte, dossier: DOSSIER }); },
    lireEtat: () => proprietes.SAUVEGARDES_ETAT ?? null,
    ecrireEtat: (texte) => { noter('ecrireEtat'); proprietes.SAUVEGARDES_ETAT = texte; },
    lireDemande: () => proprietes.RESTAURATION_DEMANDEE ?? null,
    effacerDemande: () => { noter('effacerDemande'); delete proprietes.RESTAURATION_DEMANDEE; },
    importEnApplication: () => proprietes.IMPORT_ETAT === 'en_application',
    copierVersDonnees: (id, nom) => { noter('copierVersDonnees', id); return copier(id, nom, DONNEES); },
    lireVersionDuFichier: (id) => { noter('lireVersionDuFichier', id); return fichiers.get(id)?.version ?? null; },
    lireVersionDesPaquets: () => Number(proprietes.PAQUETS_VERSION),
    ecrireVersionDuFichier: (id, version) => { noter('ecrireVersionDuFichier', id); lire(id).version = version; },
    lireIdentifiants: (id) => { noter('lireIdentifiants', id); return structuredClone(fichiers.get(id)?.identifiants ?? null); },
    lireNumerosDejaDonnes: () => proprietes.NUMEROS_DEJA_DONNES ?? null,
    ecrireNumerosDejaDonnes: (texte) => { noter('ecrireNumerosDejaDonnes'); proprietes.NUMEROS_DEJA_DONNES = texte; },
    noterRecalculs: (date) => { noter('noterRecalculs'); proprietes.PROGRESSION_A_RECALCULER = 'restauration;' + date; },
    ecrirePropriete: (nom, valeur) => { noter('ecrirePropriete', nom); proprietes[nom] = valeur; },
    renommerFichier: (id, nom) => { noter('renommerFichier', id); lire(id).nom = nom; },
  };
  const vivantes = () => [...fichiers.values()].filter((f) => f.dossier === DOSSIER && !f.corbeille);
  return { d, etat, fichiers, proprietes, appels, erreurs, pannes, ajouter, vivantes };
}

export const noms = (m) => m.vivantes().map((f) => f.nom).sort();
