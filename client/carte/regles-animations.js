// Règles pures des animations de la carte après une partie (lot 212 § 6.2 à § 6.6) : ce qui a changé entre deux instantanés, les étapes et les annonces.
// Aucun accès à la page ni à l'horloge : l'animateur (animations.js) lit les jetons, résout les cibles et joue les étapes.

export const TEXTES_DES_ANIMATIONS = Object.freeze({
  niveauReussi: 'Niveau réussi · {e} étoile',
  niveauReussiPluriel: 'Niveau réussi · {e} étoiles',
  bossMondeSuivant: "Boss réussi · le monde {n} s'ouvre",
  bossReussi: 'Boss réussi',
  mondeMaitrise: 'Monde {n} maîtrisé',
});

const remplir = (modele, valeurs) => modele.replace(/\{(\w+)\}/g, (_, cle) => String(valeurs[cle]));
const geler = (o) => Object.freeze(o);
// Arrondi des valeurs écrites dans les images (évite 0.30000000000000004 dans un transform).
const arrondi = (n) => Math.round(n * 1000) / 1000;

const ALLUMABLES_AVANT = new Set(['verrou', 'boss-verrou']);
const ALLUMES_APRES = new Set(['ouvert', 'courant', 'boss-ouvert']);

// Deux instantanés se comparent s'ils montrent les étoiles (jamais en mode test) et portent le même index (contenu inchangé pendant la partie).
function comparables(avant, apres) {
  return Boolean(avant && apres && avant.modele && apres.modele
    && avant.modele.etoilesVisibles === true && apres.modele.etoilesVisibles === true
    && avant.index && avant.index === apres.index);
}

function trouverLePoint(modele, idNiveau) {
  for (const monde of modele.mondes) {
    const point = monde.points.find((p) => p.niveau === idNiveau);
    if (point) return { monde, point };
  }
  return null;
}

const etoilesPleines = (point) => (point.dessin === 'colonie' && Number.isInteger(point.etoiles) ? point.etoiles : 0);

// § 6.4 : ce qui a changé pour le niveau de la dernière partie terminée, ou null s'il n'y a rien à animer.
export function transitionsEntre({ avant, apres, niveau } = {}) {
  if (niveau === null || niveau === undefined || niveau === '') return null;
  if (!comparables(avant, apres)) return null;
  const dAvant = trouverLePoint(avant.modele, niveau);
  const dApres = trouverLePoint(apres.modele, niveau);
  if (!dAvant || !dApres) return null;
  const m = dApres.monde;
  const mAvant = avant.modele.mondes.find((x) => x.monde === m.monde);
  if (!mAvant) return null;
  const p = dAvant.point;
  const pp = dApres.point;

  const type = pp.type === 'boss' ? 'boss' : 'niveau';
  const colonie = pp.dessin === 'colonie' && p.dessin !== 'colonie';
  const etoiles = [];
  if (pp.dessin === 'colonie') for (let i = etoilesPleines(p); i < etoilesPleines(pp); i += 1) etoiles.push(i);

  const depuis = mAvant.strie.trace;
  const vers = m.strie.trace;
  const strie = vers > depuis ? geler({ depuis, vers }) : null;

  // Seuls les points de ce monde, dans son ordre ; un monde non ouvert n'allume rien (ses points restent sans toucher).
  const pointsAllumes = m.points
    .filter((q) => q.niveau !== niveau && q.toucher !== 'aucun')
    .filter((q) => {
      const ancien = mAvant.points.find((x) => x.niveau === q.niveau);
      return ancien && ALLUMABLES_AVANT.has(ancien.dessin) && ALLUMES_APRES.has(q.dessin);
    })
    .map((q) => q.niveau);

  const rangSuivant = apres.modele.mondes.findIndex((x) => x.monde === m.monde) + 1;
  const suivant = apres.modele.mondes[rangSuivant] ?? null;
  let boss = null;
  if (pp.dessin === 'boss-reussi' && p.dessin !== 'boss-reussi') {
    const suivantAvant = suivant ? avant.modele.mondes.find((x) => x.monde === suivant.monde) : null;
    const sOuvre = Boolean(suivant && suivantAvant && suivantAvant.couvercle !== null && suivant.couvercle === null);
    boss = geler({ mondeSuivant: sOuvre ? suivant.monde : null });
  }

  const maitrise = m.maitrise === true && mAvant.maitrise !== true;
  const colonies = maitrise
    ? m.points.filter((q) => q.or === true && mAvant.points.find((x) => x.niveau === q.niveau)?.or !== true).map((q) => q.niveau)
    : [];

  if (!colonie && etoiles.length === 0 && strie === null && pointsAllumes.length === 0 && boss === null && !maitrise) return null;

  return geler({
    monde: m.monde,
    niveau,
    type,
    colonie,
    etoiles: geler(etoiles),
    strie,
    pointsAllumes: geler(pointsAllumes),
    boss,
    maitrise,
    colonies: geler(colonies),
    numeros: geler({ monde: m.numero, suivant: suivant ? suivant.numero : null }),
  });
}

