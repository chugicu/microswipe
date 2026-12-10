// Dépôt de la reprise sur la base `microbio` (lot 209 § 6.5) : une ligne par compte dans le magasin `reprise`.
import { ouvrirBaseDuJeu } from '../stockage/base-locale.js';

const MAGASIN = 'reprise';

export function creerDepotDeReprise({ obtenirBase = ouvrirBaseDuJeu } = {}) {
  return {
    async lire(compte) {
      const base = await obtenirBase();
      return (await base.lire(MAGASIN, compte)) ?? null;
    },
    async ecrire(enregistrement) {
      const base = await obtenirBase();
      await base.ecrire(MAGASIN, enregistrement);
    },
    async effacer(compte) {
      const base = await obtenirBase();
      await base.supprimer(MAGASIN, compte);
    },
  };
}
