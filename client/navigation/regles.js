// Règles pures de la navigation (spec du lot 106 § 6.8, § 6.11) : onglets, Retour entre onglets, titre de la barre, lignes de Profil.
import { TEXTES_INSTALLATION } from '../coquille/regles.js';

function erreur(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

export const ONGLETS_DE_BASE = Object.freeze([
  Object.freeze({ id: 'carte', libelle: 'Carte', icone: 'carte' }),
  Object.freeze({ id: 'modes', libelle: 'Modes', icone: 'modes' }),
  Object.freeze({ id: 'collection', libelle: 'Collection', icone: 'collection' }),
  Object.freeze({ id: 'profil', libelle: 'Profil', icone: 'profil' }),
]);

export const ONGLET_D_ACCUEIL = 'carte';

export const TEXTES_ECRANS_VIDES = Object.freeze({
  modes: 'Les modes de jeu arrivent bientôt.',
  collection: 'Ta collection se remplira au fil des niveaux.',
});

export function listeDesOnglets(entrees = []) {
  const liste = [...ONGLETS_DE_BASE];
  for (const entree of entrees) {
    if (liste.some((o) => o.id === entree.id)) throw erreur('onglet_en_double');
    liste.push(entree);
  }
  return liste;
}

export function effetDuChangementDOnglet(depuis, vers) {
  if (depuis === vers) return 'rien';
  if (depuis === ONGLET_D_ACCUEIL) return 'empiler';
  if (vers === ONGLET_D_ACCUEIL) return 'retirer';
  return 'rien';
}

export function titreDeLaBarre(onglet, titreDeLaCarte) {
  if (onglet.id === ONGLET_D_ACCUEIL) {
    if (typeof titreDeLaCarte === 'string' && titreDeLaCarte.trim() !== '') return Object.freeze({ surtitre: 'Carte', titre: titreDeLaCarte });
    return Object.freeze({ surtitre: 'MicroSwipe', titre: 'Carte' });
  }
  return Object.freeze({ surtitre: 'MicroSwipe', titre: onglet.libelle });
}

export function ordonnerLignes(lignes) {
  const vus = new Set();
  for (const ligne of lignes) {
    if (vus.has(ligne.id)) throw erreur('ligne_en_double');
    vus.add(ligne.id);
  }
  return [...lignes].sort((a, b) => a.ordre - b.ordre || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export function ligneDInstallation(etat) {
  if (!etat || etat.installee || etat.moyen === 'aucun') return null;
  return Object.freeze({ icone: 'installer', texte: TEXTES_INSTALLATION.ligneProfil });
}

// Lot 212 § 6.10 : la carte est visible quand son onglet est affiché et qu'aucun écran enfant ne la couvre (une feuille ou un dialogue ne la cachent pas).
export function carteVisible({ onglet, enfantOuvert }) {
  return onglet === ONGLET_D_ACCUEIL && !enfantOuvert;
}

// → 'carte-visible', 'carte-cachee' ou null, selon la visibilité avant et après un changement de la navigation.
export function signalDeLaCarte(avant, apres) {
  if (avant === apres) return null;
  return apres ? 'carte-visible' : 'carte-cachee';
}