function etape(role, cible, images, debut, duree, courbe, trace = false) {
  const e = { role, cible: geler(cible), images: images ? geler(images.map(geler)) : null, debut, duree, courbe };
  if (trace) e.trace = true;
  return geler(e);
}

// § 6.6 : `jetons` est un objet de nombres (ms, échelles, degrés, unités de scène, pourcentages) lus par l'appelant dans jetons.css.
export function etapesApresPartie(t, jetons) {
  const j = jetons;
  const etapes = [];
  const E = (k) => j.etoileDebut + k * j.etoilePas;
  const F = t.etoiles.length > 0 ? E(t.etoiles.length - 1) + j.etoileDuree : 0;
  const R = t.maitrise ? (t.type === 'boss' ? 0 : Math.min(F, j.max - j.refletDuree)) : null;
  let D = null;

  if (t.type === 'niveau') {
    if (t.colonie) {
      etapes.push(etape('colonie', { niveau: t.niveau }, [
        { transform: `scale(${j.colonieEchelleDepart})` },
        { transform: `scale(${j.colonieEchelleRebond})`, offset: 0.7 },
        { transform: 'scale(1)' },
      ], 0, j.colonieDuree, 'courbe-rebond'));
    }
    t.etoiles.forEach((indice, k) => {
      etapes.push(etape('etoile', { niveau: t.niveau, indice }, [
        { opacity: 0, transform: `scale(0) rotate(${j.etoileRotationDepart}deg)` },
        { transform: `scale(${j.etoileEchelleRebond}) rotate(${arrondi(j.etoileRotationDepart * 0.3)}deg)`, offset: 0.7 },
        { opacity: 1, transform: 'scale(1) rotate(0deg)' },
      ], E(k), j.etoileDuree, 'courbe-rebond'));
    });
    if (t.strie) {
      etapes.push(etape('strie', { monde: t.monde }, [
        { strokeDasharray: `${arrondi(t.strie.depuis)} 1` },
        { strokeDasharray: `${arrondi(t.strie.vers)} 1` },
      ], j.strieDebut, j.strieDuree, 'courbe-standard', true));
    }
    for (const niveau of t.pointsAllumes) {
      etapes.push(etape('fantome-point', { niveau }, [{ opacity: 1 }, { opacity: 0 }], j.pointSuivantDebut, j.fonduDuree, 'courbe-standard'));
      etapes.push(etape('point', { niveau }, [{ opacity: 0 }, { opacity: 1 }], j.pointSuivantDebut, j.fonduDuree, 'courbe-standard'));
    }
  } else {
    etapes.push(etape('fantome-point', { niveau: t.niveau }, [{ opacity: 1 }, { opacity: 0 }], 0, j.fonduDuree, 'courbe-standard'));
    const suivant = t.boss?.mondeSuivant ?? null;
    if (suivant) {
      D = t.maitrise ? Math.max(j.descenteDebut, R + j.refletDuree) : j.descenteDebut;
      etapes.push(etape('descente', { monde: suivant }, null, D, j.descenteDuree, 'courbe-standard'));
      const levee = D + j.descenteDuree;
      etapes.push(etape('couvercle-levee', { monde: suivant }, [
        { transform: 'translateY(0px)' },
        { transform: `translateY(${-j.couvercleLevee}px)` },
      ], levee, j.couvercleLeveeDuree, 'courbe-standard'));
      // Le départ emporte la couche qui porte le couvercle déjà levé : levée et départ s'additionnent (vertical : levée puis Y, soit Y − levée au total).
      etapes.push(etape('couvercle-depart', { monde: suivant }, [
        { opacity: 1, transform: 'translate(0px, 0px) rotate(0deg)' },
        { opacity: 0, transform: `translate(${j.couvercleDepartX}px, ${j.couvercleDepartY}px) rotate(${j.couvercleRotation}deg)` },
      ], levee + j.couvercleLeveeDuree, j.couvercleDepartDuree, 'courbe-entree'));
    }
  }

  if (t.maitrise) {
    for (const niveau of t.colonies) {
      // Le boss d'une transition « boss » a déjà son fantôme ; une colonie qui pousse naît en or (pas d'ancien dessin à effacer).
      const dejaCouvert = (t.type === 'boss' && niveau === t.niveau) || (t.colonie && niveau === t.niveau);
      if (!dejaCouvert) etapes.push(etape('fantome-or', { niveau }, [{ opacity: 1 }, { opacity: 0 }], R, j.fonduDuree, 'courbe-standard'));
    }
    for (const niveau of t.colonies) {
      etapes.push(etape('reflet', { niveau }, [
        { transform: `translateX(${j.refletDepart}%)` },
        { transform: `translateX(${j.refletArrivee}%)` },
      ], R, j.refletDuree, 'courbe-standard'));
    }
  }

  const dureeTotale = etapes.reduce((m, e) => Math.max(m, e.debut + e.duree), 0);
  return geler({
    etapes: geler(etapes),
    debuts: geler({ annonce: j.annonceDebut, descente: D, reflet: R }),
    dureeTotale,
  });
}

