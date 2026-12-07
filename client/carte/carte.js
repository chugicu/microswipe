// La carte (lot 202 § 6.12) : dessine l'état d'une source dans un conteneur, gère la caméra (vue zoomée, pile) et branche les gestes.
// Elle ne décide rien : ouverture, étoiles et niveau courant viennent de l'état de la source.
import { annoncer as annoncerParDefaut } from '../design/annonce.js';
import { lireDuree, lireLongueur, lireNombre, mouvementReduit, surMouvementReduit } from '../design/mouvement.js';
import { barresVisibles as barresVisiblesParDefaut, basculerBarres, definirTitreDeLaCarte, definirTotalEtoiles, evenements as evenementsDesBarresParDefaut } from '../navigation/barres.js';
import { definirEcran } from '../navigation/routeur.js';
import { actionDuNiveau, definirSourceDeLaCarte, evenements as evenementsDeSource, sourceDeLaCarte, sourceProvisoire } from './source.js';
import { bornesDeLaPile, cameraPile, cameraZoomee, centreDuMonde, defilementCentreSur, dispositionDeLaPile, echelles, mondeApresGlissement, mondeLePlusProche } from './camera.js';
import { construireLaScene, construireLeBoutonTousLesMondes } from './dessin.js';
import { installerLesGestes } from './gestes.js';
import { modeleDeLaCarte, TEXTES_DE_LA_CARTE } from './regles-carte.js';

function lireLesReglages() {
  return {
    boiteZoomPart: lireNombre('--boite-zoom-part'),
    boiteZoomHauteur: lireNombre('--boite-zoom-hauteur'),
    boiteZoomMax: lireLongueur('--boite-zoom-max'),
    boitePilePart: lireNombre('--boite-pile-part'),
    boitePileMax: lireLongueur('--boite-pile-max'),
    resumePileMax: lireLongueur('--resume-pile-max'),
    cibleNiveau: lireLongueur('--cible-niveau'),
    cibleBoss: lireLongueur('--cible-boss'),
    glissementChangementMonde: lireLongueur('--glissement-changement-monde'),
    partElastique: lireNombre('--part-elastique'),
    seuilGlissement: lireLongueur('--seuil-glissement'),
    seuilPincement: lireNombre('--seuil-pincement'),
    margePile: lireLongueur('--marge-pile'),
    dureeCamera: lireDuree('--duree-camera'),
    sceneBoite: lireLongueur('--scene-boite'),
    scenePasBoite: lireLongueur('--scene-pas-boite'),
    sceneGaucheBoite: lireLongueur('--scene-gauche-boite'),
    tailleColonie: lireLongueur('--taille-colonie'),
    tailleColonieBoss: lireLongueur('--taille-colonie-boss'),
    espacement: lireLongueur('--esp-4'),
  };
}

