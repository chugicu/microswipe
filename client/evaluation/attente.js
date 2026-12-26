// Promesse résolue quand aucun test bloquant n'empêche de jouer (lot-313.md § 6.11). Sans autre import : la reprise l'attend sans cercle.

let resoudre;
const reglee = new Promise((suite) => { resoudre = suite; });

export function evaluationReglee() {
  return reglee;
}

export function reglerLEvaluation() {
  resoudre();
}
