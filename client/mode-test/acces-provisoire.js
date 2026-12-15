// Provisoire, phase 2 : le chargeur du paquet « admin ». Le lot 307 le remplace par le paquet servi par le serveur ; ce fichier est alors supprimé (le droit « contenu » vient de l'action profil depuis le lot 303).
// En phase 2, le dépôt ne contient que des données fictives ; servi localement, le paquet « admin » peut venir des paquets locaux de l'auteur (lot 214), jamais versionnés.
import { chargerPaquetsLocaux, chargeurDuPaquetAdmin } from '../contenu/source-locale.js';
import { paquetAdminFictif } from '../donnees-fictives/paquets-fictifs.js';
import { definirChargeurDuPaquetAdmin } from './acces.js';

export function brancherAccesProvisoire() {
  definirChargeurDuPaquetAdmin(chargeurDuPaquetAdmin({ chargerLocaux: chargerPaquetsLocaux, paquetAdminFictif }));
}
