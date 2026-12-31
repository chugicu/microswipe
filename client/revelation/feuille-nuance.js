// Feuille « Nouvelle nuance » (lot-211.md § 6.9) : le titre, puis chaque nuance servie comme une explication de la revue (texte, puis source).
// Tout texte passe par `textContent` ; la même feuille s'ouvre depuis l'écran de fin et depuis la fiche du niveau.

import { ouvrirFiche } from '../design/fiche.js';
import { creerCorpsDExplication } from '../jeu/fin/explication.js';
import { signalerAuSon } from '../son/signal.js';
import { nuancesDuNiveau, TEXTES_DE_LA_REVELATION } from './regles.js';

export function creerContenuDeLaNuance(nuances) {
  const contenu = document.createElement('div');
  contenu.className = 'colonne-de-lecture nuance';
  const titre = document.createElement('h2');
  titre.className = 'nuance-titre';
  titre.textContent = TEXTES_DE_LA_REVELATION.titreFeuille;
  const liste = document.createElement('div');
  liste.className = 'nuance-liste';
  for (const nuance of nuances) {
    liste.append(creerCorpsDExplication({ explication: nuance.texte, sources: nuance.sources, avecSuite: false }));
  }
  contenu.append(titre, liste);
  return contenu;
}

// Rien à montrer : `surFermee` est appelée tout de suite. Sinon elle l'est à la fermeture de la feuille (Retour, voile ou glissement).
export function ouvrirLaNuance({ index, idNiveau, surFermee = () => {}, dependances = {} }) {
  const ouvrir = dependances.ouvrirFiche ?? ouvrirFiche;
  const { nuances } = nuancesDuNiveau({ index, idNiveau });
  if (nuances.length === 0) {
    surFermee();
    return null;
  }
  signalerAuSon('nuance');
  return ouvrir({ libelle: TEXTES_DE_LA_REVELATION.titreFeuille, contenu: creerContenuDeLaNuance(nuances), surFermeture: surFermee });
}
