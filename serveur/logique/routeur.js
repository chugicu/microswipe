// Enveloppe des messages et routeur du serveur, en fonctions pures (lot-301.md § 6.4).

const NOMS_DE_PROPRIETES_REQUISES = ['ID_DOSSIER_DONNEES', 'ID_CONTENU', 'ID_JOUEURS'];
const ENVIRONNEMENTS_CONNUS = ['test', 'production'];

function estTexteNonVide(valeur) {
  return typeof valeur === 'string' && valeur !== '';
}

function verifierConfiguration(proprietes) {
  if (!proprietes || typeof proprietes !== 'object') return false;
  if (!ENVIRONNEMENTS_CONNUS.includes(proprietes.ENVIRONNEMENT)) return false;
  return NOMS_DE_PROPRIETES_REQUISES.every((nom) => estTexteNonVide(proprietes[nom]));
}

function decoderMessage(texteRecu) {
  if (typeof texteRecu !== 'string') return null;
  let message;
  try {
    message = JSON.parse(texteRecu);
  } catch (erreur) {
    return null;
  }
  if (message === null || typeof message !== 'object' || Array.isArray(message)) return null;
  if (!estTexteNonVide(message.action)) return null;
  return message;
}

// La journalisation ne doit jamais faire échouer la réponse : une erreur qu'elle lèverait est avalée.
function journaliserSansLever(dependances, contexte, erreur) {
  try {
    dependances.journaliserErreur(contexte, erreur);
  } catch (autre) {
    // Rien à faire de plus : la réponse part quand même.
  }
}

function reponseEnErreur(code) {
  return { ok: false, erreur: code };
}

// Ne lève jamais, et ne met ni le message ni la pile d'une erreur dans la réponse.
function traiterRequete(texteRecu, dependances) {
  try {
    const proprietes = dependances.lireConfiguration();
    if (!verifierConfiguration(proprietes)) throw creerErreur('configuration_invalide');
    const message = decoderMessage(texteRecu);
    if (message === null) throw creerErreur('message_invalide');
    const entree = Object.prototype.hasOwnProperty.call(dependances.actions, message.action)
      ? dependances.actions[message.action]
      : null;
    if (!entree) throw creerErreur('action_inconnue');
    const idCompte = entree.publique === true ? null : dependances.verifierSession(message.session);
    const reponse = entree.executer(message, { idCompte, environnement: proprietes.ENVIRONNEMENT });
    if (!reponse || typeof reponse !== 'object' || typeof reponse.ok !== 'boolean') {
      journaliserSansLever(dependances, 'reponse_invalide:' + message.action, new Error('réponse sans ok booléen'));
      return reponseEnErreur('erreur_interne');
    }
    return reponse;
  } catch (erreur) {
    const code = codeDeLErreur(erreur);
    if (code !== null) return reponseEnErreur(code);
    journaliserSansLever(dependances, 'traiterRequete', erreur);
    return reponseEnErreur('erreur_interne');
  }
}

if (typeof module !== 'undefined') {
  module.exports = {
    NOMS_DE_PROPRIETES_REQUISES,
    ENVIRONNEMENTS_CONNUS,
    verifierConfiguration,
    decoderMessage,
    traiterRequete,
  };
}
