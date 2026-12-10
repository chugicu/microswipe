// Aides des tests du lot 209 : état de partie fabriqué par le vrai moteur sur le paquet « internes » fictif, dépôt en mémoire, index d'essai. Aucun contenu médical.
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { creerPartie, optionsDuNiveau } from '../../../client/jeu/moteur/partie.js';
import { appliquerReponse } from '../../../client/jeu/moteur/conduite.js';
import { creerEmetteur } from '../../../client/jeu/moteur/evenements.js';
import { registreDesMecaniques } from '../../../client/jeu/ecran/mecaniques.js';
import { preparerNiveauPourLeJeu } from '../../../client/jeu/ecran/regles-ecran.js';
import '../../../client/jeu/swipe/swipe.js';
import '../../../client/jeu/qcu/qcu.js';
import '../../../client/jeu/qcm/qcm.js';
import '../../../client/jeu/tri/tri.js';

export const indexFictif = (modifier = () => {}) => {
  const paquet = paquetInternesFictif();
  modifier(paquet);
  return indexerPaquet(gelerEnProfondeur(paquet));
};

export const registre = () => registreDesMecaniques();

export function nouvelEtat({ index = indexFictif(), niveau = 'NIV-0001', idPartie = 'pabcdefghi', options = {} } = {}) {
  const prep = preparerNiveauPourLeJeu(index, niveau, registre());
  return creerPartie(prep.niveauPrepare, { ...optionsDuNiveau(index, idPartie), ...options });
}

// Répond par la réponse attendue ; l'émetteur reçoit les événements du moteur.
export const saisieJuste = (etat) => {
  const q = etat.questions[etat.reponses.length];
  return { reponse: q.forme === 'multiple' || q.forme === 'ensemble' ? [...q.attendu] : q.attendu[0], temps: 1000, reponsesProposees: 2 };
};
export function repondre(etat, emetteur = creerEmetteur()) {
  return appliquerReponse(etat, saisieJuste(etat), emetteur);
}
export function etatApres(n, options) {
  let etat = nouvelEtat(options);
  for (let i = 0; i < n; i++) etat = repondre(etat).etat;
  return etat;
}

export function creerDepotMemoire({ lecturesEnEchec = false, ecrituresEnEchec = 0, effacementsEnEchec = 0, toujoursEnEchec = false, lignes = [], delaiLecture = null } = {}) {
  const magasin = new Map(lignes.map((l) => [l.compte, structuredClone(l)]));
  let ecrEchecs = ecrituresEnEchec;
  let effEchecs = effacementsEnEchec;
  return {
    magasin,
    async lire(compte) {
      if (delaiLecture) await delaiLecture;
      if (lecturesEnEchec || toujoursEnEchec) throw new Error('lecture_impossible');
      return magasin.has(compte) ? structuredClone(magasin.get(compte)) : null;
    },
    async ecrire(enregistrement) {
      if (toujoursEnEchec) throw new Error('ecriture_impossible');
      if (ecrEchecs > 0) { ecrEchecs -= 1; throw new Error('ecriture_impossible'); }
      magasin.set(enregistrement.compte, structuredClone(enregistrement));
    },
    async effacer(compte) {
      if (toujoursEnEchec) throw new Error('effacement_impossible');
      if (effEchecs > 0) { effEchecs -= 1; throw new Error('effacement_impossible'); }
      magasin.delete(compte);
    },
  };
}

export const emettre = (cible, nom, detail) => cible.dispatchEvent(new CustomEvent(nom, { detail: Object.freeze(detail) }));
export const attendre = () => new Promise((resolve) => setImmediate(resolve));
export const silence = async (fn) => {
  const e = console.error;
  const i = console.info;
  console.error = () => {};
  console.info = () => {};
  try { return await fn(); } finally { console.error = e; console.info = i; }
};
