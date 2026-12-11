// Bascule provisoire vers les paquets locaux de l'auteur (lot-214.md § 6.9) : règles pures. Supprimé par le lot 307 avec la source fictive.
// Aucun accès au DOM, à l'adresse courante ni au chargement de module : l'appelant fournit tout.

// Relatif à client/contenu/ ; ce dossier est exclu de git et n'est jamais dans la coquille.
export const CHEMIN_DES_PAQUETS_LOCAUX = '../../contenu-local/paquets-locaux.js';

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

export function doitChercherLesPaquetsLocaux(emplacement) {
  return estServiLocalement(emplacement) && !contenuFictifForce(emplacement);
}

export function paquetsLocauxValides(module, controlerForme) {
  const paquets = module && typeof module === 'object' ? module.PAQUETS_LOCAUX : undefined;
  if (!paquets || typeof paquets !== 'object') return null;
  const { internes, admin } = paquets;
  if (!internes || typeof internes !== 'object' || internes.type !== 'internes') return null;
  if (!admin || typeof admin !== 'object' || admin.type !== 'admin') return null;
  if (internes.versionContenu !== admin.versionContenu) return null;
  if (controlerForme(internes).length > 0 || controlerForme(admin).length > 0) return null;
  return { internes, admin };
}

// Même forme que la réponse de l'action contenu (lot-306.md § 6.1).
export function reponseDepuisPaquet(paquet, versionLocale) {
  if (versionLocale === paquet.versionContenu) return { ok: true, aJour: true, versionContenu: paquet.versionContenu };
  return { ok: true, aJour: false, versionContenu: paquet.versionContenu, paquet };
}
