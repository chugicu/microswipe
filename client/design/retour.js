// Bouton Retour : pile des choses à refermer avant de quitter (spec du lot 106 § 6.7). Seul fichier de client/ qui touche à l'historique du navigateur ; l'adresse ne change jamais.

export function creerPileDeRetour({ empiler, reculer, ecouter }) {
  const pile = []; // une entrée par cran d'historique ; une entrée morte garde sa place
  let crans = 0; // crans réellement posés dans le navigateur
  let reculEnCours = false; // retour provoqué par reculer(), pas encore arrivé

  const vivantes = () => pile.filter((e) => !e.morte).length;

  // Le navigateur recule plus tard, pas tout de suite : un cran posé entre-temps serait perdu. On attend donc l'arrivée du recul avant de rejouer l'écart.
  function accorder() {
    while (!reculEnCours && crans < pile.length) {
      crans += 1;
      empiler();
    }
    if (!reculEnCours && crans > pile.length) {
      reculEnCours = true;
      reculer();
    }
  }

  function surRetour() {
    crans = Math.max(0, crans - 1); // un cran laissé par la page d'avant un rechargement n'est pas compté
    if (reculEnCours) {
      reculEnCours = false;
      accorder();
      return;
    }
    const entree = pile.pop();
    if (entree && !entree.morte) {
      entree.retiree = true;
      if (entree.fermer({ parRetour: true }) === 'garder') {
        entree.retiree = false;
        pile.push(entree);
      }
    }
    accorder();
  }
  ecouter(surRetour);

  return {
    ajouter(fermer) {
      const entree = { fermer, morte: false, retiree: false };
      pile.push(entree);
      accorder();
      return function retirer() {
        if (entree.retiree) return;
        entree.retiree = true;
        const i = pile.lastIndexOf(entree);
        if (i === pile.length - 1) {
          pile.pop();
          accorder();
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
