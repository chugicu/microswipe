// Provisoire, phase 2 : pas de serveur. Le lot 303 remplace le fournisseur de droits par l'action profil ; le lot 307 remplace le chargeur par le paquet servi par le serveur. Ce fichier est alors supprimé.
// En phase 2, le dépôt ne contient que des données fictives : ce droit n'ouvre l'accès à aucun contenu réel.
import { paquetAdminFictif } from '../donnees-fictives/paquets-fictifs.js';
import { definirChargeurDuPaquetAdmin, definirFournisseurDeDroits } from './acces.js';
import { droitProvisoire } from './regles.js';

export { CHEMIN_PUBLIC, ORIGINE_PUBLIQUE } from './regles.js';

export function brancherAccesProvisoire() {
  definirFournisseurDeDroits(() => Promise.resolve(droitProvisoire(location)));
  definirChargeurDuPaquetAdmin(() => Promise.resolve(paquetAdminFictif()));
}
