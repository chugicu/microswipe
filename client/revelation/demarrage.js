// Démarrage des révélations (lot-211.md § 6.10) : bouton « Nouvelle nuance » de l'écran de fin et lien « Revoir la nuance » de la fiche du niveau.
// Ce lot n'enregistre rien : « jouée » se lit dans l'état de la carte (lot 208).

import { lireLaSource } from '../carte/source.js';
import { definirLienNuance, fermerLaFiche } from '../fiche/fiche-du-niveau.js';
import { definirActionDeFin } from '../jeu/fin/fin.js';
import { ouvrirLaNuance } from './feuille-nuance.js';
import { actionDeFin, lienNuanceDisponible, TEXTES_DE_LA_REVELATION } from './regles.js';

let demarre = false;

export function demarrerRevelation(dependances = {}) {
  if (demarre) return;
  demarre = true;
  const d = { lireLaSource, definirLienNuance, definirActionDeFin, fermerLaFiche, ouvrirLaNuance, ...dependances };

  d.definirActionDeFin(({ etat, contexte, index }) => {
    const action = actionDeFin({ etat, contexte, index });
    if (action === null) return null;
    return { ...action, ouvrir: ({ surFermee } = {}) => d.ouvrirLaNuance({ index, idNiveau: contexte.niveau, surFermee }) };
  });

  d.definirLienNuance({
    libelle: TEXTES_DE_LA_REVELATION.lienFiche,
    disponible: (niveau) => lienNuanceDisponible({ source: d.lireLaSource(), idNiveau: niveau }),
    ouvrir: (niveau) => d.fermerLaFiche(() => {
      const source = d.lireLaSource();
      if (source) d.ouvrirLaNuance({ index: source.index, idNiveau: niveau, surFermee: () => {} });
    }),
  });
}

// Pour les tests : permet un nouveau démarrage avec d'autres doublures.
export function reinitialiserLaRevelationPourLesTests() {
  demarre = false;
}
