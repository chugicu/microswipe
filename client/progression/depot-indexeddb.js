// Dépôt de la progression sur la base `microbio` (lot 208 § 6.2) : lecture, écriture et effacement des lignes d'un compte.
import { ouvrirBaseDuJeu } from '../stockage/base-locale.js';

const MAGASIN = 'progression';

export function creerDepotIndexedDB({ obtenirBase = ouvrirBaseDuJeu } = {}) {
  return {
    async lireLignes(compte) {
      const base = await obtenirBase();
      return base.lireTout(MAGASIN, { prefixe: [compte] });
    },
    async ecrireLigne(enregistrement) {
      const base = await obtenirBase();
      await base.ecrire(MAGASIN, enregistrement);
    },
    // Seule la page de vérification de l'auteur s'en sert.
    async effacerLignes(compte) {
      const base = await obtenirBase();
      const lignes = await base.lireTout(MAGASIN, { prefixe: [compte] });
      if (lignes.length > 0) await base.supprimerPlusieurs(MAGASIN, lignes.map((l) => [l.compte, l.niveau]));
    },
  };
}
