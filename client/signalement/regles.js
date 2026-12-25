// Règles pures du signalement d'erreur (lot-311.md § 6.2 et § 6.9) : textes, bornes, nettoyage de la saisie, condition du lien, questions déjà signalées.

export const TEXTES_DU_SIGNALEMENT = Object.freeze({
  lien: 'Signaler',
  lienLecteur: 'Signaler une erreur sur cette question',
  signale: 'Signalé',
  titre: 'Signaler une erreur',
  intro: "Ton message part à l'équipe qui relit les questions.",
  libelleMessage: 'Ce qui ne va pas',
  libelleReponse: 'Ce que tu crois juste (facultatif)',
  envoyer: 'Envoyer',
  annuler: 'Annuler',
  merci: "Merci, c'est noté.",
});

// Mêmes valeurs que LONGUEUR_MAX_MESSAGE et LONGUEUR_MAX_REPONSE_PROPOSEE du serveur (serveur/logique/signalements.js) : si l'une change, l'autre suit.
export const MESSAGE_SIGNALEMENT_MAX = 1000;
export const REPONSE_PROPOSEE_MAX = 300;

const nettoyer = (texte) => texte.replace(/\r\n?/g, '\n').trim();

// `null` : rien à envoyer (message vide, ou texte trop long).
export function nettoyerSaisie({ message, reponseProposee }) {
  const saisie = { message: nettoyer(message), reponseProposee: nettoyer(reponseProposee) };
  if (saisie.message === '' || saisie.message.length > MESSAGE_SIGNALEMENT_MAX || saisie.reponseProposee.length > REPONSE_PROPOSEE_MAX) return null;
  return saisie;
}

export function peutSignaler({ modeTest, origine, compte }) {
  return !modeTest && origine === 'serveur' && compte !== null && compte !== undefined;
}

export function creerRegistreDesSignales() {
  const parPartie = new Map();
  return {
    estSignalee: (partie, question) => parPartie.get(partie)?.has(question) === true,
    marquer(partie, question) {
      if (!parPartie.has(partie)) parPartie.set(partie, new Set());
      parPartie.get(partie).add(question);
    },
    oublier: (partie) => {
      parPartie.delete(partie);
    },
  };
}

// Celui de l'appli : l'écran de fin l'oublie en se fermant, sans dépendre du reste du signalement.
export const registreDesSignales = creerRegistreDesSignales();
