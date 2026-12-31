// Textes et modèle pur du bloc « Sauvegardes » de l'écran Admin (lot-317.md § 6.9 et § 6.10).

export const TEXTES_DES_SAUVEGARDES = Object.freeze({
  titre: 'Sauvegardes',
  derniere: 'Dernière sauvegarde complète : {jour}, {heure}.',
  jamais: 'Aucune sauvegarde complète pour le moment.',
  erreur: 'La dernière sauvegarde a échoué en partie. Cherche l\'e-mail de Google sur le compte Microbio.',
  retard: 'Aucune sauvegarde depuis plus de deux jours. Vérifie le déclencheur du serveur.',
  rappel: 'Télécharge les dernières copies depuis le Drive du compte Microbio, et garde-les hors de Google.',
  boutonFait: 'C\'est fait',
  titreDialogue: 'Copies téléchargées ?',
  texteDialogue: 'Le prochain rappel viendra dans 30 jours.',
  confirmer: 'Oui',
  note: 'C\'est noté',
  echec: 'Ça n\'a pas pu être noté. Réessaie.',
  indisponible: 'L\'état des sauvegardes n\'a pas pu être lu.',
});

const T = TEXTES_DES_SAUVEGARDES;
const MOIS = Object.freeze(['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']);

// '2027-01-01' → « 1er janvier 2027 » ; lu dans le texte, sans passer par l'heure du téléphone.
export function jourEnToutesLettres(jour) {
  const [annee, mois, numero] = jour.split('-').map(Number);
  return `${numero === 1 ? '1er' : numero} ${MOIS[mois - 1]} ${annee}`;
}

// '03h04' → « 3 h 04 ».
function heureLisible(heure) {
  const [heures, minutes] = heure.split('h');
  return `${Number(heures)} h ${minutes}`;
}

// Réponse de `etatDesSauvegardes` → { etat, alerte, rappel }, textes ou null. L'appli ne lit pas l'heure : le serveur a déjà jugé.
export function modeleDuBloc(reponse) {
  if (reponse?.ok !== true) return { etat: T.indisponible, alerte: null, rappel: null };
  const { reussie, probleme, aTelecharger } = reponse;
  return {
    etat: reussie ? T.derniere.replace('{jour}', jourEnToutesLettres(reussie.jour)).replace('{heure}', heureLisible(reussie.heure)) : T.jamais,
    alerte: probleme === 'erreur' || probleme === 'retard' ? T[probleme] : null,
    rappel: aTelecharger === true ? T.rappel : null,
  };
}
