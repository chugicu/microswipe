// Source du contenu depuis le serveur Microbio : seul fichier qui demande l'action « contenu » (lot-307.md § 6.3).
import { DELAI_CONTENU_MS } from './regles-source.js';

// Rend la réponse du serveur telle quelle ; un rejet du module d'appel est propagé (le chargeur en fait « source_indisponible »).
export function creerSourceServeur({ appelerServeur }) {
  return (type, versionLocale) => appelerServeur('contenu', { paquet: type, versionLocale }, { delaiMaxMs: DELAI_CONTENU_MS });
}
