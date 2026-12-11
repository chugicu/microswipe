// Provisoire, phase 2 : pas de serveur. Le lot 303 remplace le fournisseur de droits par l'action profil ; le lot 307 remplace le chargeur par le paquet servi par le serveur. Ce fichier est alors supprimé.
// En phase 2, le dépôt ne contient que des données fictives ; servi localement, le paquet « admin » peut venir des paquets locaux de l'auteur (lot 214), jamais versionnés.
import { chargerPaquetsLocaux, chargeurDuPaquetAdmin } from '../contenu/source-locale.js';
import { paquetAdminFictif } from '../donnees-fictives/paquets-fictifs.js';
import { definirChargeurDuPaquetAdmin, definirFournisseurDeDroits } from './acces.js';
import { droitProvisoire } from './regles.js';

export { CHEMIN_PUBLIC, ORIGINE_PUBLIQUE } from './regles.js';

export function brancherAccesProvisoire() {
  definirFournisseurDeDroits(() => Promise.resolve(droitProvisoire(location)));
  definirChargeurDuPaquetAdmin(chargeurDuPaquetAdmin({ chargerLocaux: chargerPaquetsLocaux, paquetAdminFictif }));
}