// § 6.5 : les annonces, dans l'ordre de leurs débuts ; une plus tardive remplace la précédente (règle d'`annoncer`).
export function annoncesApresPartie(t, debuts) {
  const annonces = [];
  if (t.type === 'niveau' && t.colonie) {
    const e = t.etoiles.length;
    annonces.push({ texte: remplir(e >= 2 ? TEXTES_DES_ANIMATIONS.niveauReussiPluriel : TEXTES_DES_ANIMATIONS.niveauReussi, { e }), debut: debuts.annonce });
  }
  if (t.type === 'boss' && t.boss) {
    if (t.boss.mondeSuivant) annonces.push({ texte: remplir(TEXTES_DES_ANIMATIONS.bossMondeSuivant, { n: t.numeros.suivant }), debut: debuts.descente });
    else if (!t.maitrise) annonces.push({ texte: TEXTES_DES_ANIMATIONS.bossReussi, debut: 0 });
  }
  if (t.maitrise) annonces.push({ texte: remplir(TEXTES_DES_ANIMATIONS.mondeMaitrise, { n: t.numeros.monde }), debut: debuts.reflet });
  annonces.sort((a, b) => a.debut - b.debut);
  return geler(annonces.map(geler));
}

// Avancement sur une courbe CSS `cubic-bezier(x1, y1, x2, y2)` (lue dans jetons.css) : p de 0 à 1 → position de 0 à 1.
// Sert à la descente de la caméra, conduite par le script (le défilement doux du navigateur a sa propre durée).
export function positionSurLaCourbe(courbe, p) {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  const m = /cubic-bezier\(([^)]+)\)/.exec(courbe ?? '');
  if (!m) return p;
  const [x1, y1, x2, y2] = m[1].split(',').map(Number);
  const bezier = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let bas = 0;
  let haut = 1;
  for (let i = 0; i < 30; i += 1) {
    const milieu = (bas + haut) / 2;
    if (bezier(x1, x2, milieu) < p) bas = milieu;
    else haut = milieu;
  }
  return bezier(y1, y2, (bas + haut) / 2);
}
