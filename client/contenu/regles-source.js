// Règles pures du chargement du contenu depuis le serveur (lot 307) : origine de la source, moment des demandes, état du message sans contenu, textes.
// Aucun accès au DOM, à l'adresse courante, à l'horloge ni au chargement de module : l'appelant fournit tout.

export const ORIGINES = Object.freeze(['serveur', 'fictif']);
// Le serveur peut attendre son verrou 20 s puis reconstruire les paquets : le double du délai par défaut (lot-307.md, choix 5).
export const DELAI_CONTENU_MS = 60000;
export const INTERVALLE_MIN_CONTENU_MS = 900000;

const NOMS_LOCAUX = Object.freeze(['localhost', '127.0.0.1', '::1', '[::1]']);

function lireIpv4(nom) {
  const morceaux = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(nom);
  if (!morceaux) return null;
  const octets = morceaux.slice(1).map(Number);
  return octets.every((octet) => octet <= 255) ? octets : null;
}

export function estServiLocalement({ hostname } = {}) {
  const nom = String(hostname ?? '').toLowerCase();
  if (NOMS_LOCAUX.includes(nom)) return true;
  if (nom.endsWith('.local') && nom.length > '.local'.length) return true;
  const ip = lireIpv4(nom);
  if (!ip) return false;
  if (ip[0] === 10) return true;
  if (ip[0] === 172 && ip[1] >= 16 && ip[1] <= 31) return true;
  return ip[0] === 192 && ip[1] === 168;
}

export function contenuFictifForce({ search } = {}) {
  return new URLSearchParams(String(search ?? '')).get('contenu') === 'fictif';
}

// Le jeu fictif ne se sert qu'en local avec ?contenu=fictif ; partout ailleurs, GitHub Pages compris, le contenu vient du serveur.
export function origineDeLaSource(emplacement) {
  const lieu = emplacement ?? {};
  return estServiLocalement(lieu) && contenuFictifForce(lieu) ? 'fictif' : 'serveur';
}

export function doitRedemander({ raison, dernierEssaiMs, maintenantMs, dernierResultat }) {
  if (raison === 'demarrage' || raison === 'demande' || raison === 'reessayer') return true;
  if (raison === 'premier-plan') {
    return !dernierEssaiMs || maintenantMs - dernierEssaiMs >= INTERVALLE_MIN_CONTENU_MS;
  }
  if (raison === 'en-ligne') return dernierResultat?.motif === 'source_indisponible';
  return false;
}

// null : un paquet est là, rien à dire. Sinon la clé de TEXTES_DU_CONTENU.
export function etatDuMessage({ present, enCours, dernierResultat }) {
  if (present) return null;
  if (enCours || !dernierResultat) return 'chargement';
  return dernierResultat.motif === 'source_indisponible' ? 'reseau' : 'indisponible';
}

export const TEXTES_DU_CONTENU = Object.freeze({
  chargement: 'Chargement du contenu…',
  reseau: "Le contenu n'a pas pu être chargé. Vérifie ton réseau, puis réessaie.",
  indisponible: "Le contenu n'est pas disponible pour le moment. Réessaie plus tard.",
  boutonReessayer: 'Réessayer',
});
