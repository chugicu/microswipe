// État de la session de l'interne : restauration, connexion, déconnexion, perte, événements (lot-303.md § 6.6). Le mot de passe n'est jamais gardé ; la session n'est écrite que dans `cr:session`.
import { appelerCarnetRea } from '../reseau/appel-carnet-rea.js';
import { disableUnlock, touchUnlock } from './unlock.js';
import { ecouterLaSessionPartagee, effacerLaSessionPartagee, ecrireLaSessionPartagee, lireLaSessionPartagee } from './session-partagee.js';
import { TEXTES_DU_COMPTE, estPerteDeSessionCarnetRea, normaliserIdentifiant } from './regles.js';

const DELAI_DE_LA_DECONNEXION_MS = 8000;

function rejet(message) {
  return new Error(message);
}

function compteDe(utilisateur) {
  return {
    id: utilisateur.id,
    identifiant: typeof utilisateur.username === 'string' ? utilisateur.username : '',
    prenom: typeof utilisateur.prenom === 'string' ? utilisateur.prenom : '',
  };
}

export function creerSession(dependances = {}) {
  const d = {
    appelerCarnetRea,
    lire: lireLaSessionPartagee,
    ecrire: ecrireLaSessionPartagee,
    effacer: effacerLaSessionPartagee,
    ecouter: ecouterLaSessionPartagee,
    touchUnlock,
    disableUnlock,
    ...dependances,
  };
  const evenements = new EventTarget();
  let session = null; // { jeton, compte }
  let provisoire = false;
  let messageDePerte = '';
  let resoudre;
  let prete;
  let resolue = false;
  const nouvellePromesse = () => {
    resolue = false;
    prete = new Promise((r) => {
      resoudre = r;
    });
  };
  nouvellePromesse();

  const signaler = (nom) => evenements.dispatchEvent(new Event(nom));
  const resoudreSiPret = () => {
    if (session && !provisoire) {
      resolue = true;
      resoudre();
    }
  };

  function oublier() {
    session = null;
    provisoire = false;
    // Une promesse encore en attente reste la même : celui qui l'attend est servi à la prochaine connexion.
    if (resolue) nouvellePromesse();
  }

  function vider() {
    d.effacer();
    d.disableUnlock();
    oublier();
  }

  function restaurer() {
    const lue = d.lire();
    session = lue ? { jeton: lue.jeton, compte: lue.compte } : null;
    provisoire = false;
    resoudreSiPret();
    return session;
  }

  async function connecter(identifiant, motDePasse) {
    let reponse;
    try {
      reponse = await d.appelerCarnetRea({ a: 'login', username: normaliserIdentifiant(identifiant), password: motDePasse });
    } catch (erreur) {
      throw rejet(erreur?.code === 'reseau' || erreur?.code === 'delai' ? TEXTES_DU_COMPTE.pasDeReseau : TEXTES_DU_COMPTE.connexionImpossible);
    }
    const utilisateur = reponse.user;
    if (!reponse.ok || typeof reponse.token !== 'string' || reponse.token === '' || !utilisateur || typeof utilisateur.id !== 'string' || utilisateur.id === '') {
      throw rejet(!reponse.ok && typeof reponse.err === 'string' && reponse.err !== '' ? reponse.err : TEXTES_DU_COMPTE.connexionImpossible);
    }
    d.ecrire(reponse.token, utilisateur);
    session = { jeton: reponse.token, compte: compteDe(utilisateur) };
    provisoire = reponse.mustChange === true;
    messageDePerte = '';
    // Le mot de passe vient d'être saisi : le verrou repart de zéro.
    d.touchUnlock();
    signaler('connexion');
    resoudreSiPret();
  }

  async function changerMotDePasse(ancien, nouveau) {
    if (!session) throw rejet(TEXTES_DU_COMPTE.changementImpossible);
    let reponse;
    try {
      reponse = await d.appelerCarnetRea({ a: 'chpw', token: session.jeton, old: ancien, password: nouveau });
    } catch (erreur) {
      throw rejet(erreur?.code === 'reseau' || erreur?.code === 'delai' ? TEXTES_DU_COMPTE.pasDeReseau : TEXTES_DU_COMPTE.changementImpossible);
    }
    if (estPerteDeSessionCarnetRea(reponse)) {
      perdreLaSession();
      throw rejet(TEXTES_DU_COMPTE.sessionExpiree);
    }
    if (!reponse.ok) throw rejet(typeof reponse.err === 'string' && reponse.err !== '' ? reponse.err : TEXTES_DU_COMPTE.changementImpossible);
    provisoire = false;
    resoudreSiPret();
  }

  function deconnecter() {
    const jeton = session?.jeton;
    // Sans attendre la réponse : un échec n'empêche pas de se déconnecter ici.
    if (jeton) {
      try {
        Promise.resolve(d.appelerCarnetRea({ a: 'logout', token: jeton }, { delaiMaxMs: DELAI_DE_LA_DECONNEXION_MS })).catch(() => {});
      } catch {
        // ignoré
      }
    }
    vider();
    signaler('deconnexion');
  }

  function perdreLaSession() {
    vider();
    messageDePerte = TEXTES_DU_COMPTE.sessionExpiree;
    signaler('deconnexion');
  }

  d.ecouter((nouvelle) => {
    if ((nouvelle?.jeton ?? null) === (session?.jeton ?? null)) return;
    session = nouvelle ? { jeton: nouvelle.jeton, compte: nouvelle.compte } : null;
    provisoire = false;
    if (!session) {
      if (resolue) nouvellePromesse();
    } else resoudreSiPret();
    signaler('session-change');
  });

  return {
    sessionCourante: () => session,
    compteCourant: () => session?.compte.id ?? null,
    motDePasseProvisoire: () => provisoire,
    sessionPrete: () => prete,
    messageDePerte: () => messageDePerte,
    effacerLeMessage: () => {
      messageDePerte = '';
    },
    restaurer,
    connecter,
    changerMotDePasse,
    deconnecter,
    perdreLaSession,
    evenements,
  };
}

const instance = creerSession();

export const sessionCourante = instance.sessionCourante;
export const compteCourant = instance.compteCourant;
export const motDePasseProvisoire = instance.motDePasseProvisoire;
export const sessionPrete = instance.sessionPrete;
export const messageDePerte = instance.messageDePerte;
export const effacerLeMessage = instance.effacerLeMessage;
export const restaurer = instance.restaurer;
export const connecter = instance.connecter;
export const changerMotDePasse = instance.changerMotDePasse;
export const deconnecter = instance.deconnecter;
export const perdreLaSession = instance.perdreLaSession;
export const evenements = instance.evenements;
