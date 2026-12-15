// Déclencheurs de la demande du paquet « internes » (lot-307.md § 6.7) : démarrage, retour au premier plan, retour du réseau, synchronisation, bouton « Réessayer ».
import { doitRedemander } from './regles-source.js';

export function creerDeclencheurs({ chargeur, maintenant, ecouterPremierPlan, ecouterEnLigne }) {
  let dernierEssaiMs = null;

  function demander(raison) {
    const maintenantMs = maintenant();
    if (!doitRedemander({ raison, dernierEssaiMs, maintenantMs, dernierResultat: chargeur.etat('internes').dernierResultat })) return null;
    dernierEssaiMs = maintenantMs;
    return chargeur.charger('internes');
  }

  const arretsDesEcoutes = [
    ecouterPremierPlan(() => demander('premier-plan')),
    ecouterEnLigne(() => demander('en-ligne')),
  ];

  return {
    demander,
    arreter() {
      for (const arreter of arretsDesEcoutes) if (typeof arreter === 'function') arreter();
    },
  };
}
