// Démarrage du bestiaire (lot-210.md § 6.13) : symboles des fioles, suivi des réponses, écran Collection et lien « Revoir les fiches espèces » de la fiche d'un niveau.
import { evenementsDeLIndex, indexEnCours } from '../contenu/index-en-cours.js';
import { fermerLaFiche, definirLienFichesEspeces } from '../fiche/fiche-du-niveau.js';
import { definirEcran } from '../navigation/routeur.js';
import { creerDepotDuBestiaire } from './depot-indexeddb.js';
import { creerEcranCollection, lireFiolesParRangee } from './ecran-collection.js';
import { creerFichesDuBestiaire } from './fiche-espece.js';
import { installerFioles } from './fioles.js';
import { especesAffichablesDuNiveau, lireConfigurationDuBestiaire } from './regles.js';
import { creerBestiaire } from './suivi.js';

let instance = null;

export function demarrerBestiaire(dependances = {}) {
  if (instance !== null) return instance;
  const d = { lireIndex: indexEnCours, evenementsDeLIndex, creerDepot: creerDepotDuBestiaire, ...dependances };
  installerFioles(document);
  const bestiaire = creerBestiaire({ depot: d.creerDepot(), lireIndex: d.lireIndex, ...(d.emetteur ? { emetteur: d.emetteur } : {}) });
  let charge = false;
  bestiaire.pret.then(() => { charge = true; });
  const fiches = creerFichesDuBestiaire({ bestiaire, lireIndex: d.lireIndex, lireFiolesParRangee });
  definirEcran('collection', creerEcranCollection({ bestiaire, lireIndex: d.lireIndex, evenementsDeLIndex: d.evenementsDeLIndex, ouvrirFicheDEspece: fiches.ouvrirFicheDEspece }));

  // Les espèces débloquées et affichables d'un niveau, lues sur la mémoire (synchrone) ; aucune tant que la première lecture n'est pas finie.
  function especesDe(niveau) {
    const index = d.lireIndex();
    const config = index ? lireConfigurationDuBestiaire(index.reglages) : null;
    if (!charge || !index || !config) return [];
    return especesAffichablesDuNiveau({ idNiveau: niveau, index, config, debloquees: bestiaire.debloquees() });
  }
  definirLienFichesEspeces({
    disponible: (niveau) => especesDe(niveau).length > 0,
    ouvrir: (niveau) => fermerLaFiche(() => {
      const especes = especesDe(niveau);
      if (especes.length === 1) fiches.ouvrirFicheDEspece(especes[0]);
      else if (especes.length > 1) fiches.ouvrirPetiteEtagere(niveau);
    }),
  });
  instance = { bestiaire, ...fiches };
  return instance;
}
