// Suivi de la reprise (lot 209 § 6.4) : écoute les événements de l'écran de jeu, garde la partie en attente en mémoire et dans le dépôt. Aucun accès à la page.
import { indexEnCours } from '../contenu/index-en-cours.js';
import { evenementsDuJeu } from '../jeu/ecran/ecran-de-jeu.js';
import { COMPTE_LOCAL } from '../progression/suivi.js';
import { creerEnregistrement, sortDeLEvenement } from './regles.js';

const EVENEMENTS_SUIVIS = ['partie-ouverte', 'reponse-appliquee', 'partie-fermee'];

export function creerReprise(dependances = {}) {
  const d = {
    evenements: evenementsDuJeu,
    compteCourant: () => COMPTE_LOCAL,
    lireIndex: indexEnCours,
    maintenant: () => new Date().toISOString(),
    ...dependances,
  };
  let enAttente = null;
  const versions = new Map(); // idPartie → versionContenu à l'ouverture de la partie

  // Les écritures et effacements passent par une file : le dépôt finit dans l'état de la dernière décision.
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
  const pret = (async () => {
    try {
      enAttente = (await d.depot.lire(d.compteCourant())) ?? null;
    } catch (erreur) {
      console.error(erreur);
      enAttente = null;
    }
  })();
  let file = pret;
  const enfiler = (action) => {
    file = file.then(() => essayerDeux(action));
  };

  function effacerLaPartie() {
    enAttente = null;
    const compte = d.compteCourant();
    enfiler(() => d.depot.effacer(compte));
  }

  function traiter(nom, detail) {
    try {
      const sort = sortDeLEvenement({ nom, detail, partieGardee: enAttente ? enAttente.partie : null });
      if (sort === 'effacer') {
        effacerLaPartie();
      } else if (sort === 'garder') {
        const version = versions.get(detail.etat.partie);
        if (version === undefined) return;
        const enregistrement = creerEnregistrement({ compte: d.compteCourant(), etat: detail.etat, versionContenu: version, enregistreLe: d.maintenant() });
        enAttente = enregistrement;
        enfiler(() => d.depot.ecrire(enregistrement));
      }
    } catch (erreur) {
      console.error(erreur);
    }
  }

  // Les événements attendent la première lecture, puis passent dans l'ordre d'arrivée.
  const retirer = EVENEMENTS_SUIVIS.map((nom) => {
    const ecouteur = (evenement) => {
      const detail = evenement.detail;
      // La version est celle de l'index à l'ouverture, notée tout de suite : le traitement attend la première lecture du dépôt.
      if (nom === 'partie-ouverte' && detail.modeTest !== true) {
        const index = d.lireIndex();
        if (index) versions.set(detail.partie, index.versionContenu);
      }
      pret.then(() => traiter(nom, detail));
    };
    d.evenements.addEventListener(nom, ecouteur);
    return () => d.evenements.removeEventListener(nom, ecouteur);
  });

  return {
    pret,
    enAttente: () => enAttente,
    effacer: effacerLaPartie,
    // Pour les tests : promesse de la fin des écritures déjà en file.
    termine: () => file,
    arreter: () => retirer.forEach((fn) => fn()),
  };
}
