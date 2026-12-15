// Jeu fictif, servi seulement sur une adresse locale avec ?contenu=fictif (lot 307), pour les sessions de développement. Ne jamais l'utiliser ailleurs.
import { paquetAdminFictif, paquetInternesFictif } from '../donnees-fictives/paquets-fictifs.js';

const PAQUETS = Object.freeze({ internes: paquetInternesFictif, admin: paquetAdminFictif });

export function sourceFictive(type, versionLocale) {
  const fabrique = PAQUETS[type];
  if (!fabrique) return Promise.resolve({ ok: false, erreur: 'paquet_indisponible' });
  const paquet = fabrique();
  if (versionLocale === paquet.versionContenu) {
    return Promise.resolve({ ok: true, aJour: true, versionContenu: paquet.versionContenu });
  }
  return Promise.resolve({ ok: true, aJour: false, versionContenu: paquet.versionContenu, paquet });
}
