// Source de la carte et action d'un niveau (lot 202 § 6.7) : la carte dessine l'état que la source lui donne ; la source vient du lot 208 (client/progression/demarrage.js).

// `evenements` émet « source-change » quand la source est remplacée (la carte se redessine).
export const evenements = new EventTarget();

let source = null;
let action = null;

// source : { lire, ecouter } ; lire() → null ou { index, etat, apparence, etoilesVisibles } ; ecouter(fn) → désabonnement.
export function definirSourceDeLaCarte(nouvelle) {
  source = nouvelle ?? null;
  evenements.dispatchEvent(new Event('source-change'));
}

export function sourceDeLaCarte() {
  return source;
}

// fn({ niveau, monde, etat, type, element }) : appelée au toucher d'un point dont `toucher` vaut « action » ; le lot 203 y branche la fiche.
export function definirActionDuNiveau(fn) {
  action = typeof fn === 'function' ? fn : null;
}

export function actionDuNiveau() {
  return action;
}

// État complet de la source en cours (lot 203 § 6.9) : la fiche le lit ici, sans passer par la carte. null s'il n'y a pas de source ou pas de paquet.
export function lireLaSource() {
  return source ? source.lire() : null;
}
