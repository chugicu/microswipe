// Aides des tests du lot 210 : index du paquet « internes » fictif (ou d'une copie modifiée), configuration, préparateur, dépôt en mémoire. Aucun contenu médical.
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../client/jeu/moteur/niveau.js';
import { lireConfigurationDuBestiaire } from '../../../client/bestiaire/regles.js';

// `modifier` reçoit le paquet avant le gel : c'est ainsi qu'on fabrique une copie de l'index.
export const indexFictif = (modifier = () => {}) => {
  const paquet = paquetInternesFictif();
  modifier(paquet);
  return indexerPaquet(gelerEnProfondeur(paquet));
};

export const configDe = (index) => lireConfigurationDuBestiaire(index.reglages);

export function preparateur(index) {
  const memoire = new Map();
  return (idNiveau) => {
    if (!memoire.has(idNiveau)) memoire.set(idNiveau, preparerNiveau(index, idNiveau));
    return memoire.get(idNiveau);
  };
}

// Modifications courantes du paquet fictif.
export const ligneDe = (lignes, id) => lignes.find((l) => l.ID === id);
export const renommer = (id, nom) => (p) => {
  ligneDe(p.especes, id).Nom = nom;
};

// Une ligne de bestiaire (forme du § 6.10).
export const ligneBestiaire = (espece, ...rencontres) => ({ compte: 'local', espece, rencontreeLe: '2026-12-10T12:00:00.000Z', rencontres: rencontres.map(([question, niveau, rang = 0]) => ({ question, niveau, rang })) });
export const debloquees = (...lignes) => new Map(lignes.map((l) => [l.espece, l]));

export function creerDepotMemoire({ lignes = [], niveaux = null, lecturesEnEchec = false, ecrituresEnEchec = 0, toujoursEnEchec = false, delaiLecture = null } = {}) {
  const magasin = new Map(lignes.map((l) => [`${l.compte}|${l.espece}`, structuredClone(l)]));
  const magasinDesNiveaux = new Map(niveaux ? [[niveaux.compte, structuredClone(niveaux)]] : []);
  let echecs = ecrituresEnEchec;
  const echouer = () => {
    if (toujoursEnEchec) throw new Error('ecriture_impossible');
    if (echecs > 0) {
      echecs -= 1;
      throw new Error('ecriture_impossible');
    }
  };
  return {
    magasin,
    magasinDesNiveaux,
    async lireDuCompte(compte) {
      if (delaiLecture) await delaiLecture;
      if (lecturesEnEchec) throw new Error('lecture_impossible');
      return [...magasin.values()].filter((l) => l.compte === compte).map((l) => structuredClone(l));
    },
    async lireNiveaux(compte) {
      if (delaiLecture) await delaiLecture;
      if (lecturesEnEchec) throw new Error('lecture_impossible');
      return magasinDesNiveaux.has(compte) ? structuredClone(magasinDesNiveaux.get(compte)) : null;
    },
    async ecrire(ligne) {
      echouer();
      magasin.set(`${ligne.compte}|${ligne.espece}`, structuredClone(ligne));
    },
    async ecrireNiveaux(ligne) {
      echouer();
      magasinDesNiveaux.set(ligne.compte, structuredClone(ligne));
    },
  };
}

export const attendre = () => new Promise((resolve) => setImmediate(resolve));
export const silence = async (fn) => {
  const e = console.error;
  const i = console.info;
  console.error = () => {};
  console.info = () => {};
  try {
    return await fn();
  } finally {
    console.error = e;
    console.info = i;
  }
};
