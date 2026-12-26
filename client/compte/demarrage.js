// Démarrage du compte (lot-303.md § 6.10, § 6.11 ; lot-312.md § 6.13) : branche la session, affiche l'écran qui convient, lance le second temps de l'appli une fois la session prête et l'arrivée faite, recharge la page quand le compte change.
import { appelerCarnetRea } from '../reseau/appel-carnet-rea.js';
import { appelerServeur, definirFournisseurDeSession, definirSurSessionInvalide } from '../reseau/appel-serveur.js';
import { definirFournisseurDeDroits } from '../mode-test/acces.js';
import { creerDepotDesPreferences } from '../vibration/depot-indexeddb.js';
import { creerDepotIndexedDB } from '../progression/depot-indexeddb.js';
import { creerDepotDeReprise } from '../reprise/depot-indexeddb.js';
import { creerDepotDuBestiaire } from '../bestiaire/depot-indexeddb.js';
import { partieEnCours } from '../jeu/ecran/lancement.js';
import { pauseDuVerrou } from '../jeu/ecran/ecran-de-jeu.js';
import { ouvrirDialogue } from '../design/dialogue.js';
import { annoncer } from '../design/annonce.js';
import { ajouterLigneProfil, rafraichirProfil } from '../ecrans/profil.js';
import * as sessionReelle from './session.js';
import { creerEcransDuCompte } from './ecrans.js';
import { creerMaintien } from './maintien.js';
import { creerVerrou } from './verrou.js';
import { ORDRE_LIGNE_COMPTE, ORDRE_LIGNE_VERROU, TEXTES_DU_COMPTE, ligneDuCompte, ligneDuVerrou, texteCompteCree, texteDeLaDeconnexion } from './regles.js';

const AUCUN_DROIT = Object.freeze({ contenu: false, resultats: false });
const CLE_SESSION_EXPIREE = 'session-expiree';
const INTERVALLE_DE_LA_VERIFICATION_MS = 500;
const COMPTE_DU_JEU_FICTIF = 'local';

let desReponsesAttendent = () => false;

// Lot 309 : fn() dit si des réponses du compte, enregistrées sur ce téléphone, attendent l'envoi.
export function definirReponsesEnAttente(fn) {
  desReponsesAttendent = fn;
}

// Un seul rechargement, hors partie : tout de suite si aucune partie n'est ouverte, sinon à sa fin (l'état se relit toutes les demi-secondes).
export function creerRechargement({ partieEnCours: enCours, recharger, planifier = (fn) => setInterval(fn, INTERVALLE_DE_LA_VERIFICATION_MS), annuler = (m) => clearInterval(m) }) {
  let demande = false;
  let minuterie = null;
  const essayer = () => {
    if (enCours()) return;
    if (minuterie !== null) annuler(minuterie);
    minuterie = null;
    recharger();
  };
  return {
    demander() {
      if (demande) return;
      demande = true;
      if (enCours()) minuterie = planifier(essayer);
      else essayer();
    },
  };
}

// Décision 3 : les lignes du compte `local` (jeu fictif) sont effacées ; idempotent, sans attendre, un échec est écrit dans la console.
export function effacerLesLignesLocales({ progression, reprise, bestiaire }) {
  const taches = [
    () => progression.effacerLignes(COMPTE_DU_JEU_FICTIF),
    () => reprise.effacer(COMPTE_DU_JEU_FICTIF),
    () => bestiaire.effacerDuCompte(COMPTE_DU_JEU_FICTIF),
  ];
  return Promise.all(taches.map(async (tache) => {
    try {
      await tache();
    } catch (erreur) {
      console.error(erreur);
    }
  }));
}

// Droits : l'action profil est interrogée à chaque lecture, rien n'est gardé (lot 213).
export function creerFournisseurDeDroits({ appelerServeur: appeler, compteCourant }) {
  return async () => {
    try {
      const reponse = await appeler('profil');
      if (!reponse.ok) return { ...AUCUN_DROIT };
      if (reponse.idCompte !== compteCourant()) {
        console.error('profil : le compte de la réponse n\'est pas celui de la session');
        return { ...AUCUN_DROIT };
      }
      return reponse.droits;
    } catch {
      return { ...AUCUN_DROIT };
    }
  };
}

