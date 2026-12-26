// Démarrage de la reprise (lot 209 § 6.6) : à la réouverture, rouvre la partie en attente ou l'efface, une seule fois par ouverture de l'appli.
import { evenementsDeLIndex, indexEnCours } from '../contenu/index-en-cours.js';
import { evaluationReglee } from '../evaluation/attente.js';
import { evenementsDuJeu } from '../jeu/ecran/ecran-de-jeu.js';
import { ouvrirLaPartie, partieEnCours } from '../jeu/ecran/lancement.js';
import { registreDesMecaniques } from '../jeu/ecran/mecaniques.js';
import { compteCourant } from '../compte/session.js';
import { creerDepotDeReprise } from './depot-indexeddb.js';
import { decisionALOuverture } from './regles.js';
import { creerReprise } from './suivi.js';

let instance = null;

function premierIndex(d) {
  const deja = d.indexEnCours();
  if (deja) return Promise.resolve(deja);
  return new Promise((resoudre) => {
    const ecouteur = () => {
      const index = d.indexEnCours();
      if (!index) return;
      d.evenementsDeLIndex.removeEventListener('index-change', ecouteur);
      resoudre(index);
    };
    d.evenementsDeLIndex.addEventListener('index-change', ecouteur);
  });
}

export function demarrerReprise(dependances = {}) {
  if (instance !== null) return instance;
  const d = {
    // Le module de l'accueil touche la page dès son import : il n'est chargé que si le test ne fournit pas sa propre promesse.
    accueilTermine: undefined, indexEnCours, evenementsDeLIndex, partieEnCours, ouvrirLaPartie, registreDesMecaniques,
    creerDepotDeReprise, compteCourant, evenements: evenementsDuJeu, evaluationReglee,
    ...dependances,
  };
  const reprise = creerReprise({ depot: d.creerDepotDeReprise(), compteCourant: d.compteCourant, evenements: d.evenements, lireIndex: d.indexEnCours });
  instance = reprise;
  (async () => {
    const accueil = d.accueilTermine ?? (await import('../coquille/accueil.js')).accueilTermine;
    // Lot 313 : une partie ne se rouvre pas par-dessus un pré-test ou un post-test bloquant.
    await Promise.all([accueil, reprise.pret, d.evaluationReglee()]);
    const index = await premierIndex(d);
    if (d.partieEnCours()) return;
    const decision = decisionALOuverture({ enregistrement: reprise.enAttente(), compte: d.compteCourant(), index, registre: d.registreDesMecaniques() });
    if (decision.action === 'effacer') {
      reprise.effacer();
      console.info(decision.motif);
    } else if (decision.action === 'reprendre') {
      try {
        d.ouvrirLaPartie({ etat: decision.etat, index, contexte: decision.contexte, sansEntree: true, intercalaire: decision.intercalaire });
      } catch (erreur) {
        console.error(erreur);
        reprise.effacer();
      }
    }
  })().catch((erreur) => console.error(erreur));
  return reprise;
}

// Pour les tests : remet l'instance à zéro (jamais appelé par l'appli).
export function reinitialiserLaReprisePourLesTests() {
  if (instance !== null) instance.arreter();
  instance = null;
}
