// Démarrage de la progression (lot 208 § 6.8) : l'instance de l'appli, branchée sur la carte, le lancement et l'écran de fin.
import { definirSourceDeLaCarte } from '../carte/source.js';
import { definirFournisseurDOptions } from '../jeu/ecran/lancement.js';
import { definirDeblocageDeFin, demanderInvitation } from '../jeu/fin/fin.js';
import { creerDepotIndexedDB } from './depot-indexeddb.js';
import { texteDuDeblocage } from './regles.js';
import { creerProgression } from './suivi.js';

let instance = null;

export function demarrerProgression() {
  if (instance !== null) return instance;
  instance = creerProgression({ depot: creerDepotIndexedDB(), demanderInvitation });
  definirSourceDeLaCarte(instance.source);
  definirFournisseurDOptions(instance.fournisseurDOptions);
  definirDeblocageDeFin(({ fin }) => texteDuDeblocage(instance.deblocageDe(fin.partie)));
  // Une fois les lignes chargées, la carte se dessine.
  instance.pret.then(() => instance.evenements.dispatchEvent(new Event('progression-changee')));
  return instance;
}
