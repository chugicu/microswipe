// Les deux seules fonctions que les écrans appellent pour faire avancer une partie (lot-201.md § 6.8) : appliquer, puis émettre.
// Si la réponse est refusée, l'erreur remonte avant toute émission.

import { emetteurDuJeu } from './evenements.js';
import { repondre, repondreReTest } from './partie.js';

export function appliquerReponse(etat, saisie, emetteur = emetteurDuJeu) {
  const { etat: nouvelEtat, correction, evenementReponse, evenementFin } = repondre(etat, saisie);
  emetteur.emettreReponse(evenementReponse);
  if (evenementFin !== null) emetteur.emettreFinDePartie(evenementFin);
  return { etat: nouvelEtat, correction, fin: evenementFin };
}

export function appliquerReTest(etat, idQuestion, saisie, emetteur = emetteurDuJeu) {
  const { etat: nouvelEtat, correction, evenementReponse } = repondreReTest(etat, idQuestion, saisie);
  emetteur.emettreReponse(evenementReponse);
  return { etat: nouvelEtat, correction };
}
