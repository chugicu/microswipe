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
    // Lot 303 : efface les lignes d'un compte (espèces puis niveaux joués), pour les lignes `local` du jeu fictif.
    async effacerDuCompte(compte) {
      const base = await obtenirBase();
      const lignes = await base.lireTout(MAGASIN, { prefixe: [compte] });
      if (lignes.length > 0) await base.supprimerPlusieurs(MAGASIN, lignes.map((l) => [l.compte, l.espece]));
      await base.supprimer(MAGASIN_DES_NIVEAUX, compte);
    },
    async ecrireNiveaux(ligne) {
      const base = await obtenirBase();
      await base.ecrire(MAGASIN_DES_NIVEAUX, ligne);
    },
  };
}