// Second temps : l'effacement des lignes `local` d'abord, puis tous les démarrages dans l'ordre, puis la suite (mode test, navigation).
export function creerSecondTemps({ demarrages, lancer, effacerLesLignesLocales: effacer, brancherLesDroits, suite }) {
  let lance = false;
  return function lancerLeSecondTemps() {
    if (lance) return;
    lance = true;
    effacer();
    brancherLesDroits();
    demarrages.forEach(lancer);
    suite();
  };
}

function dependancesReelles() {
  const preferences = creerDepotDesPreferences();
  return {
    session: sessionReelle,
    appelerCarnetRea,
    appelerServeur,
    preferences,
    depots: { progression: creerDepotIndexedDB(), reprise: creerDepotDeReprise(), bestiaire: creerDepotDuBestiaire() },
    partieEnCours,
    pauseDuVerrou,
    recharger: () => location.reload(),
    ouvrirDialogue,
    annoncer,
    ajouterLigneProfil,
    rafraichirProfil,
    maintenant: () => Date.now(),
    ecrans: creerEcransDuCompte(),
    arrivee: null, // lot 312 : demarrerArrivee, fourni par client/demarrage.js
    accueilTermine: undefined, // le module de l'accueil touche la page dès son import : chargé seulement si le test ne fournit pas le sien
    cible: typeof document === 'undefined' ? null : document,
    fenetre: typeof window === 'undefined' ? null : window,
  };
}

