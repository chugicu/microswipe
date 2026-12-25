// Dépôt de la synchronisation sur la base `microbio` : magasins `file` (une ligne par réponse ou signalement) et `synchronisation` (paires clé → valeur) (lot-309.md § 6.2).
import { ouvrirBaseDuJeu } from '../stockage/base-locale.js';
import { formaterId } from './logique.js';

const FILE = 'file';
const META = 'synchronisation';
const INDEX = 'compte-numero';

export function creerDepotDeSynchronisation({ obtenirBase = ouvrirBaseDuJeu } = {}) {
  const duCompte = (compte) => ({ index: INDEX, prefixe: [compte] });

  return {
    async initialiserInstallation(generer) {
      const base = await obtenirBase();
      return base.transaction([FILE, META], 'ecriture', async (t) => {
        const presente = await t.lire(META, 'installation');
        if (presente) return { installation: presente.valeur, nouvelle: false };
        // Une file sans installation garde ses numéros : la suite repart après le plus grand.
        const enregistrements = await t.lireTout(FILE);
        const dernier = enregistrements.length === 0 ? 0 : enregistrements[enregistrements.length - 1].numero;
        const installation = generer();
        await t.ecrire(META, { cle: 'installation', valeur: installation });
        await t.ecrire(META, { cle: 'prochainNumero', valeur: dernier + 1 });
        return { installation, nouvelle: true };
      });
    },

    // Numéro et enregistrement dans la même transaction : deux onglets n'obtiennent jamais le même numéro.
    async ajouterALaFile(champs) {
      const base = await obtenirBase();
      return base.transaction([FILE, META], 'ecriture', async (t) => {
        const installation = await t.lire(META, 'installation');
        const prochain = await t.lire(META, 'prochainNumero');
        if (!installation || !prochain) throw new Error('installation_absente');
        const numero = prochain.valeur;
        const enregistrement = { ...champs, numero, id: formaterId(installation.valeur, numero) };
        await t.ecrire(META, { cle: 'prochainNumero', valeur: numero + 1 });
        await t.ecrire(FILE, enregistrement);
        return enregistrement;
      });
    },

    async lireTeteDeFile(compte, max) {
      return (await obtenirBase()).lireTout(FILE, { ...duCompte(compte), limite: max });
    },
    async supprimerDeLaFile(numeros) {
      await (await obtenirBase()).supprimerPlusieurs(FILE, numeros);
    },
    // Les réponses seulement : un signalement en attente ne se compte pas (lot-311.md, choix 14).
    async compterFile(compte) {
      return (await (await obtenirBase()).lireTout(FILE, duCompte(compte))).filter((e) => e.type === 'reponse').length;
    },
    async lireFile(compte) {
      return (await obtenirBase()).lireTout(FILE, duCompte(compte));
    },
    async lireMeta(cle) {
      return (await (await obtenirBase()).lire(META, cle))?.valeur ?? null;
    },
    // `null` retire la clé.
    async ecrireMeta(cle, valeur) {
      const base = await obtenirBase();
      if (valeur === null) await base.supprimer(META, cle);
      else await base.ecrire(META, { cle, valeur });
    },
  };
}
