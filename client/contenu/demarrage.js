// Démarrage du contenu : crée l'unique chargeur de l'appli, choisit la source (serveur, ou jeu fictif en local), branche les déclencheurs, le logo et la proposition de rechargement.
import { definirFournisseurDuLogo } from '../coquille/accueil.js';
import { logoActive } from '../coquille/regles.js';
import { compteCourant } from '../compte/session.js';
import { appelerServeur } from '../reseau/appel-serveur.js';
import { definirChargeurDuPaquetAdmin } from '../mode-test/acces.js';
import { ouvrirBaseDuJeu } from '../stockage/base-locale.js';
import { creerChargeurDeContenu } from './chargeur.js';
import { creerDeclencheurs } from './declencheurs.js';
import { creerChargeurDuPaquetAdmin, verifierLeDroitDuPaquetAdmin } from './paquet-admin.js';
import { gardeDeRechargement, propositionDeRechargement, surLiberation } from './rechargement.js';
import { origineDeLaSource } from './regles-source.js';
import { creerSourceServeur } from './source-serveur.js';
import { sourceFictive } from './source-fictive.js';

const MAGASINS_DE_DONNEES_DE_JEU = Object.freeze(['progression', 'reprise', 'bestiaire', 'bestiaire-niveaux']);

// Toutes les lignes, tous comptes confondus ; ni « preferences » ni « contenu » (lot-307.md § 6.5).
export async function effacerLesDonneesDeJeu(obtenirBase) {
  const base = await obtenirBase();
  for (const magasin of MAGASINS_DE_DONNEES_DE_JEU) await base.vider(magasin);
}

let chargeur = null;
let declencheurs = null;
let origine = null;

function dependancesReelles() {
  return {
    emplacement: globalThis.location,
    obtenirBase: ouvrirBaseDuJeu,
    appelerServeur,
    compteCourant,
    maintenant: () => Date.now(),
    recharger: () => location.reload(),
    ecouterPremierPlan: (fn) => {
      const ecoute = () => {
        if (document.visibilityState === 'visible') fn();
      };
      document.addEventListener('visibilitychange', ecoute);
      return () => document.removeEventListener('visibilitychange', ecoute);
    },
    ecouterEnLigne: (fn) => {
      window.addEventListener('online', fn);
      return () => window.removeEventListener('online', fn);
    },
  };
}

// Les dépendances ne servent qu'aux tests ; l'appli appelle demarrerContenu() sans argument.
export function demarrerContenu(dependances = {}) {
  if (chargeur) return chargeur;
  const d = { ...dependancesReelles(), ...dependances };
  origine = origineDeLaSource(d.emplacement);
  chargeur = creerChargeurDeContenu({
    obtenirBase: d.obtenirBase,
    source: origine === 'fictif' ? sourceFictive : creerSourceServeur({ appelerServeur: d.appelerServeur }),
    maintenant: () => new Date().toISOString(),
    origine,
    compteCourant: d.compteCourant,
    peutRemplacer: () => gardeDeRechargement(),
    effacerLesDonneesDeJeu: () => effacerLesDonneesDeJeu(d.obtenirBase),
    recharger: d.recharger,
  });
  // Le logo suit le paquet rangé, pas celui qui arrive pendant l'ouverture.
  definirFournisseurDuLogo(() =>
    chargeur.pret.then(() => logoActive(chargeur.lirePaquet('internes')?.reglages))
  );
  chargeur.evenements.addEventListener('base-perimee', () => propositionDeRechargement().signaler());
  // Un paquet reçu pendant une partie s'applique quand l'interne quitte l'écran de fin.
  surLiberation(() => chargeur.reprendre());
  definirChargeurDuPaquetAdmin(creerChargeurDuPaquetAdmin({ chargeur }));
  declencheurs = creerDeclencheurs({
    chargeur,
    maintenant: d.maintenant,
    ecouterPremierPlan: d.ecouterPremierPlan,
    ecouterEnLigne: d.ecouterEnLigne,
  });
  declencheurs.demander('demarrage')?.catch((erreur) => console.error(erreur));
  if (origine === 'serveur') {
    verifierLeDroitDuPaquetAdmin({ chargeur, appelerServeur: d.appelerServeur, compteCourant: d.compteCourant }).catch((erreur) => console.error(erreur));
  }
  return chargeur;
}

export function contenuDuJeu() {
  return chargeur;
}

// Pour le lot 309 : demande immédiate, quel que soit le délai depuis le dernier essai ; null avant demarrerContenu.
export function demanderRechargementDuContenu() {
  return declencheurs ? declencheurs.demander('demande') : null;
}

export function origineDuContenu() {
  return origine;
}

// Pour le message de la carte : « Réessayer ».
export function reessayerLeContenu() {
  return declencheurs ? declencheurs.demander('reessayer') : null;
}

// Pour les tests : oublie le chargeur (jamais appelé par l'appli).
export function oublierLeContenuPourLesTests() {
  if (declencheurs) declencheurs.arreter();
  chargeur = null;
  declencheurs = null;
  origine = null;
}
