// Écran Collection (lot-210.md § 6.12) : les étagères du bestiaire, redessinées à chaque changement ; l'écran vide du lot 106 sans configuration ni espèce affichable.
import { creerEcranVide } from '../design/ecran-vide.js';
import { lireLongueur, lireNombre } from '../design/mouvement.js';
import { TEXTES_ECRANS_VIDES } from '../navigation/regles.js';
import { creerEtagere } from './etagere.js';
import { lireLeModele } from './fiche-espece.js';

// Nombre de fioles par rangée : jeton compact, ou large à partir du seuil de la mise en page large (lot 109).
export function lireFiolesParRangee() {
  const large = window.matchMedia(`(min-width: ${lireLongueur('--seuil-large')}px)`).matches;
  return lireNombre(large ? '--fioles-par-rangee-large' : '--fioles-par-rangee');
}

export function creerEcranCollection({ bestiaire, lireIndex, evenementsDeLIndex, ouvrirFicheDEspece }) {
  return (conteneur) => {
    function dessiner() {
      const defilement = conteneur.scrollTop;
      const modele = lireLeModele({ bestiaire, lireIndex });
      const affichables = modele ? modele.etageres.some((e) => e.especes.length > 0) : false;
      if (!affichables) {
        conteneur.replaceChildren(creerEcranVide({ icone: 'collection', texte: TEXTES_ECRANS_VIDES.collection }));
      } else {
        const colonne = document.createElement('div');
        colonne.className = 'colonne-de-lecture collection';
        colonne.append(creerEtagere({
          etageres: modele.etageres,
          fiolesParRangee: lireFiolesParRangee(),
          surOuvrir: (espece, element) => ouvrirFicheDEspece(espece, element),
        }));
        conteneur.replaceChildren(colonne);
      }
      conteneur.scrollTop = defilement;
    }
    dessiner();
    bestiaire.evenements.addEventListener('bestiaire-change', dessiner);
    evenementsDeLIndex.addEventListener('index-change', dessiner);
    window.matchMedia(`(min-width: ${lireLongueur('--seuil-large')}px)`).addEventListener('change', dessiner);
    // La première lecture du dépôt peut finir après le premier dessin.
    bestiaire.pret.then(dessiner, () => {});
  };
}
