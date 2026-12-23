// Suivi du style des dessins (lot-216.md § 6.7) : lit la préférence du téléphone, applique un choix tout de suite et l'écrit en arrière-plan. Aucun accès à la page.
import { definirStyleDesDessins, STYLES_DES_DESSINS, styleDesDessins } from '../design/style-des-dessins.js';
import { CLE_DU_STYLE, ligneDePreference, lireStyle } from './regles.js';

export function creerSuiviDuStyle({ depot, maintenant }) {
  let choisi = false;

  const pret = (async () => {
    try {
      const lu = lireStyle(await depot.lire(CLE_DU_STYLE));
      if (!choisi) definirStyleDesDessins(lu);
    } catch (erreur) {
      console.error(erreur);
    }
  })();

  // Les écritures se font l'une après l'autre ; un échec est réessayé une fois (même façon que le lot 215).
  let file = pret;
  async function ecrire(ligne) {
    try {
      await depot.ecrire(ligne);
    } catch {
      try {
        await depot.ecrire(ligne);
      } catch (erreur) {
        console.error(erreur);
      }
    }
  }

  function choisir(style) {
    if (!STYLES_DES_DESSINS.includes(style) || style === styleDesDessins()) return;
    choisi = true;
    definirStyleDesDessins(style);
    const ligne = ligneDePreference(style, maintenant());
    file = file.then(() => ecrire(ligne));
  }

  return { pret, choisir, termine: () => file };
}
