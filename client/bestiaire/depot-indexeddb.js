// Dépôt du bestiaire sur la base `microbio` (lot-210.md § 6.10) : lignes des espèces débloquées et niveaux joués, par compte.
import { ouvrirBaseDuJeu } from '../stockage/base-locale.js';

const MAGASIN = 'bestiaire';
const MAGASIN_DES_NIVEAUX = 'bestiaire-niveaux';

export function creerDepotDuBestiaire({ obtenirBase = ouvrirBaseDuJeu } = {}) {
  return {
    async lireDuCompte(compte) {
      const base = await obtenirBase();
      return base.lireTout(MAGASIN, { prefixe: [compte] });
    },
    async ecrire(ligne) {
      const base = await obtenirBase();
      await base.ecrire(MAGASIN, ligne);
    },
    async lireNiveaux(compte) {
      const base = await obtenirBase();
      return (await base.lire(MAGASIN_DES_NIVEAUX, compte)) ?? null;
    },
    async ecrireNiveaux(ligne) {
      const base = await obtenirBase();
      await base.ecrire(MAGASIN_DES_NIVEAUX, ligne);
    },
  };
}
