// Émetteur des événements du jeu (lot-201.md § 6.8) : le jeu n'attend jamais ses abonnés, et l'erreur de l'un n'arrête ni les autres ni la partie.

function copieGelee(evenement) {
  const geler = (valeur) => {
    if (valeur !== null && typeof valeur === 'object') {
      Object.freeze(valeur);
      for (const enfant of Object.values(valeur)) geler(enfant);
    }
    return valeur;
  };
  return geler(JSON.parse(JSON.stringify(evenement)));
}

function appelerTous(abonnes, evenement) {
  for (const abonne of [...abonnes]) {
    try {
      const rendu = abonne(copieGelee(evenement));
      // Le rendu n'est jamais attendu ; un rejet est seulement écrit, pour qu'il ne remonte pas.
      if (rendu && typeof rendu.then === 'function') {
        rendu.then(undefined, (erreur) => console.error('Abonné du jeu en échec :', erreur));
      }
    } catch (erreur) {
      console.error('Abonné du jeu en échec :', erreur);
    }
  }
}

function abonner(abonnes, fn) {
  abonnes.push(fn);
  return () => {
    const position = abonnes.indexOf(fn);
    if (position >= 0) abonnes.splice(position, 1);
  };
}

export function creerEmetteur() {
  const abonnesAuxReponses = [];
  const abonnesAuxFins = [];
  return {
    abonnerAuxReponses: (fn) => abonner(abonnesAuxReponses, fn),
    abonnerAuxFinsDePartie: (fn) => abonner(abonnesAuxFins, fn),
    emettreReponse: (evenement) => {
      appelerTous(abonnesAuxReponses, evenement);
    },
    emettreFinDePartie: (evenement) => {
      appelerTous(abonnesAuxFins, evenement);
    },
  };
}

// Instance unique du jeu : les lots 208 et 309 s'y abonnent.
export const emetteurDuJeu = creerEmetteur();
