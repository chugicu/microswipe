// Règles pures de la session : lecture seule du fichier de comptes de Carnet Réa, décision et déroulé de la vérification (lot-302.md § 6.2 et § 6.4).

const JETON_LONGUEUR_MIN = 40;
const JETON_LONGUEUR_MAX = 200;
const SESSION_JOURS_PAR_DEFAUT = 14;
const MS_PAR_JOUR = 86400000;
const DUREE_CACHE_SESSION_S = 300;

function jetonBienForme(jeton) {
  return typeof jeton === 'string' && jeton.length >= JETON_LONGUEUR_MIN && jeton.length <= JETON_LONGUEUR_MAX;
}

// Mêmes règles que Carnet Réa pour lire un booléen de cellule.
function versBooleenCarnetRea(valeur) {
  if (valeur === true || valeur === 1 || valeur === '1') return true;
  return String(valeur).toLowerCase() === 'true';
}

function lireSessionJours(ligneSecurite) {
  if (!ligneSecurite || !ligneSecurite.valeurs) return SESSION_JOURS_PAR_DEFAUT;
  if (versBooleenCarnetRea(ligneSecurite.valeurs.del)) return SESSION_JOURS_PAR_DEFAUT;
  try {
    const jours = JSON.parse(String(ligneSecurite.valeurs.valeur)).sessionJours;
    if (typeof jours === 'number' && Number.isFinite(jours) && jours > 0) return jours;
  } catch (erreur) {
    // JSON illisible : durée par défaut.
  }
  return SESSION_JOURS_PAR_DEFAUT;
}

// La dernière ligne de même id décide ; une ligne sans id est ignorée.
function trouverCompte(lignesUtilisateurs, uid) {
  let trouve = null;
  lignesUtilisateurs.forEach((ligne) => {
    const id = String(ligne.valeurs.id);
    if (id !== '' && id === uid) trouve = ligne;
  });
  return trouve;
}

function deciderSession(donnees) {
  const { ligneSession, lignesUtilisateurs, ligneSecurite, maintenantMs } = donnees;
  if (ligneSession === null || ligneSession === undefined) throw creerErreur('session_invalide');
  const uid = String(ligneSession.valeurs['uid']);
  if (uid === '') throw creerErreur('session_invalide');
  const derniere = Number(ligneSession.valeurs['dernière activité']);
  if (!Number.isFinite(derniere)) throw creerErreur('session_invalide');
  if (derniere + lireSessionJours(ligneSecurite) * MS_PAR_JOUR < maintenantMs) throw creerErreur('session_invalide');
  const compte = trouverCompte(lignesUtilisateurs, uid);
  if (compte === null) throw creerErreur('session_invalide');
  if (versBooleenCarnetRea(compte.valeurs.del)) throw creerErreur('session_invalide');
  if (!versBooleenCarnetRea(compte.valeurs.actif)) throw creerErreur('session_invalide');
  if (versBooleenCarnetRea(compte.valeurs.anon)) throw creerErreur('session_invalide');
  return uid;
}

function cleDeCacheSession(empreinte) {
  return 'session:' + empreinte;
}

// Déroulé du § 6.4 ; `session.js` lui passe les vraies dépendances. Le jeton n'est jamais écrit : seule son empreinte sert de clé.
function verifierSessionAvec(jeton, dependances) {
  if (!jetonBienForme(jeton)) throw creerErreur('session_invalide');
  const empreinte = dependances.empreinteDuJeton(jeton);
  const memoire = dependances.memoire;
  if (Object.prototype.hasOwnProperty.call(memoire, empreinte)) return memoire[empreinte];

  let enCache = null;
  try {
    enCache = dependances.lireCache(cleDeCacheSession(empreinte));
  } catch (erreur) {
    enCache = null;
  }
  if (typeof enCache === 'string' && enCache !== '') {
    memoire[empreinte] = enCache;
    return enCache;
  }

  const idCarnetRea = dependances.lirePropriete('ID_CARNET_REA');
  if (typeof idCarnetRea !== 'string' || idCarnetRea === '') throw creerErreur('configuration_invalide');

  let ligneSession;
  let lignesUtilisateurs = [];
  let ligneSecurite = null;
  try {
    if (!dependances.ongletExiste(idCarnetRea, 'Sessions')) throw creerErreur('session_invalide');
    ligneSession = dependances.trouverLigne(idCarnetRea, 'Sessions', 'jeton (empreinte)', empreinte);
    if (ligneSession === null) throw creerErreur('session_invalide');
    lignesUtilisateurs = dependances.lireColonnes(idCarnetRea, 'Utilisateurs', ['id', 'del', 'actif', 'anon']);
    ligneSecurite = dependances.trouverLigne(idCarnetRea, 'Config', 'id', 'securite');
  } catch (erreur) {
    if (codeDeLErreur(erreur) === 'session_invalide') throw erreur;
    dependances.journaliserErreur('verifierSession', erreur);
    throw creerErreur('comptes_indisponibles');
  }

  const idCompte = deciderSession({
    ligneSession,
    lignesUtilisateurs,
    ligneSecurite,
    maintenantMs: Date.parse(dependances.maintenant()),
  });
  try {
    dependances.ecrireCache(cleDeCacheSession(empreinte), idCompte, DUREE_CACHE_SESSION_S);
  } catch (erreur) {
    // Un cache indisponible ne refuse pas une session valide.
  }
  memoire[empreinte] = idCompte;
  return idCompte;
}

if (typeof module !== 'undefined') {
  module.exports = {
    JETON_LONGUEUR_MIN,
    JETON_LONGUEUR_MAX,
    SESSION_JOURS_PAR_DEFAUT,
    MS_PAR_JOUR,
    DUREE_CACHE_SESSION_S,
    jetonBienForme,
    versBooleenCarnetRea,
    lireSessionJours,
    trouverCompte,
    deciderSession,
    cleDeCacheSession,
    verifierSessionAvec,
  };
}
