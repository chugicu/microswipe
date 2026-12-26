// Démarrage du pré-test et du post-test (lot-313.md § 6.11) : assemble les vraies dépendances et la ligne de Profil.
import { carteAuRepos } from '../carte/animations.js';
import { compteCourant, deconnecter } from '../compte/session.js';
import { contenuDuJeu, origineDuContenu } from '../contenu/demarrage.js';
import { indexEnCours } from '../contenu/index-en-cours.js';
import { pileDeRetour } from '../design/retour.js';
import { ajouterLigneProfil, rafraichirProfil } from '../ecrans/profil.js';
import { pauseDuVerrou } from '../jeu/ecran/ecran-de-jeu.js';
import { ouvrirUnDeroule, partieEnCours } from '../jeu/ecran/lancement.js';
import { registreDesMecaniques } from '../jeu/ecran/mecaniques.js';
import { preparerNiveauPourLeJeu } from '../jeu/ecran/regles-ecran.js';
import { genererIdPartie } from '../jeu/moteur/partie.js';
import { appelerServeur } from '../reseau/appel-serveur.js';
import { demarrerSynchronisation } from '../sync/declencheurs.js';
import { creerDepotDesPreferences } from '../vibration/depot-indexeddb.js';
import { reglerLEvaluation } from './attente.js';
import { creerEvaluation } from './evaluation.js';
import { creerPagesDeLEvaluation } from './pages.js';

const OCTETS_D_IDENTIFIANT = 9;

let instance = null;

export function demarrerEvaluation() {
  if (instance !== null) return instance;
  const depot = creerDepotDesPreferences();
  const synchroniseur = demarrerSynchronisation();
  instance = creerEvaluation({
    appelerServeur,
    compteCourant,
    deconnecter,
    origineDuContenu,
    lirePreference: (cle) => depot.lire(cle),
    ecrirePreference: (ligne) => depot.ecrire(ligne),
    pages: creerPagesDeLEvaluation(),
    regler: reglerLEvaluation,
    indexEnCours,
    chargerLeContenu: () => contenuDuJeu().charger('internes'),
    preparerNiveau: (index, idNiveau) => preparerNiveauPourLeJeu(index, idNiveau, registreDesMecaniques()),
    ouvrirUnDeroule,
    genererPartie: () => genererIdPartie(crypto.getRandomValues(new Uint8Array(OCTETS_D_IDENTIFIANT))),
    carteLibre: () => pileDeRetour().nombre() === 0 && !partieEnCours() && carteAuRepos() && !pauseDuVerrou.actif,
    synchroniser: synchroniseur ? (options) => synchroniseur.synchroniser(options).catch(() => console.error('evaluation : synchronisation')) : null,
    ajouterLigneProfil,
    rafraichirProfil,
    maintenant: () => Date.now(),
    dateIso: () => new Date().toISOString(),
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') instance.auPremierPlan();
  });
  // Une panne ici ne doit pas retenir la reprise indéfiniment.
  instance.demarrer().catch((erreur) => {
    console.error(erreur);
    reglerLEvaluation();
  });
  return instance;
}
