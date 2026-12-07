// Règles pures de la continuité colonie → médaillon (lot 203 § 6.6) : le trajet du fantôme et la décision de le lancer.

function erreur(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

// Rectangles à l'écran : { x, y, largeur, hauteur } (ceux de getBoundingClientRect).
export function trajetDeContinuite(depuis, vers) {
  if (!depuis || !(depuis.largeur > 0)) throw erreur('trajet_impossible');
  return {
    dx: vers.x + vers.largeur / 2 - (depuis.x + depuis.largeur / 2),
    dy: vers.y + vers.hauteur / 2 - (depuis.y + depuis.hauteur / 2),
    echelle: vers.largeur / depuis.largeur,
  };
}

// Vrai si le rectangle a une taille et coupe la fenêtre ({ largeur, hauteur }).
export function continuitePossible(rect, fenetre) {
  if (!rect || !(rect.largeur > 0) || !(rect.hauteur > 0)) return false;
  return rect.x < fenetre.largeur && rect.x + rect.largeur > 0 && rect.y < fenetre.hauteur && rect.y + rect.hauteur > 0;
}
