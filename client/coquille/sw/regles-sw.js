// Règles pures du service worker (liste de la coquille, noms de caches, stratégie par requête) ; script classique, chargé par sw.js et par Node.

const PREFIXE_DES_CACHES = 'microbio-coquille-v';

// Pages de vérification du lot 108 : servies par le réseau, jamais rangées.
const DOSSIERS_HORS_COQUILLE = ['client/verifications/'];

// Tout fichier ajouté dans client/ s'ajoute ici (un test le vérifie).
const FICHIERS_DE_LA_COQUILLE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'client/version.js',
  'client/demarrage.js',
  'client/coquille/coquille.css',
  'client/coquille/accueil.js',
  'client/coquille/installation.js',
  'client/coquille/mise-a-jour.js',
  'client/coquille/orientation.js',
  'client/coquille/regles-orientation.js',
  'client/coquille/regles.js',
  'client/coquille/sw/regles-sw.js',
  'client/design/composants.css',
  'client/design/dialogue.js',
  'client/design/ecran-vide.js',
  'client/design/etoiles.js',
  'client/design/fiche.js',
  'client/design/icones.js',
  'client/design/invitation.js',
  'client/design/jetons.css',
  'client/design/lame.js',
  'client/design/matieres.js',
  'client/design/milieux.js',
  'client/design/mouvement.js',
  'client/design/piege-focus.js',
  'client/design/polices.css',
  'client/design/regles-dialogue.js',
  'client/design/regles-fiche.js',
  'client/design/regles-sequence.js',
  'client/design/ressort.js',
  'client/design/retour.js',
  'client/design/scotch.js',
  'client/design/sequence.js',
  'client/carte/camera.js',
  'client/carte/carte.css',
  'client/carte/carte.js',
  'client/carte/dessin.js',
  'client/carte/gestes.js',
  'client/carte/regles-carte.js',
  'client/carte/regles-strie.js',
  'client/carte/source.js',
  'client/fiche/dessin-fiche.js',
  'client/fiche/fiche-du-niveau.js',
  'client/fiche/fiche.css',
  'client/fiche/gestes-mimes.js',
  'client/fiche/regles-fiche.js',
  'client/jeu/ecran/mecaniques.js',
  'client/jeu/ecran/regles-ecran.js',
  'client/jeu/ecran/lancement.js',
  'client/jeu/ecran/ecran-de-jeu.js',
  'client/jeu/ecran/ecran-de-jeu.css',
  'client/jeu/swipe/regles-swipe.js',
  'client/jeu/swipe/dessin-bacterie.js',
  'client/jeu/swipe/vue-swipe.js',
  'client/jeu/swipe/swipe.js',
  'client/jeu/swipe/swipe.css',
  'client/jeu/qcu/regles-qcu.js',
  'client/jeu/qcu/dessins-cartes.js',
  'client/jeu/qcu/choix-visuels.js',
  'client/jeu/qcu/vue-qcu.js',
  'client/jeu/qcu/geste-qcu.js',
  'client/jeu/qcu/qcu.js',
  'client/jeu/qcu/qcu.css',
  'client/jeu/qcm/regles-qcm.js',
  'client/jeu/qcm/vue-qcm.js',
  'client/jeu/qcm/qcm.js',
  'client/jeu/qcm/qcm.css',
  'client/jeu/tri/regles-tri.js',
  'client/jeu/tri/placement.js',
  'client/jeu/tri/aspects-tri.js',
  'client/jeu/tri/vue-tri.js',
  'client/jeu/tri/geste-tri.js',
  'client/jeu/tri/tri.js',
  'client/jeu/tri/tri.css',
  'client/jeu/fin/regles-fin.js',
  'client/jeu/fin/explication.js',
  'client/jeu/fin/re-test.js',
  'client/jeu/fin/ecran-de-fin.js',
  'client/jeu/fin/revue.js',
  'client/jeu/fin/invitation-fin.js',
  'client/jeu/fin/fin.js',
  'client/jeu/fin/fin.css',
  'client/design/medaillon.js',
  'client/design/regles-continuite.js',
  'client/design/tampon.js',
  'client/progression/regles-du-boss.js',
  'client/progression/regles.js',
  'client/progression/depot-indexeddb.js',
  'client/progression/suivi.js',
  'client/progression/demarrage.js',
  'client/reprise/regles.js',
  'client/reprise/depot-indexeddb.js',
  'client/reprise/suivi.js',
  'client/reprise/demarrage.js',
  'client/bestiaire/regles.js',
  'client/bestiaire/microscope.js',
  'client/bestiaire/depot-indexeddb.js',
  'client/bestiaire/suivi.js',
  'client/bestiaire/fioles.js',
  'client/bestiaire/etagere.js',
  'client/bestiaire/ecran-collection.js',
  'client/bestiaire/fiche-espece.js',
  'client/bestiaire/bestiaire.css',
  'client/bestiaire/demarrage.js',
  'client/revelation/regles.js',
  'client/revelation/feuille-nuance.js',
  'client/revelation/revelation.css',
  'client/revelation/demarrage.js',
  'client/carte/regles-animations.js',
  'client/carte/animations.js',
  'client/carte/animations.css',
  'client/vibration/regles.js',
  'client/vibration/depot-indexeddb.js',
  'client/vibration/vibration.js',
  'client/vibration/demarrage.js',
  'client/mode-test/regles.js',
  'client/mode-test/acces.js',
  'client/mode-test/acces-provisoire.js',
  'client/mode-test/mode-test.js',
  'client/mode-test/banniere.js',
  'client/mode-test/ecran-admin.js',
  'client/mode-test/demarrage.js',
  'client/mode-test/mode-test.css',
  'client/contenu/index-en-cours.js',
  'client/design/annonce.js',
  'client/design/objets.js',
  'client/design/pastille-etat.js',
  'client/navigation/barres.js',
  'client/navigation/demarrage.js',
  'client/navigation/fond.js',
  'client/navigation/navigation.css',
  'client/navigation/regles.js',
  'client/navigation/routeur.js',
  'client/ecrans/carte.js',
  'client/ecrans/collection.js',
  'client/ecrans/modes.js',
  'client/ecrans/profil.js',
  'client/contenu/chargeur.js',
  'client/contenu/demarrage.js',
  'client/contenu/dialogue-rechargement.js',
  'client/contenu/forme-du-paquet.js',
  'client/contenu/rechargement.js',
  'client/contenu/regles.js',
  'client/contenu/source-fictive.js',
  'client/contenu/regles-source-locale.js',
  'client/contenu/source-locale.js',
  'client/jeu/moteur/conduite.js',
  'client/jeu/moteur/constantes.js',
  'client/jeu/moteur/evenements.js',
  'client/jeu/moteur/lecture.js',
  'client/jeu/moteur/niveau.js',
  'client/jeu/moteur/partie.js',
  'client/jeu/moteur/reponses.js',
  'client/donnees-fictives/lignes-fictives.js',
  'client/donnees-fictives/paquets-fictifs.js',
  'client/stockage/base-locale.js',
  'client/stockage/migrations.js',
  'client/stockage/regles.js',
  'client/polices/OFL-bricolage-grotesque.txt',
  'client/polices/OFL-caveat.txt',
  'client/polices/OFL-inter.txt',
  'client/polices/bricolage-grotesque-latin-ext.woff2',
  'client/polices/bricolage-grotesque-latin.woff2',
  'client/polices/caveat-latin-ext.woff2',
  'client/polices/caveat-latin.woff2',
  'client/polices/inter-latin-ext.woff2',
  'client/polices/inter-latin.woff2',
  'client/images/icone-192.png',
  'client/images/icone-512.png',
  'client/images/icone-apple-180.png',
  'client/images/logo-android.png',
  'client/images/logo-ios.png',
];

