// Bouton Retour : pile des choses à refermer avant de quitter (spec du lot 106 § 6.7). Seul fichier de client/ qui touche à l'historique du navigateur ; l'adresse ne change jamais.

export function creerPileDeRetour({ empiler, reculer, ecouter }) {
  const pile = []; // une entrée par cran d'historique ; une entrée morte garde sa place
  let aIgnorer = 0; // retours provoqués par reculer()

  const vivantes = () => pile.filter((e) => !e.morte).length;

  function surRetour() {
    if (aIgnorer > 0) {
      aIgnorer -= 1;
      return;
    }
    const entree = pile.pop();
    if (!entree || entree.morte) return;
    entree.retiree = true;
    const resultat = entree.fermer({ parRetour: true });
    if (resultat === 'garder') {
      entree.retiree = false;
      pile.push(entree);
      empiler();
    }
  }
  ecouter(surRetour);

  return {
    ajouter(fermer) {
      const entree = { fermer, morte: false, retiree: false };
      pile.push(entree);
      empiler();
      return function retirer() {
        if (entree.retiree) return;
        entree.retiree = true;
        const i = pile.lastIndexOf(entree);
        if (i === pile.length - 1) {
          pile.pop();
          aIgnorer += 1;
          reculer();
        } else if (i >= 0) {
          entree.morte = true; // le cran d'historique reste : le retour qui le vise est ignoré
        }
      };
    },
    nombre: vivantes,
  };
}

let instance = null;

export function pileDeRetour() {
  if (!instance) {
    instance = creerPileDeRetour({
      empiler: () => history.pushState(null, '', location.href),
      reculer: () => history.back(),
      ecouter: (fn) => window.addEventListener('popstate', fn),
    });
  }
  return instance;
}