// Rend { lancerLeSecondTemps } ; `secondTemps` est la fonction de client/demarrage.js qui lance le reste de l'appli.
export function demarrerCompte({ secondTemps, ...dependances } = {}) {
  const d = { ...dependancesReelles(), ...dependances };
  const { session, ecrans } = d;
  const accueil = () => d.accueilTermine ?? import('../coquille/accueil.js').then((m) => m.accueilTermine);
  const rechargement = creerRechargement({ partieEnCours: d.partieEnCours, recharger: d.recharger, ...(d.planifier ? { planifier: d.planifier, annuler: d.annuler } : {}) });
  let secondTempsLance = false;
  let arriveeEnCours = false;
  let arrivee = null; // { arriveePrete, ajouterLignes }
  let arriveeFaite = Promise.resolve();
  const attentesDuVerrou = [];
  let compteCreeFerme = Promise.resolve();
  let fermerCompteCree = () => {};

  definirFournisseurDeSession(() => session.sessionCourante()?.jeton ?? null);
  definirSurSessionInvalide(() => session.perdreLaSession());

  const maintien = creerMaintien({
    session,
    appelerCarnetRea: d.appelerCarnetRea,
    lirePreference: (cle) => d.preferences.lire(cle),
    ecrirePreference: (ligne) => d.preferences.ecrire(ligne),
    maintenant: d.maintenant,
  });

  const verrou = creerVerrou({
    session,
    ouvrirDialogue: d.ouvrirDialogue,
    annoncer: d.annoncer,
    ecran: {
      afficherLeVerrou: () => {
        // La partie en cours reste en pause tant que le verrou est affiché.
        d.pauseDuVerrou.definir(true);
        Promise.resolve(accueil()).then(() => {
          const courante = session.sessionCourante();
          if (!courante || !verrou.verrouAffiche()) return;
          ecrans.afficherVerrou({ compte: courante.compte, tenter: verrou.tenter, surMotDePasse: () => session.deconnecter() });
        });
      },
      retirerLeVerrou: () => {
        ecrans.retirer();
        d.pauseDuVerrou.definir(false);
        attentesDuVerrou.splice(0).forEach((suite) => suite());
      },
    },
  });

  function afficherProvisoire() {
    ecrans.afficherProvisoire({
      surEnregistrer: async (ancien, nouveau) => {
        await session.changerMotDePasse(ancien, nouveau);
        ecrans.retirer();
      },
      surDeconnexion: () => session.deconnecter(),
    });
  }

  // Inscription autonome (lot 304) : le même calque, ouvert par le lien de la connexion ; le retour rouvre la connexion.
  function afficherInscription() {
    ecrans.afficherInscription({
      lireReglages: () => session.lireReglagesPublics(),
      surInscription: async (champs, specialites) => {
        await session.inscrire(champs, specialites);
        ecrans.retirer();
      },
      surRetour: () => afficherConnexion(),
    });
  }

  // Dialogue « Compte créé » ; le verrou n'est proposé qu'après sa fermeture, jamais deux dialogues ensemble. Une seule action, sans bouton secondaire ni fermeture par le voile.
  function ouvrirCompteCree() {
    const courante = session.sessionCourante();
    let suite = false;
    const continuer = () => {
      if (suite) return;
      suite = true;
      fermerCompteCree();
      arriveeFaite.then(() => verrou.proposer());
    };
    d.ouvrirDialogue({
      titre: TEXTES_DU_COMPTE.titreCompteCree,
      texte: texteCompteCree({ username: courante?.compte.identifiant ?? '' }),
      action: { libelle: TEXTES_DU_COMPTE.boutonContinuer, surAppui: continuer },
      sansSecondaire: true,
    });
  }

  async function afficherConnexion() {
    let message = session.messageDePerte();
    try {
      const ligne = await d.preferences.lire(CLE_SESSION_EXPIREE);
      if (ligne && ligne.actif === true) {
        message = TEXTES_DU_COMPTE.sessionExpiree;
        await d.preferences.ecrire({ cle: CLE_SESSION_EXPIREE, actif: false });
      }
    } catch {
      // le message n'est qu'un confort : sans lui, la connexion s'affiche quand même
    }
    session.effacerLeMessage();
    await accueil();
    ecrans.afficherConnexion({
      message,
      surInscription: afficherInscription,
      surConnexion: async (identifiant, motDePasse) => {
        await session.connecter(identifiant, motDePasse);
        if (session.motDePasseProvisoire()) afficherProvisoire();
        else ecrans.retirer();
      },
    });
  }

  // Profil : « Compte » en tête, « verrou » à l'ordre 50 (seulement là où le téléphone sait déverrouiller).
  function ajouterLesLignesDeProfil() {
    d.ajouterLigneProfil({
      id: 'compte',
      ordre: ORDRE_LIGNE_COMPTE,
      lire: () => {
        const courante = session.sessionCourante();
        if (!courante) return null;
        return ligneDuCompte(courante.compte, () => d.ouvrirDialogue({
          titre: TEXTES_DU_COMPTE.titreDeconnexion,
          texte: texteDeLaDeconnexion(desReponsesAttendent()),
          action: { libelle: TEXTES_DU_COMPTE.boutonDeconnexion, surAppui: () => session.deconnecter() },
        }));
      },
    });
    let disponible = false;
    Promise.resolve(verrou.disponible()).then((oui) => {
      disponible = oui === true;
      if (disponible) d.rafraichirProfil();
    });
    d.ajouterLigneProfil({
      id: 'verrou',
      ordre: ORDRE_LIGNE_VERROU,
      lire: () => ligneDuVerrou({ disponible, active: verrou.actif() }, async () => {
        if (verrou.actif()) verrou.desactiver();
        else await verrou.activer();
        d.rafraichirProfil();
      }),
    });
  }

  // Verrou et maintien sur la page : retour au premier plan, départ en arrière-plan, une minute de garde.
  function surveillerLaPage() {
    if (!d.cible || !d.fenetre) return;
    d.cible.addEventListener('visibilitychange', () => {
      verrou.surVisibilite(d.cible.visibilityState);
      if (d.cible.visibilityState === 'visible') maintien.peutEtreMaintenant();
    });
    d.fenetre.addEventListener('pagehide', () => verrou.garder());
    setInterval(() => {
      if (d.cible.visibilityState === 'visible') verrou.garder();
    }, verrou.INTERVALLE_DE_GARDE_MS);
  }

  function lancerLeSecondTemps() {
    if (secondTempsLance) return;
    secondTempsLance = true;
    secondTemps();
    ajouterLesLignesDeProfil();
    arrivee?.ajouterLignes({ ajouterLigneProfil: d.ajouterLigneProfil, rafraichirProfil: d.rafraichirProfil });
    surveillerLaPage();
    maintien.peutEtreMaintenant();
  }

  // Lot 312 : rien de l'arrivée ne s'affiche sur le verrou, sur « Compte créé » ou avant la fin de l'accueil.
  async function attendreLibre() {
    await accueil();
    await compteCreeFerme;
    while (verrou.verrouAffiche()) await new Promise((suite) => attentesDuVerrou.push(suite));
  }

  async function faireLArrivee() {
    // Une connexion retire son écran juste après avoir rendu la session prête : l'arrivée passe après.
    await new Promise((suite) => setTimeout(suite, 0));
    arriveeEnCours = true;
    arrivee = d.arrivee({
      calque: ecrans,
      attendreLibre,
      recharger: () => rechargement.demander(),
      deconnecter: () => session.deconnecter(),
      rafraichirProfil: d.rafraichirProfil,
    });
    await arrivee.arriveePrete();
    arriveeEnCours = false;
  }

  // Une fois l'arrivée commencée ou le second temps lancé, tout changement de compte recharge la page hors partie.
  const surChangement = (perte) => async () => {
    if (!secondTempsLance && !arriveeEnCours) return false;
    if (perte && session.messageDePerte() !== '') {
      try {
        await d.preferences.ecrire({ cle: CLE_SESSION_EXPIREE, actif: true });
      } catch {
        // la page recharge quand même
      }
    }
    rechargement.demander();
    return true;
  };

  session.evenements.addEventListener('deconnexion', async () => {
    if (await surChangement(true)()) return;
    afficherConnexion();
  });
  session.evenements.addEventListener('session-change', async () => {
    if (await surChangement(false)()) return;
    if (session.sessionCourante()) ecrans.retirer();
    else afficherConnexion();
  });
  session.evenements.addEventListener('connexion', (evenement) => {
    if (secondTempsLance) {
      rechargement.demander();
      return;
    }
    // Première connexion : le verrou est proposé une fois l'écran de connexion fermé et la session prête ; après une inscription, une fois le dialogue « Compte créé » fermé.
    const inscription = evenement?.detail?.inscription === true;
    // Posé tout de suite : l'arrivée attend la fermeture de « Compte créé ».
    if (inscription) compteCreeFerme = new Promise((suite) => { fermerCompteCree = suite; });
    session.sessionPrete().then(() => setTimeout(() => {
      if (inscription) ouvrirCompteCree();
      else arriveeFaite.then(() => verrou.proposer());
    }, 0));
  });

  session.restaurer();
  if (!session.sessionCourante()) afficherConnexion();
  else verrou.verifier();
  // Sans arrivée (tests et pages des lots 303 et 304), le second temps suit la session prête.
  if (d.arrivee) {
    arriveeFaite = session.sessionPrete().then(faireLArrivee);
    arriveeFaite.then(lancerLeSecondTemps).catch((erreur) => console.error(erreur));
  } else session.sessionPrete().then(lancerLeSecondTemps);

  return { lancerLeSecondTemps, verrou, maintien };
}

export function brancherLesDroits() {
  definirFournisseurDeDroits(creerFournisseurDeDroits({ appelerServeur, compteCourant: sessionReelle.compteCourant }));
}
export function effacerLesLignesLocalesReelles() {
  return effacerLesLignesLocales({ progression: creerDepotIndexedDB(), reprise: creerDepotDeReprise(), bestiaire: creerDepotDuBestiaire() });
}
