// Re-test immédiat des questions ratées (lot-207.md § 6.5) : un intercalaire, puis les questions sur l'écran de jeu, hors score ; « Quitter » mène à l'écran de fin.
// Ce fichier compose ; les règles sont dans regles-fin.js et l'écran de jeu fait le reste.

import { ouvrirEcranDeJeu } from '../ecran/ecran-de-jeu.js';
import { formater } from '../ecran/regles-ecran.js';
import { bilanDuReTest, creerDerouleDuReTest, TEXTES_DE_LA_FIN } from './regles-fin.js';

// `ouvrirLaFin({ bilan, fermerLEcran })` ouvre l'écran de fin ; `liberer` ne sert qu'à lui (jamais au re-test).
export function ouvrirLeReTest({ ids, etat, contexte, fermerLEcran, index, aleatoire, ouvrirLaFin, ouvrirLEcranDeJeu = ouvrirEcranDeJeu }) {
  const T = TEXTES_DE_LA_FIN;
  const deroule = creerDerouleDuReTest(etat, ids);
  // L'écran de la partie cède la place d'un coup, pour qu'on ne voie pas la carte entre les deux.
  fermerLEcran({ dUnCoup: true });
  return ouvrirLEcranDeJeu({
    deroule,
    index,
    contexte,
    modeTest: etat.modeTest,
    sansEntree: true,
    aleatoire,
    liberer: () => {},
    consigne: T.consigneReTest,
    intercalaire: {
      titre: T.intercalaireTitre,
      texte: ids.length === 1 ? T.intercalaireTexteUn : formater(T.intercalaireTexte, { n: ids.length }),
      bouton: T.intercalaireBouton,
    },
    quitterVersLaFin: true,
    surFin: ({ fermerLEcran: fermerLeReTest }) => ouvrirLaFin({ bilan: bilanDuReTest(deroule.resultats()), fermerLEcran: fermerLeReTest }),
  });
}
