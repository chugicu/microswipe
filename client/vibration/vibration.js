// Suivi de la vibration en cas d'erreur (lot-215.md § 6.5) : écoute `correction`, garde le réglage en mémoire et dans le dépôt. Aucun accès à la page.
import {
  CLE_DE_LA_VIBRATION, VIBRATION_PAR_DEFAUT, doitVibrer, ligneDePreference, ligneDeProfil, lireActive, vibrationDisponible,
} from './regles.js';

export function creerVibration({ evenements, navigateur, depot, duree, maintenant }) {
  const disponible = vibrationDisponible(navigateur);
  const emetteur = new EventTarget();
  let active = VIBRATION_PAR_DEFAUT;
  let bascule = false;

  function vibrer() {
    try {
      navigateur.vibrate(duree);
    } catch (erreur) {
      console.error(erreur);
    }
  }

  const pret = disponible
    ? (async () => {
        try {
          const lue = lireActive(await depot.lire(CLE_DE_LA_VIBRATION));
          if (!bascule) active = lue;
        } catch (erreur) {
          console.error(erreur);
          if (!bascule) active = VIBRATION_PAR_DEFAUT;
        }
      })()
    : Promise.resolve();

  // Les écritures se font l'une après l'autre ; un échec est réessayé une fois (même façon que le lot 209).
  let file = pret;
  async function essayerDeux(action) {
    try {
      await action();
    } catch {
      try {
        await action();
      } catch (erreur) {
        console.error(erreur);
      }
    }
  }

  function basculer() {
    if (!disponible) return;
    bascule = true;
    active = !active;
    emetteur.dispatchEvent(new CustomEvent('vibration-change'));
    if (active) vibrer();
    const ligne = ligneDePreference(active, maintenant());
    file = file.then(() => essayerDeux(() => depot.ecrire(ligne)));
  }

  const ecouteur = (evenement) => {
    if (doitVibrer({ disponible, active, detail: evenement.detail })) vibrer();
  };
  evenements.addEventListener('correction', ecouteur);

  return {
    pret,
    disponible,
    active: () => active,
    basculer,
    ligneDeProfil() {
      const ligne = ligneDeProfil({ disponible, active });
      return ligne && { ...ligne, surAppui: basculer };
    },
    evenements: emetteur,
    arreter: () => evenements.removeEventListener('correction', ecouteur),
    termine: () => file,
  };
}
