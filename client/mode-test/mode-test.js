// État du mode test (lot 213 § 6.3) : actif ou non, et l'index du paquet « admin », en mémoire seulement (règle d'architecture 7).
// Rien n'est écrit ailleurs qu'en mémoire : un rechargement de la page revient au jeu normal.
import { indexerPaquet, texte } from '../jeu/moteur/lecture.js';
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
  const faits = new Map(); // « Onglet:ID » → ligne corrigée ou validée (lot 316)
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
    faits.clear();
    index = depart;
    signaler();
  }

  // Plusieurs lignes, un seul événement ; sans `mode-test-change`, qui ferme les écrans et revient à la carte.
  // `questions` : [{ id?, ligne, archivee? }] ; `faits` : [{ onglet, ligne }].
  function appliquerModifications({ questions: lignesDeQuestions = [], faits: lignesDeFaits = [] }) {
    if (index === null || lignesDeQuestions.length + lignesDeFaits.length === 0) return;
    for (const { id, ligne, archivee } of lignesDeQuestions) modifications.set(id ?? texte(ligne.ID), { ligne, archivee: archivee === true });
    for (const { onglet, ligne } of lignesDeFaits) faits.set(`${onglet}:${texte(ligne.ID)}`, ligne);
    index = indexModifie(depart, { questions: modifications, faits });
    evenements.dispatchEvent(new Event('contenu-de-test-change'));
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
      faits.clear();
      signaler();
    },
    indexAdmin: () => index,
    indexDeDepart: () => depart,
    modifierQuestion(id, { ligne, archivee }) {
      appliquerModifications({ questions: [{ id, ligne, archivee }] });
    },
    appliquerModifications,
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