export function creerCarte(conteneur, dependances = {}) {
  const deps = {
    basculerBarres,
    definirTitreDeLaCarte,
    definirTotalEtoiles,
    evenementsDesBarres: evenementsDesBarresParDefaut,
    barresVisibles: barresVisiblesParDefaut,
    annoncer: annoncerParDefaut,
    ...dependances,
  };
  const reglages = lireLesReglages();

  const racine = document.createElement('div');
  racine.className = 'carte';
  racine.setAttribute('role', 'region');
  racine.setAttribute('aria-label', 'Carte');
  racine.dataset.vue = 'zoom';
  conteneur.append(racine);

  let lecture = null;
  let modele = modeleDeLaCarte({});
  let scene = null;
  let bas = null;
  let vue = 'zoom';
  let mondeAffiche = null; // identifiant du monde centré
  let decalage = 0;
  let defilement = 0;
  let dimensions = { largeur: 0, hauteur: 0 };
  let desabonnerLaSource = () => {};
  let echelleZoom = 1;
  let premierDessin = true; // la caméra posée au dessin ne bouge pas : rien à figer

  const nombreDeMondes = () => modele.mondes.length;
  const rangAffiche = () => {
    const monde = modele.mondes.find((m) => m.monde === mondeAffiche);
    return monde ? monde.rang : 1;
  };
  const centre = (rang) => centreDuMonde(rang, nombreDeMondes(), reglages);

  function lireLaSource() {
    if (dependances.source) return dependances.source;
    return sourceDeLaCarte();
  }

  // --- Caméra ---

  // Ondes du niveau courant et éclats dorés : figés tant que la caméra bouge (et un instant après), pour laisser le téléphone à la seule caméra.
  // Pas d'attribut sur la racine : il ferait recalculer le style de toute la scène. Seules les animations CSS en boucle sont touchées.
  let animationsFigees = [];
  let minuteurDeReprise = 0;
  function figerPendantLaCamera() {
    if (animationsFigees.length === 0) {
      animationsFigees = racine.getAnimations({ subtree: true })
        .filter((animation) => animation instanceof CSSAnimation && animation.playState === 'running');
      animationsFigees.forEach((animation) => animation.pause());
    }
    clearTimeout(minuteurDeReprise);
    minuteurDeReprise = setTimeout(() => {
      animationsFigees.forEach((animation) => animation.play());
      animationsFigees = [];
    }, reglages.dureeCamera + 80);
  }

  function appliquerLaCamera() {
    if (!scene) return;
    if (scene.plateau.isConnected && !premierDessin) figerPendantLaCamera();
    const n = nombreDeMondes();
    const camera = vue === 'zoom' ? cameraZoomee(dimensions, rangAffiche(), decalage, n, reglages) : cameraPile(dimensions, defilement, n, reglages);
    scene.plateau.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.echelle})`;
    scene.resumes.style.transform = `translateY(${vue === 'pile' ? camera.y : 0}px)`;
    return camera;
  }

  function appliquerLaVue() {
    racine.dataset.vue = vue;
    const zoom = vue === 'zoom';
    if (scene) {
      scene.resumes.inert = zoom;
      for (const [id, m] of scene.mondes) {
        const actif = zoom && id === mondeAffiche;
        m.racine.dataset.centre = actif ? 'oui' : 'non';
        m.boutons.forEach((b) => {
          b.tabIndex = actif ? 0 : -1;
          if (actif) b.removeAttribute('aria-hidden');
          else b.setAttribute('aria-hidden', 'true');
          b.inert = !actif || !modele.mondes.find((x) => x.monde === id).ouvert;
        });
      }
    }
    if (bas) {
      bas.bas.inert = !zoom;
    }
    const monde = modele.mondes.find((m) => m.monde === mondeAffiche);
    deps.definirTitreDeLaCarte(zoom ? (monde ? monde.titre : null) : TEXTES_DE_LA_CARTE.tousLesMondes);
  }

  // Mouvement réduit : la caméra change d'un coup, sous un fondu court.
  function fondu() {
    if (mouvementReduit() && scene) {
      scene.plateau.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-courte') });
    }
  }

  // La caméra part la première : la mise à jour des boutons (inert, aria, tabIndex de tous les points) coûte plusieurs images sur téléphone
  // et retardait le départ de la transition. Elle suit deux images plus tard, quand la transition tourne déjà sur le compositeur.
  let vueEnAttente = 0;
  function appliquerLaVueApres() {
    const jeton = ++vueEnAttente;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (jeton === vueEnAttente) appliquerLaVue();
    }));
  }

  function aller(rang, { avecFondu = false, differe = false, sortie = false } = {}) {
    const monde = modele.mondes[rang - 1];
    if (!monde) return;
    // Après un geste du doigt la carte part déjà vite : la courbe de sortie (vive puis douce) prolonge le geste au lieu de repartir de zéro (mouvement « en deux temps »).
    const courbe = sortie ? 'var(--courbe-sortie)' : '';
    scene.plateau.style.transitionTimingFunction = courbe;
    scene.resumes.style.transitionTimingFunction = courbe;
    mondeAffiche = monde.monde;
    decalage = 0;
    appliquerLaCamera();
    if (differe) appliquerLaVueApres();
    else { vueEnAttente += 1; appliquerLaVue(); }
    if (avecFondu) fondu();
  }

  function zoomerSur(rang) {
    if (!modele.mondes[rang - 1]) return;
    vue = 'zoom';
    aller(rang, { avecFondu: true });
  }

  function dezoomer() {
    if (vue === 'pile' || nombreDeMondes() === 0) return;
    vue = 'pile';
    defilement = defilementCentreSur(dimensions, rangAffiche(), nombreDeMondes(), reglages);
    appliquerLaVue();
    appliquerLaCamera();
    fondu();
  }

  // --- Dessin ---

  function mesurer() {
    dimensions = { largeur: racine.clientWidth, hauteur: racine.clientHeight };
    echelleZoom = echelles(dimensions, reglages).zoom;
  }

  function dessiner() {
    const precedent = mondeAffiche;
    lecture = lireLaSource()?.lire() ?? null;
    modele = lecture ? modeleDeLaCarte({ etat: lecture.etat, index: lecture.index, apparence: lecture.apparence, etoilesVisibles: lecture.etoilesVisibles }) : modeleDeLaCarte({});
    mesurer();
    racine.replaceChildren();
    scene = null;
    bas = null;
    if (nombreDeMondes() > 0 && dimensions.largeur > 0) {
      const disposition = dispositionDeLaPile(dimensions, reglages);
      scene = construireLaScene({ modele, reglages: { ...reglages, echelleZoom }, disposition, centreDuMonde: centre });
      bas = construireLeBoutonTousLesMondes();
      bas.bouton.addEventListener('click', dezoomer);
      bas.bas.dataset.barres = deps.barresVisibles() ? 'visibles' : 'cachees';
      racine.append(scene.plateau, scene.resumes, bas.bas);
    }
    // Le monde affiché est gardé s'il existe encore ; sinon (ou au premier dessin) la carte s'ouvre sur le monde à ouvrir.
    const existe = modele.mondes.some((m) => m.monde === precedent);
    mondeAffiche = existe ? precedent : modele.mondeAOuvrir;
    if (!existe) vue = 'zoom';
    deps.definirTotalEtoiles(lecture && modele.etoilesVisibles ? lecture.etat.totalEtoiles : null);
    // Aucune animation au redessin : la transition est coupée le temps de poser la caméra.
    if (scene) scene.plateau.style.transition = 'none';
    appliquerLaVue();
    premierDessin = true;
    appliquerLaCamera();
    premierDessin = false;
    if (scene) {
      void scene.plateau.offsetWidth;
      scene.plateau.style.transition = '';
    }
  }

  function abonnerLaSource() {
    desabonnerLaSource();
    const source = lireLaSource();
    desabonnerLaSource = source ? source.ecouter(dessiner) : () => {};
  }

  // --- Contrôle pour les gestes ---

  const controle = {
    reglages,
    vue: () => vue,
    mondeAffiche: rangAffiche,
    pointsActifs() {
      if (vue !== 'zoom' || !scene) return [];
      const m = scene.mondes.get(mondeAffiche);
      return m ? [...m.boutons.values()].filter((b) => b.dataset.toucher !== 'aucun') : [];
    },
    debuterGlissement() {
      // Un glissement pendant une transition de caméra la reprend où elle en est.
      if (!scene) return;
      const courant = new DOMMatrix(getComputedStyle(scene.plateau).transform);
      const cible = vue === 'zoom' ? cameraZoomee(dimensions, rangAffiche(), 0, nombreDeMondes(), reglages) : cameraPile(dimensions, defilement, nombreDeMondes(), reglages);
      // Transition coupée en ligne, sans attribut sur la racine : un attribut changé sur la racine fait recalculer le style de toute la scène (≈ 140 ms sur iPhone, vu sur vidéo), au début et à la fin du geste.
      scene.plateau.style.transition = 'none';
      scene.resumes.style.transition = 'none';
      if (vue === 'zoom') decalage = courant.f - cible.y;
      else defilement = courant.f;
      controle.depart = decalage;
      controle.dernier = 0;
      appliquerLaCamera();
    },
    glisser(dy) {
      if (vue === 'zoom') {
        decalage = dy + controle.depart;
        appliquerLaCamera();
      } else {
        controle.defiler(dy - (controle.dernier ?? 0));
        controle.dernier = dy;
      }
    },
    finirGlissement(dy) {
      controle.dernier = 0;
      if (scene) {
        scene.plateau.style.transition = '';
        scene.resumes.style.transition = '';
      }
      if (vue === 'zoom') {
        const cible = mondeApresGlissement(rangAffiche(), dy, nombreDeMondes(), reglages.glissementChangementMonde);
        aller(cible, { differe: true, sortie: true });
      } else {
        const { minimum, maximum } = bornesDeLaPile(dimensions, nombreDeMondes(), reglages);
        defilement = Math.min(maximum, Math.max(minimum, defilement));
        appliquerLaCamera();
      }
    },
    defiler(dy) {
      defilement += dy;
      appliquerLaCamera();
    },
    reveler(rang) {
      defilement = defilementCentreSur(dimensions, rang, nombreDeMondes(), reglages);
      appliquerLaCamera();
    },
    zoomerSur,
    dezoomer,
    basculer: () => deps.basculerBarres(),
    rangLePlusProche(yEcran) {
      const camera = cameraPile(dimensions, defilement, nombreDeMondes(), reglages);
      return mondeLePlusProche(yEcran - racine.getBoundingClientRect().top, camera, nombreDeMondes(), reglages);
    },
    changerDeMonde(delta) {
      const cible = Math.min(nombreDeMondes(), Math.max(1, rangAffiche() + delta));
      if (cible !== rangAffiche()) aller(cible, { differe: true });
    },
    activerPoint(bouton) {
      const mode = bouton.dataset.toucher;
      if (mode === 'annonce') deps.annoncer(TEXTES_DE_LA_CARTE.niveauVerrouilleAnnonce);
      else if (mode === 'action') {
        const action = actionDuNiveau();
        const monde = modele.mondes.find((m) => m.monde === bouton.dataset.monde);
        const point = monde?.points.find((p) => p.niveau === bouton.dataset.niveau);
        if (action && point) {
          action({ niveau: point.niveau, monde: monde.monde, etat: point.etat, type: point.type, element: bouton.querySelector('.point-corps'), etatDeLaCarte: lecture?.etat });
        }
      }
    },
  };

  installerLesGestes(racine, controle);

  // --- Branchements ---

  const observateur = new ResizeObserver(() => {
    if (racine.clientWidth === dimensions.largeur && racine.clientHeight === dimensions.hauteur) return;
    dessiner();
  });
  observateur.observe(racine);

  const surBarres = (e) => {
    if (bas) bas.bas.dataset.barres = e.detail?.visibles ? 'visibles' : 'cachees';
  };
  deps.evenementsDesBarres.addEventListener('barres-change', surBarres);
  surMouvementReduit(() => appliquerLaCamera());
  const surSource = () => { abonnerLaSource(); dessiner(); };
  if (!dependances.source) evenementsDeSource.addEventListener('source-change', surSource);

  abonnerLaSource();
  dessiner();

  return {
    zoomerSur(idMonde) {
      const monde = modele.mondes.find((m) => m.monde === idMonde);
      if (monde) zoomerSur(monde.rang);
    },
    dezoomer,
    vue: () => vue,
    mondeAffiche: () => mondeAffiche,
    elementDuPoint: (idNiveau) => {
      for (const m of scene?.mondes.values() ?? []) {
        const bouton = m.boutons.get(idNiveau);
        if (bouton) return bouton.querySelector('.point-corps');
      }
      return null;
    },
    elementDuMonde: (idMonde) => scene?.mondes.get(idMonde)?.racine ?? null,
    redessiner: dessiner,
    modele: () => modele,
  };
}

// Branche la carte sur l'écran « carte » de la navigation et pose la source provisoire (tout ouvert, avant le lot 208).
export function demarrerCarte() {
  definirEcran('carte', (conteneur) => creerCarte(conteneur));
  definirSourceDeLaCarte(sourceProvisoire());
}
