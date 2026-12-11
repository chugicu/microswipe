// État du mode test (lot 213 § 6.3) : actif ou non, et l'index du paquet « admin », en mémoire seulement (règle d'architecture 7).
// Rien n'est écrit ailleurs qu'en mémoire : un rechargement de la page revient au jeu normal.
import { indexerPaquet } from '../jeu/moteur/lecture.js';
import { chargerPaquetAdmin, lireDroits } from './acces.js';

function erreur(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

export function creerModeTest(dependances = {}) {
  const d = { lireDroits, chargerPaquetAdmin, indexerPaquet, ...dependances };
  const evenements = new EventTarget();
  let index = null; // non nul seulement quand le mode est actif
  let entreeEnCours = null;

  const signaler = () => evenements.dispatchEvent(new Event('mode-test-change'));

  async function ouvrir() {
    const droits = await d.lireDroits();
    if (droits?.contenu !== true) throw erreur('droit_refuse');
    let paquet;
    try {
      paquet = await d.chargerPaquetAdmin();
    } catch {
      throw erreur('paquet_admin_indisponible');
    }
    if (!paquet || paquet.type !== 'admin') throw erreur('paquet_inattendu');
    index = d.indexerPaquet(paquet);
    signaler();
  }

  return {
    estActif: () => index !== null,
    // Deux appels rapprochés partagent la même entrée : un seul chargement.
    entrer() {
      if (index !== null) return Promise.resolve();
      if (entreeEnCours === null) entreeEnCours = ouvrir().finally(() => { entreeEnCours = null; });
      return entreeEnCours;
    },
    quitter() {
      if (index === null) return;
      index = null;
      signaler();
    },
    indexAdmin: () => index,
    evenements,
  };
}

// L'instance du jeu.
export const modeTestDuJeu = creerModeTest();
