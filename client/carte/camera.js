// Caméra de la carte (lot 202 § 6.6), pure : échelles, positions de la scène, élastique, changement de monde. Les jetons sont lus par l'appelant et passés dans `reglages`.
// Entrées en pixels d'écran : `largeur` = largeur de la colonne, `hauteur` = hauteur de la fenêtre.

// valeur dans les bornes ; au-delà, la part `part` du dépassement seulement (effet élastique).
export function elastique(valeur, minimum, maximum, part) {
  if (valeur < minimum) return minimum + (valeur - minimum) * part;
  if (valeur > maximum) return maximum + (valeur - maximum) * part;
  return valeur;
}

// zoom : boîte de la vue zoomée / boîte de la scène ; pile : même chose pour la pile.
export function echelles({ largeur, hauteur }, reglages) {
  const zoom = Math.min(reglages.boiteZoomPart * largeur, reglages.boiteZoomHauteur * hauteur, reglages.boiteZoomMax) / reglages.sceneBoite;
  const pile = Math.min(reglages.boitePilePart * largeur, reglages.boitePileMax) / reglages.sceneBoite;
  return { zoom, pile };
}

// Le monde de rang 1 est en bas, la pile monte : le haut de la boîte de rang r est à (n − r) pas.
export function centreDuMonde(rang, nombreDeMondes, reglages) {
  return (nombreDeMondes - rang) * reglages.scenePasBoite + reglages.sceneBoite / 2;
}

// La boîte du monde centrée dans la colonne, décalée de `decalage` px (glissement en cours, vers le bas positif) ; élastique au-delà du premier et du dernier monde.
export function cameraZoomee({ largeur, hauteur }, rang, decalage, nombreDeMondes, reglages) {
  const { zoom } = echelles({ largeur, hauteur }, reglages);
  const minimum = rang === 1 ? 0 : -Infinity; // vers le haut : monde du dessous, absent au rang 1
  const maximum = rang === nombreDeMondes ? 0 : Infinity;
  const decale = elastique(decalage, minimum, maximum, reglages.partElastique);
  return {
    x: largeur / 2 - (reglages.sceneGaucheBoite + reglages.sceneBoite / 2) * zoom,
    y: hauteur / 2 - centreDuMonde(rang, nombreDeMondes, reglages) * zoom + decale,
    echelle: zoom,
  };
}

// Mise en page horizontale de la pile : boîtes à gauche, résumés à droite, l'ensemble centré.
export function dispositionDeLaPile({ largeur, hauteur }, reglages) {
  const { pile } = echelles({ largeur, hauteur }, reglages);
  const boite = pile * reglages.sceneBoite;
  const resume = Math.max(0, Math.min(largeur - boite - 3 * reglages.espacement, reglages.resumePileMax));
  const gauche = (largeur - boite - reglages.espacement - resume) / 2;
  return { boite, resume, gauche, xResume: gauche + boite + reglages.espacement, echelle: pile };
}

// Bornes du défilement de la pile (translation verticale de la scène) : la première et la dernière boîte restent à `margePile` au moins des bords.
export function bornesDeLaPile({ largeur, hauteur }, nombreDeMondes, reglages) {
  const { pile } = echelles({ largeur, hauteur }, reglages);
  const contenu = (nombreDeMondes * reglages.scenePasBoite - (reglages.scenePasBoite - reglages.sceneBoite)) * pile;
  if (contenu + 2 * reglages.margePile <= hauteur) {
    const centre = (hauteur - contenu) / 2;
    return { minimum: centre, maximum: centre };
  }
  return { minimum: hauteur - reglages.margePile - contenu, maximum: reglages.margePile };
}

// Défilement qui centre la boîte du monde `rang` (borné) : sert à ouvrir la pile sur le monde qu'on quitte.
export function defilementCentreSur(dimensions, rang, nombreDeMondes, reglages) {
  const { pile } = echelles(dimensions, reglages);
  const voulu = dimensions.hauteur / 2 - centreDuMonde(rang, nombreDeMondes, reglages) * pile;
  const { minimum, maximum } = bornesDeLaPile(dimensions, nombreDeMondes, reglages);
  return Math.min(maximum, Math.max(minimum, voulu));
}

// `defilement` : translation verticale voulue de la scène, avec élastique en butée.
export function cameraPile({ largeur, hauteur }, defilement, nombreDeMondes, reglages) {
  const disposition = dispositionDeLaPile({ largeur, hauteur }, reglages);
  const { minimum, maximum } = bornesDeLaPile({ largeur, hauteur }, nombreDeMondes, reglages);
  return {
    x: disposition.gauche - reglages.sceneGaucheBoite * disposition.echelle,
    y: elastique(defilement, minimum, maximum, reglages.partElastique),
    echelle: disposition.echelle,
    disposition,
  };
}

// `deplacement` : vers le bas positif, en px d'écran. Le doigt descend → la carte montre le monde du dessus (le suivant).
export function mondeApresGlissement(rang, deplacement, nombreDeMondes, seuil) {
  let cible = rang;
  if (deplacement > seuil) cible = rang + 1;
  else if (deplacement < -seuil) cible = rang - 1;
  return Math.min(nombreDeMondes, Math.max(1, cible));
}

// Rang de la boîte dont le centre, à l'écran, est le plus proche de `yEcran` (pile ; `camera` = résultat de cameraPile).
export function mondeLePlusProche(yEcran, camera, nombreDeMondes, reglages) {
  let meilleur = 1;
  let ecart = Infinity;
  for (let rang = 1; rang <= nombreDeMondes; rang += 1) {
    const centre = camera.y + centreDuMonde(rang, nombreDeMondes, reglages) * camera.echelle;
    const d = Math.abs(centre - yEcran);
    if (d < ecart) {
      ecart = d;
      meilleur = rang;
    }
  }
  return meilleur;
}

// Zone touchable d'un point, en unités de scène : au moins 48 px (58 px pour le boss) à l'écran, jamais moins que la colonie.
export function tailleDeCible(type, echelle, reglages) {
  const boss = type === 'boss';
  const cible = boss ? reglages.cibleBoss : reglages.cibleNiveau;
  const colonie = boss ? reglages.tailleColonieBoss : reglages.tailleColonie;
  return Math.max(cible / echelle, colonie);
}

// Défilement natif de la vue zoomée : le plateau reste posé sur le monde du haut (rang n) et le conteneur défile, comme une page.
// Le monde `rang` est centré quand le conteneur a défilé de `defilementDuMonde` px (0 pour le monde du haut, le plus grand pour le rang 1).
export function defilementDuMonde(dimensions, rang, nombreDeMondes, reglages) {
  return (nombreDeMondes - rang) * reglages.scenePasBoite * echelles(dimensions, reglages).zoom;
}

// Hauteur à faire défiler : du monde du haut au rang 1, plus un écran.
export function hauteurDuDefilement(dimensions, nombreDeMondes, reglages) {
  return defilementDuMonde(dimensions, 1, nombreDeMondes, reglages) + dimensions.hauteur;
}

// Rang du monde le plus proche du centre pour un défilement donné.
export function rangDuDefilement(position, dimensions, nombreDeMondes, reglages) {
  const pas = reglages.scenePasBoite * echelles(dimensions, reglages).zoom;
  if (!(pas > 0)) return nombreDeMondes;
  return Math.min(nombreDeMondes, Math.max(1, nombreDeMondes - Math.round(position / pas)));
}
