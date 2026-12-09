// Aides des tests du lot 207 : parties jouées sur le jeu fictif (aucun contenu médical), avec un émetteur d'essai.
import { appliquerReponse } from '../../../../client/jeu/moteur/conduite.js';
import { creerEmetteur } from '../../../../client/jeu/moteur/evenements.js';
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../../client/jeu/moteur/niveau.js';
import { creerPartie, optionsDuNiveau } from '../../../../client/jeu/moteur/partie.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../../../client/donnees-fictives/paquets-fictifs.js';

export const indexInternes = () => indexerPaquet(paquetInternesFictif());
export const indexAdmin = () => indexerPaquet(paquetAdminFictif());

const ENSEMBLES = ['tri', 'qcm'];

// La bonne réponse, une réponse fausse, et (Tri) une réponse à moitié juste.
export const bonne = (q) => (ENSEMBLES.includes(q.mecanique) ? [...q.attendu] : q.attendu[0]);
export const fausse = (q) => (ENSEMBLES.includes(q.mecanique) ? q.attendu.map(() => 'Valeur fausse') : 'Valeur fausse');
export const partielle = (q) => q.attendu.map((a, i) => (i === 0 ? a : 'Valeur fausse'));

export const saisie = (reponse) => ({ reponse, temps: 1000, reponsesProposees: 3 });

// Une partie du niveau jouée jusqu'au bout ; `choix` : 'b' juste, 'f' faux, 'p' partiel, un par question.
export function partieJouee(index, idNiveau, choix, options = {}) {
  const emetteur = creerEmetteur();
  const fins = [];
  const reponses = [];
  emetteur.abonnerAuxFinsDePartie((f) => fins.push(f));
  emetteur.abonnerAuxReponses((r) => reponses.push(r));
  const preparation = preparerNiveau(index, idNiveau);
  let etat = creerPartie(preparation, { ...optionsDuNiveau(index, 'pfictive01'), ...options });
  const questions = etat.questions;
  choix.split('').forEach((c, i) => {
    const q = questions[i];
    const reponse = c === 'b' ? bonne(q) : c === 'p' ? partielle(q) : fausse(q);
    etat = appliquerReponse(etat, saisie(reponse), emetteur).etat;
  });
  return { etat, fin: fins[0] ?? null, emetteur, fins, reponses };
}
