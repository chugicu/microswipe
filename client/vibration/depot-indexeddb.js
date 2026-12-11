// Dépôt des préférences du téléphone sur la base `microbio` (lot-215.md § 6.4) : une ligne par clé dans le magasin `preferences`.
import { ouvrirBaseDuJeu } from '../stockage/base-locale.js';

const MAGASIN = 'preferences';

export function creerDepotDesPreferences({ obtenirBase = ouvrirBaseDuJeu } = {}) {
  return {
    async lire(cle) {
      const base = await obtenirBase();
      return (await base.lire(MAGASIN, cle)) ?? undefined;
    },
    async ecrire(ligne) {
      const base = await obtenirBase();
      await base.ecrire(MAGASIN, ligne);
    },
  };
}
