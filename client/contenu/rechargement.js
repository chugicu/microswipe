// Proposition de recharger la page quand la base locale est périmée : logique seulement (quand afficher, une fois par page), le dialogue est dans dialogue-rechargement.js.
import { afficherDialogueDeRechargement } from './dialogue-rechargement.js';

export const TEXTES_RECHARGEMENT = Object.freeze({
  titre: 'Nouvelle version prête',
  texte: "MicroSwipe vient d'être mis à jour dans un autre onglet. Recharge la page pour continuer sans rien perdre.",
  recharger: 'Recharger',
  plusTard: 'Plus tard',
});

// afficher() est appelé au plus une fois par instance ; peutInterrompre() est faux pendant une partie.
export function creerPropositionDeRechargement({ afficher, peutInterrompre }) {
  let affichee = false;
  let refusee = false;
  let enAttente = false;

  function essayer() {
    if (affichee || refusee) return;
    if (!peutInterrompre()) {
      enAttente = true;
      return;
    }
    enAttente = false;
    affichee = true;
    afficher();
  }

  return {
    signaler: essayer,
    reprendre() {
      if (enAttente) essayer();
    },
    enAttente: () => enAttente,
    refuser() {
      refusee = true;
      enAttente = false;
    },
  };
}

let garde = () => true;

// Le lot qui crée les parties règle la garde : () => !partieEnCours.
export function definirGardeDeRechargement(fn) {
  garde = fn;
}

// Lot 307 : la valeur courante de la garde (le chargeur de contenu n'applique un paquet reçu qu'hors partie).
export function gardeDeRechargement() {
  return garde();
}

const abonnes = [];

// fn() est appelée à chaque reprendre() de la proposition, c'est-à-dire en quittant l'écran de fin d'une partie ; une erreur de fn est écrite, jamais propagée.
export function surLiberation(fn) {
  if (typeof fn === 'function') abonnes.push(fn);
}

let instance = null;

export function propositionDeRechargement() {
  if (instance === null) {
    const proposition = creerPropositionDeRechargement({
      afficher: () => afficherDialogueDeRechargement({ plusTard: () => instance.refuser() }),
      peutInterrompre: () => garde(),
    });
    const reprendreLaProposition = proposition.reprendre;
    instance = {
      ...proposition,
      reprendre() {
        reprendreLaProposition();
        for (const fn of abonnes) {
          try {
            fn();
          } catch (erreur) {
            console.error(erreur);
          }
        }
      },
    };
  }
  return instance;
}
