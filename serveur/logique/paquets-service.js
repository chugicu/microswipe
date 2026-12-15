// Service de l'action `contenu` (lot-306.md § 6.7) : choisit entre « à jour », paquet déjà prêt et reconstruction ; fonctions pures, les accès Google arrivent par `dependances`.

const TYPES_DE_PAQUET = ['internes', 'admin'];
const ATTENTE_VERROU_PAQUETS_MS = 20000;
const NOMBRE_DE_DEFAUTS_JOURNALISES = 20;

function validerDemande(message) {
  const type = message && typeof message.paquet === 'string' ? message.paquet : null;
  if (type === null || !TYPES_DE_PAQUET.includes(type)) throw creerErreur('message_invalide');
  const brute = message.versionLocale;
  if (brute === undefined || brute === null) return { type, versionLocale: null };
  if (typeof brute !== 'number' || !Number.isInteger(brute) || brute < 0) throw creerErreur('message_invalide');
  return { type, versionLocale: brute };
}

// Rend deux textes JSON ; rien n'est écrit ici. `controle` est remplaçable pour les tests.
function preparerLesDeuxPaquets(contenu, versionContenu, genereLe, controle) {
  const controler = typeof controle === 'function' ? controle : controlerPaquetInternes;
  const internes = construirePaquet(contenu, 'internes', versionContenu, genereLe);
  const admin = construirePaquet(contenu, 'admin', versionContenu, genereLe);
  const defauts = controler(internes, contenu);
  if (Array.isArray(defauts) && defauts.length > 0) {
    const erreur = creerErreur('paquet_refuse');
    erreur.defauts = defauts.slice(0, NOMBRE_DE_DEFAUTS_JOURNALISES);
    throw erreur;
  }
  return { internes: JSON.stringify(internes), admin: JSON.stringify(admin) };
}

function reconstruireSiBesoin(dependances) {
  return dependances.sousVerrou(() => {
    const version = dependances.lireVersion();
    if (dependances.lireVersionDesPaquets() === version) return;
    try {
      const contenu = dependances.lireContenu();
      const textes = preparerLesDeuxPaquets(contenu, version, dependances.maintenant(), dependances.controlerPaquetInternes);
      dependances.ecrirePaquet('internes', textes.internes);
      dependances.ecrirePaquet('admin', textes.admin);
      dependances.ecrireVersionDesPaquets(version);
    } catch (erreur) {
      const defauts = erreur && Array.isArray(erreur.defauts) ? ' ' + JSON.stringify(erreur.defauts) : '';
      dependances.journaliserErreur('paquets:reconstruction' + defauts, erreur);
      throw erreur;
    }
  }, ATTENTE_VERROU_PAQUETS_MS);
}

function servirContenu(message, idCompte, dependances) {
  const demande = validerDemande(message);
  // Le droit se contrôle avant toute lecture du contenu ou d'un paquet.
  if (demande.type === 'admin') dependances.exigerDroit(idCompte, 'contenu');

  for (let tentative = 0; tentative < 2; tentative++) {
    const version = dependances.lireVersion();
    if (demande.versionLocale === version) return { ok: true, aJour: true, versionContenu: version };
    if (dependances.lireVersionDesPaquets() !== version) reconstruireSiBesoin(dependances);
    const paquet = JSON.parse(dependances.lirePaquet(demande.type));
    if (paquet && paquet.type === demande.type && paquet.versionContenu === version) {
      return { ok: true, aJour: false, versionContenu: version, paquet };
    }
  }
  throw creerErreur('occupe');
}

if (typeof module !== 'undefined') {
  module.exports = {
    TYPES_DE_PAQUET,
    ATTENTE_VERROU_PAQUETS_MS,
    validerDemande,
    preparerLesDeuxPaquets,
    servirContenu,
  };
}