function nomDuCache(version) {
  return PREFIXE_DES_CACHES + version;
}

// Seuls les noms à préfixe microbio-coquille-v sont rendus : les caches des autres applis du domaine ne se touchent pas.
function cachesASupprimer(noms, version) {
  const courant = nomDuCache(version);
  return noms.filter((nom) => nom.startsWith(PREFIXE_DES_CACHES) && nom !== courant);
}

// requete : { methode, url, mode } ; portee : adresse de la portée du service worker.
// Rend 'page', 'coquille', 'reseau' ou 'ignorer'.
function strategiePour(requete, portee, fichiers) {
  if (requete.methode !== 'GET') return 'ignorer';
  let adresse;
  let racine;
  try {
    adresse = new URL(requete.url);
    racine = new URL(portee);
  } catch (erreur) {
    return 'ignorer';
  }
  if (adresse.origin !== racine.origin || !adresse.pathname.startsWith(racine.pathname)) return 'ignorer';
  if (requete.mode === 'navigate') return 'page';
  // new URL() a déjà retiré ?… et #… du chemin.
  const relatif = adresse.pathname.slice(racine.pathname.length) || './';
  return fichiers.includes(relatif) ? 'coquille' : 'reseau';
}

if (typeof module !== 'undefined') {
  module.exports = {
    PREFIXE_DES_CACHES,
    DOSSIERS_HORS_COQUILLE,
    FICHIERS_DE_LA_COQUILLE,
    nomDuCache,
    cachesASupprimer,
    strategiePour,
  };
}
