// Estimation de l'ELO sur le téléphone et texte de sa ligne, en fonctions pures (lot-402.md § 6.9 et § 6.10). Aucune formule ici : tout vient du moteur.
import { calculerEffetElo, estProvisoire, infoQuestionElo, lireReglagesElo } from './moteur.js';

const estCompte = (valeur, minimum) => Number.isInteger(valeur) && valeur >= minimum;

// Rejoue la file depuis la dernière valeur officielle. Le téléphone ne connaît pas l'ELO courant des questions : il prend celui de départ du palier.
export function estimerElo(base, reponsesEnFile, questionsParId, reglages) {
  const neutre = { valeur: base.valeur, provisoire: base.provisoire, reponsesComptees: base.reponsesComptees ?? null };
  const lus = lireReglagesElo(reglages);
  if (!estCompte(base.reponsesComptees, 0) || !lus.valide || !questionsParId) return neutre;
  let interne = { elo: base.valeur, reponsesComptees: base.reponsesComptees };
  for (const { question, mode, reTest, resultat, reponsesProposees } of reponsesEnFile) {
    const ligne = questionsParId.get(question);
    // `dejaVue` : le téléphone n'étalonne jamais rien.
    interne = calculerEffetElo({
      mode, reTest, resultat, reponsesProposees, interne, question: null, info: ligne ? infoQuestionElo(ligne) : null, dejaVue: true,
    }, lus.reglages).interne;
  }
  return { valeur: interne.elo, provisoire: estProvisoire(interne, lus.reglages), reponsesComptees: interne.reponsesComptees };
}

// Vide tant qu'aucune réponse n'a compté : la ligne est alors absente.
export function texteElo(estimation) {
  if (!estimation || !estCompte(estimation.reponsesComptees, 1)) return '';
  const texte = `ELO ${Math.round(estimation.valeur)}`;
  return estimation.provisoire ? `${texte} · provisoire` : texte;
}
