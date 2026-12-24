// Démarrage de la synchronisation : assemble les vraies dépendances, branche les déclencheurs et la ligne de Profil (lot-309.md § 6.6, § 6.8, § 6.9).
import { definirReponsesEnAttente } from '../compte/demarrage.js';
import * as sessionReelle from '../compte/session.js';
import { contenuDuJeu, demanderRechargementDuContenu, origineDuContenu } from '../contenu/demarrage.js';
import { ajouterLigneProfil, rafraichirProfil } from '../ecrans/profil.js';
import { evenementsDuJeu } from '../jeu/ecran/ecran-de-jeu.js';
import { emetteurDuJeu } from '../jeu/moteur/evenements.js';
import { appelerServeur } from '../reseau/appel-serveur.js';
import { NOM_VERROU_ONGLETS } from './constantes.js';
import { creerDepotDeSynchronisation } from './depot-indexeddb.js';
import { texteFileEnAttente } from './logique.js';
import { creerSynchroniseur } from './synchroniseur.js';

const ORDRE_LIGNE_FILE = 20;
const MS_PAR_SECONDE = 1000;
// Texte validé par l'auteur le 24 décembre 2026 (§ 6.8).
const TEXTE_STOCKAGE_EN_PANNE = 'Stockage indisponible : tes réponses ne sont pas enregistrées sur ce téléphone.';

let instance = null;

function dependancesReelles() {
  return {
    session: sessionReelle,
    emetteur: emetteurDuJeu,
    evenementsDuJeu,
    appelerServeur,
    depot: creerDepotDeSynchronisation(),
    origineDuContenu,
    versionContenuLocale: () => contenuDuJeu()?.versionContenuLocale() ?? 0,
    demanderRechargementDuContenu,
    ajouterLigneProfil,
    definirReponsesEnAttente,
    rafraichirProfil,
    navigateur: globalThis.navigator,
    page: globalThis.document,
    fenetre: globalThis.window,
  };
}

// Demande une seule fois par ouverture que le navigateur ne purge pas les données ; la réponse est rangée, jamais affichée.
async function demanderLeStockagePersistant({ navigateur, depot }) {
  const stockage = navigateur.storage;
  if (typeof stockage?.persist !== 'function' || typeof stockage.persisted !== 'function') return;
  if (await stockage.persisted()) return;
  await depot.ecrireMeta('persistant', await stockage.persist());
}

// Rend le synchroniseur, ou `null` en jeu fictif : ses réponses ne vont jamais au journal du serveur (lot-307.md § 6.12).
export function demarrerSynchronisation(dependances = {}) {
  if (instance !== null) return instance;
  const d = { ...dependancesReelles(), ...dependances };
  if (d.origineDuContenu() === 'fictif') return null;

  const noter = (erreur) => console.error(erreur);
  // Le compte de cette page : une session perdue en pleine partie ne perd pas les réponses, et tout changement de compte recharge la page (lot 303).
  let compteDeLaPage = null;
  const compteCourant = () => {
    compteDeLaPage ??= d.session.compteCourant();
    return compteDeLaPage;
  };
  compteCourant();

  const visible = () => d.page.visibilityState !== 'hidden';
  let minuterie = null;
  const annuler = () => {
    clearTimeout(minuterie);
    minuterie = null;
  };

  const synchroniseur = creerSynchroniseur({
    depot: d.depot,
    appelerServeur: d.appelerServeur,
    sessionCourante: () => {
      const session = d.session.sessionCourante();
      return session && { jeton: session.jeton, idCompte: session.compte.id };
    },
    compteCourant,
    versionContenuLocale: d.versionContenuLocale,
    demanderRechargementDuContenu: () => {
      Promise.resolve(d.demanderRechargementDuContenu()).catch(noter);
    },
    // Déjà fait par le module d'appel (definirSurSessionInvalide, lot 303) : un second signal perdrait la session deux fois.
    signalerSessionInvalide: () => {},
    estEnLigne: () => d.navigateur.onLine,
    maintenant: () => new Date().toISOString(),
    // Aucune minuterie en arrière-plan : le retour au premier plan relance l'envoi.
    planifier: (fn, secondes) => {
      annuler();
      if (visible()) minuterie = setTimeout(fn, secondes * MS_PAR_SECONDE);
      return minuterie;
    },
    annuler,
    octetsAleatoires: (n) => crypto.getRandomValues(new Uint8Array(n)),
    avecVerrouOnglets: (fn) => (d.navigateur.locks ? d.navigateur.locks.request(NOM_VERROU_ONGLETS, fn) : fn()),
  });
  instance = synchroniseur;
  const envoyer = (options) => {
    synchroniseur.synchroniser(options).catch(noter);
  };

  let etat = { enAttente: 0, stockageEnPanne: false };
  const relireLaFile = () => {
    synchroniseur.etatDeLaFile().then((lu) => {
      etat = lu;
      d.rafraichirProfil();
    }).catch(noter);
  };
  // Stockage en panne : ces réponses ne survivront pas au rechargement, on ne promet pas leur envoi.
  d.definirReponsesEnAttente(() => etat.enAttente > 0 && !etat.stockageEnPanne);
  d.ajouterLigneProfil({
    id: 'reponses-en-attente',
    ordre: ORDRE_LIGNE_FILE,
    lire: () => {
      const texte = etat.stockageEnPanne ? TEXTE_STOCKAGE_EN_PANNE : texteFileEnAttente(etat.enAttente);
      return texte === '' ? null : { icone: 'envoi', texte };
    },
  });
  synchroniseur.evenements.addEventListener('file-changee', relireLaFile);
  synchroniseur.evenements.addEventListener('sync-terminee', relireLaFile);

  // Rien n'est rendu à l'émetteur : le jeu n'attend pas, et aucune erreur ne lui remonte.
  let reTestAEnvoyer = false;
  d.emetteur.abonnerAuxReponses((evenement) => {
    if (evenement.reTest === true && evenement.modeTest !== true) reTestAEnvoyer = true;
    synchroniseur.mettreEnFile(evenement).catch(noter);
  });
  // Les réponses du re-test arrivent après la fin de partie : elles partent quand son écran se ferme, terminé ou quitté (décision de l'auteur, 24 décembre 2026).
  d.evenementsDuJeu.addEventListener('partie-fermee', () => {
    if (!reTestAEnvoyer) return;
    reTestAEnvoyer = false;
    envoyer();
  });
  let persistanceDemandee = false;
  d.emetteur.abonnerAuxFinsDePartie((fin) => {
    if (fin.modeTest === true) return;
    envoyer();
    if (persistanceDemandee) return;
    persistanceDemandee = true;
    demanderLeStockagePersistant(d).catch(noter);
  });

  d.session.evenements.addEventListener('connexion', () => envoyer({ memeSiVide: true }));
  d.fenetre.addEventListener('online', () => envoyer());
  d.page.addEventListener('visibilitychange', () => {
    if (visible()) envoyer();
    else annuler();
  });

  synchroniseur.demarrer().catch(noter).then(() => {
    relireLaFile();
    envoyer({ memeSiVide: true });
  });
  return synchroniseur;
}

// Pour les tests : oublie l'instance (jamais appelé par l'appli).
export function oublierLaSynchronisationPourLesTests() {
  instance = null;
}
