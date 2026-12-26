// État du mode test (lot 213 § 6.3) : actif ou non, et l'index du paquet « admin », en mémoire seulement (règle d'architecture 7).
// Rien n'est écrit ailleurs qu'en mémoire : un rechargement de la page revient au jeu normal.
import { indexerPaquet } from '../jeu/moteur/lecture.js';
import { chargerPaquetAdmin, lireDroits } from './acces.js';
import { indexModifie } from './outils/regles-outils.js';

function erreur(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

export function creerModeTest(dependances = {}) {
  const d = { lireDroits, chargerPaquetAdmin, indexerPaquet, ...dependances };
  const evenements = new EventTarget();
  let index = null; // non nul seulement quand le mode est actif
  let depart = null; // l'index du paquet reçu, jamais modifié
  const modifications = new Map(); // question → { ligne, archivee } : corrections des outils (lot 315)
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
    depart = d.indexerPaquet(paquet);
    modifications.clear();
    index = depart;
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
      depart = null;
      modifications.clear();
      signaler();
    },
    indexAdmin: () => index,
    indexDeDepart: () => depart,
    // Sans `mode-test-change`, qui ferme les écrans et revient à la carte.
    modifierQuestion(id, { ligne, archivee }) {
      if (index === null) return;
      modifications.set(id, { ligne, archivee: archivee === true });
      index = indexModifie(depart, modifications);
      evenements.dispatchEvent(new Event('contenu-de-test-change'));
    },
    archiveesDeLaSession() {
      const archivees = new Map();
      for (const [id, { ligne, archivee }] of modifications) if (archivee) archivees.set(id, { ligne, archiveLe: ligne['Archivé le'] });
      return archivees;
    },
    evenements,
  };
}

// L'instance du jeu.
export const modeTestDuJeu = creerModeTest();
