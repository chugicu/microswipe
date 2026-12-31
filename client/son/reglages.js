// Réglages « Musique » et « Bruitages » (lot 713) : gardés sur le téléphone, dans le magasin des préférences du lot 215. Aucun accès à la page.
import { CLES_DES_PREFERENCES, SON_PAR_DEFAUT, ligneDePreference, ligneDeProfil, lirePreference } from './regles.js';

const SORTES = Object.keys(CLES_DES_PREFERENCES);

export function creerReglagesDuSon({ depot, maintenant, surChangement }) {
  const actifs = Object.fromEntries(SORTES.map((s) => [s, SON_PAR_DEFAUT]));
  const touches = new Set();

  const pret = Promise.all(SORTES.map(async (sorte) => {
    try {
      const lue = lirePreference(await depot.lire(CLES_DES_PREFERENCES[sorte]));
      if (!touches.has(sorte)) actifs[sorte] = lue;
    } catch (erreur) {
      console.error(erreur);
    }
  })).then(() => surChangement({ ...actifs }));

  // Même façon que la vibration : les écritures se suivent, un échec est réessayé une fois.
  let file = pret;
  function basculer(sorte) {
    touches.add(sorte);
    actifs[sorte] = !actifs[sorte];
    surChangement({ ...actifs });
    const ligne = ligneDePreference(sorte, actifs[sorte], maintenant());
    file = file.then(() => depot.ecrire(ligne)).catch(() => depot.ecrire(ligne)).catch((erreur) => console.error(erreur));
  }

  return {
    pret,
    actifs: () => ({ ...actifs }),
    basculer,
    ligneDeProfil: (sorte) => ({ ...ligneDeProfil(sorte, actifs[sorte]), surAppui: () => basculer(sorte) }),
    termine: () => file,
  };
}
