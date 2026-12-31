// La carte (lot 202 § 6.12) : dessine l'état d'une source dans un conteneur, gère la caméra (vue zoomée, pile) et branche les gestes.
// Elle ne décide rien : ouverture, étoiles et niveau courant viennent de l'état de la source.
import { annoncer as annoncerParDefaut } from '../design/annonce.js';
import { lireDuree, lireJeton, lireLongueur, lireNombre, mouvementReduit, surMouvementReduit } from '../design/mouvement.js';
import { barresVisibles as barresVisiblesParDefaut, basculerBarres, definirTitreDeLaCarte, definirTotalEtoiles, evenements as evenementsDesBarresParDefaut } from '../navigation/barres.js';
import { evenementsDuStyle } from '../design/style-des-dessins.js';
import { definirEcran } from '../navigation/routeur.js';
import { signalerAuSon } from '../son/signal.js';
import { actionDuNiveau, definirSourceDeLaCarte, evenements as evenementsDeSource, sourceDeLaCarte } from './source.js';
import { bornesDeLaPile, cameraPile, cameraZoomee, centreDuMonde, defilementCentreSur, defilementDuMonde, dispositionDeLaPile, echelles, hauteurDuDefilement, mondeApresGlissement, mondeLePlusProche, rangDuDefilement } from './camera.js';
import { construireLaScene, construireLeBoutonTousLesMondes, construireLeDefilement, dessinerLeCorpsDuPoint, dessinerLeCouvercle, dessinerLesObjets } from './dessin.js';
import { installerLesGestes } from './gestes.js';
import { modeleDeLaCarte, TEXTES_DE_LA_CARTE } from './regles-carte.js';
import { positionSurLaCourbe } from './regles-animations.js';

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

// Lot 307 : le message « sans contenu » vient du chargeur du jeu ; les modules sont chargés à la demande (ils touchent la page).
// Rend (surReessayer) → message | null, une fois le chargeur prêt ; une page de vérification peut fournir la sienne.
let fabriqueDuMessageChargee = null;
function fabriqueDuMessageParDefaut() {
  if (!fabriqueDuMessageChargee) {
    fabriqueDuMessageChargee = Promise.all([import('../contenu/demarrage.js'), import('../contenu/message-sans-contenu.js')]).then(
      async ([demarrage, message]) => {
        const chargeur = demarrage.contenuDuJeu();
        if (!chargeur) return null;
        await chargeur.pret;
        return () => message.creerMessageSansContenu({ chargeur, surReessayer: () => demarrage.reessayerLeContenu() });
      }
    ).catch((erreur) => { console.error(erreur); return null; });
  }
  return fabriqueDuMessageChargee;
}

export function creerCarte(conteneur, dependances = {}) {
  const deps = {
    basculerBarres,
    definirTitreDeLaCarte,
    definirTotalEtoiles,
    evenementsDesBarres: evenementsDesBarresParDefaut,
    barresVisibles: barresVisiblesParDefaut,
    annoncer: annoncerParDefaut,
    fabriqueDuMessage: dependances.source ? () => null : fabriqueDuMessageParDefaut,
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
  let ajouts = []; // fantômes et calques posés par les animations (lot 212), retirés à la fin ou au redessin
  let modele = modeleDeLaCarte({});
  let scene = null;
  let bas = null;
  let vue = 'zoom';
  let mondeAffiche = null; // identifiant du monde centré
  let defilement = 0;
  let dimensions = { largeur: 0, hauteur: 0 };
  let desabonnerLaSource = () => {};
  let echelleZoom = 1;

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

  // Vue zoomée : le défilement est celui du système (conteneur .carte-defilement, aimanté monde par monde) ; le plateau reste posé sur le monde du haut
  // et le conteneur défile. Le doigt, l'inertie et l'aimantation sont ceux d'iOS, hors du script : c'est la seule façon d'avoir un mouvement aussi fluide
  // que le reste du téléphone (essais du 7 décembre, versions 15 à 27). La pile et les passages zoom ↔ pile restent conduits par la caméra (transition CSS).
  // Au repos, les transitions CSS du plateau et des résumés sont coupées en ligne ; un mouvement de caméra les rallume le temps de la caméra (mouvementCss).
  // Jamais d'attribut sur la racine pendant un mouvement (recalcul de toute la scène).
  let defile = null;
  let natif = false; // le conteneur défile (vue zoomée posée)
  let descente = null; // lot 212 : descente de la caméra conduite par le script { image, arrivee }
  let pilotee = false;
  let minuteurDeTransition = 0;
  let minuteurDeZoom = 0;
  function piloter(oui) {
    if (!scene || pilotee === oui) return;
    pilotee = oui;
    scene.plateau.style.transition = oui ? 'none' : '';
    scene.resumes.style.transition = oui ? 'none' : '';
  }
  function mouvementCss() {
    piloter(false);
    clearTimeout(minuteurDeTransition);
    minuteurDeTransition = setTimeout(() => piloter(true), reglages.dureeCamera + 80);
  }
  function couperLesTransitions() {
    clearTimeout(minuteurDeTransition);
    piloter(true);
  }

  function poserLeDefilement(oui) {
    natif = oui;
    if (defile) defile.dataset.defilement = oui ? 'natif' : 'fixe';
  }

  function appliquerLaCamera() {
    if (!scene) return;
    const n = nombreDeMondes();
    let camera;
    if (vue === 'pile') camera = cameraPile(dimensions, defilement, n, reglages);
    else camera = cameraZoomee(dimensions, natif ? n : rangAffiche(), 0, n, reglages);
    scene.plateau.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.echelle})`;
    scene.resumes.style.transform = `translateY(${vue === 'pile' ? camera.y : 0}px)`;
    return camera;
  }

  let mondeDeLaVue = null;
  function appliquerLaVue() {
    racine.dataset.vue = vue;
    const zoom = vue === 'zoom';
    mondeDeLaVue = zoom ? mondeAffiche : null;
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
    signalerAuSon('monde', { monde: monde?.monde ?? null, rang: monde?.rang ?? null, vue }); // lot 713 : la musique suit le monde
  }

  // Mouvement réduit : la caméra change d'un coup, sous un fondu court.
  function fondu() {
    if (mouvementReduit() && scene) {
      scene.plateau.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-courte') });
    }
  }

  // La mise à jour des boutons (inert, aria, tabIndex de tous les points) coûte plusieurs images sur téléphone : elle suit deux images après le départ du mouvement.
  let vueEnAttente = 0;
  function appliquerLaVueApres() {
    const jeton = ++vueEnAttente;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (jeton === vueEnAttente) appliquerLaVue();
    }));
  }

  // Fin du zoom : la caméra est sur le monde ; dans la même image, le plateau se pose sur le monde du haut et le conteneur défile jusqu'au monde.
  function passerEnNatif() {
    clearTimeout(minuteurDeZoom);
    if (!scene || vue !== 'zoom') return;
    couperLesTransitions();
    poserLeDefilement(true);
    appliquerLaCamera();
    defile.scrollTop = defilementDuMonde(dimensions, rangAffiche(), nombreDeMondes(), reglages);
  }

  // Quitter le défilement natif : le plateau reprend en transformation la position que le défilement lui donnait, puis le conteneur revient à 0, dans la même image.
  function quitterLeNatif() {
    if (!natif || !scene) return;
    couperLesTransitions();
    const base = cameraZoomee(dimensions, nombreDeMondes(), 0, nombreDeMondes(), reglages);
    const y = base.y - defile.scrollTop;
    scene.plateau.style.transform = `translate(${base.x}px, ${y}px) scale(${base.echelle})`;
    poserLeDefilement(false);
    defile.scrollTop = 0;
    getComputedStyle(scene.plateau).transform; // point de départ de la transition qui suit
  }

  // Changer de monde dans la vue zoomée (molette, clavier, focus, glissement à la souris) : défilement doux du conteneur.
  let defilementProgramme = false;
  function allerAuMonde(rang) {
    const monde = modele.mondes[rang - 1];
    if (!monde || !scene) return;
    mondeAffiche = monde.monde;
    if (!natif) {
      // Zoom encore en cours : la caméra vise le nouveau monde, le défilement natif reprend à l'arrivée.
      mouvementCss();
      appliquerLaCamera();
      appliquerLaVueApres();
      clearTimeout(minuteurDeZoom);
      minuteurDeZoom = setTimeout(passerEnNatif, reglages.dureeCamera + 30);
      return;
    }
    defilementProgramme = true;
    const reduit = mouvementReduit();
    defile.scrollTo({ top: defilementDuMonde(dimensions, rang, nombreDeMondes(), reglages), behavior: reduit ? 'instant' : 'smooth' });
    if (reduit) fondu();
    attendreLArret();
  }

  function zoomerSur(rang) {
    if (!modele.mondes[rang - 1]) return;
    arreterLaDescente();
    if (vue === 'zoom' && natif) { allerAuMonde(rang); return; }
    vue = 'zoom';
    mondeAffiche = modele.mondes[rang - 1].monde;
    mouvementCss();
    appliquerLaCamera();
    appliquerLaVue();
    fondu();
    clearTimeout(minuteurDeZoom);
    if (mouvementReduit()) passerEnNatif();
    else minuteurDeZoom = setTimeout(passerEnNatif, reglages.dureeCamera + 30);
  }

  // Lot 212 : descente de la caméra après un boss, à la durée donnée (le défilement doux du navigateur a sa propre durée, trop rapide).
  // Le script conduit le défilement, sans aimant ; un toucher la termine d'un coup (comme il passe l'enchaînement).
  function arreterLaDescente({ jusquAuBout = false } = {}) {
    if (!descente) return;
    cancelAnimationFrame(descente.image);
    if (jusquAuBout) defile.scrollTop = descente.arrivee;
    descente = null;
    if (jusquAuBout) arret();
  }
  function descendreVers(rang, duree) {
    const monde = modele.mondes[rang - 1];
    if (!monde || !scene) return;
    if (vue !== 'zoom' || !natif || mouvementReduit()) { zoomerSur(rang); return; }
    arreterLaDescente();
    arreterLaSouris();
    clearTimeout(minuteurDArret);
    mondeAffiche = monde.monde;
    defilementProgramme = true;
    defile.style.scrollSnapType = 'none';
    const depart = defile.scrollTop;
    const arrivee = defilementDuMonde(dimensions, rang, nombreDeMondes(), reglages);
    const courbe = lireJeton('--courbe-standard');
    const t0 = performance.now();
    const image = (t) => {
      const p = Math.min(1, Math.max(0, (t - t0) / duree));
      defile.scrollTop = depart + (arrivee - depart) * positionSurLaCourbe(courbe, p);
      if (p < 1) descente.image = requestAnimationFrame(image);
      else arreterLaDescente({ jusquAuBout: true });
    };
    descente = { image: requestAnimationFrame(image), arrivee };
  }

  // Lot 212 § 6.9 : la caméra va au monde d'un coup, sans transition (avant un enchaînement, ou à sa fin s'il a été passé).
  function zoomerDUnCoup(rang) {
    if (!modele.mondes[rang - 1] || !scene) return;
    arreterLaDescente();
    clearTimeout(minuteurDeZoom);
    arreterLaSouris();
    vue = 'zoom';
    mondeAffiche = modele.mondes[rang - 1].monde;
    defilementProgramme = false;
    couperLesTransitions();
    appliquerLaVue();
    passerEnNatif();
  }

  function dezoomer() {
    if (vue === 'pile' || nombreDeMondes() === 0) return;
    arreterLaDescente();
    clearTimeout(minuteurDeZoom);
    arreterLaSouris();
    quitterLeNatif();
    vue = 'pile';
    mouvementCss();
    defilement = defilementCentreSur(dimensions, rangAffiche(), nombreDeMondes(), reglages);
    appliquerLaVue();
    appliquerLaCamera();
    fondu();
  }

  // --- Défilement natif : monde affiché ---
  // Pendant le défilement, seul le monde affiché change ; les boutons et le titre suivent quand tout est arrêté.
  let minuteurDArret = 0;
  const ARRET = 150; // ms sans défilement : arrêté (Safari sans « scrollend »)

  function surDefilement() {
    if (!natif) return;
    if (!defilementProgramme && !souris) {
      const monde = modele.mondes[rangDuDefilement(defile.scrollTop, dimensions, nombreDeMondes(), reglages) - 1];
      if (monde) mondeAffiche = monde.monde;
    }
    attendreLArret();
  }

  function attendreLArret() {
    clearTimeout(minuteurDArret);
    minuteurDArret = setTimeout(arret, ARRET);
  }

  function arret() {
    clearTimeout(minuteurDArret);
    if (souris || descente || !natif || vue !== 'zoom') return;
    defilementProgramme = false;
    const monde = modele.mondes[rangDuDefilement(defile.scrollTop, dimensions, nombreDeMondes(), reglages) - 1];
    if (monde) mondeAffiche = monde.monde;
    if (defile.style.scrollSnapType) defile.style.scrollSnapType = '';
    if (mondeAffiche !== mondeDeLaVue) appliquerLaVue();
  }

  // --- Glissement à la souris (vue zoomée) ---
  // La souris ne fait pas défiler le conteneur : le script le fait suivre, sans aimantation, puis l'amène au monde visé au relâchement.
  let souris = null;
  function arreterLaSouris() {
    if (!souris) return;
    cancelAnimationFrame(souris.image);
    souris = null;
  }

  // --- Pile : une seule écriture par image, quel que soit le nombre d'événements du doigt ---
  let imageEnAttente = 0;

  // --- Dessin ---

  function mesurer() {
    dimensions = { largeur: racine.clientWidth, hauteur: racine.clientHeight };
    echelleZoom = echelles(dimensions, reglages).zoom;
  }

  function dessiner() {
    const precedent = mondeAffiche;
    const fermesAvant = new Set((modele?.mondes ?? []).filter((m) => !m.ouvert).map((m) => m.monde));
    if (imageEnAttente) { cancelAnimationFrame(imageEnAttente); imageEnAttente = 0; }
    arreterLaSouris();
    if (descente) { cancelAnimationFrame(descente.image); descente = null; }
    clearTimeout(minuteurDeZoom);
    clearTimeout(minuteurDArret);
    defilementProgramme = false;
    lecture = lireLaSource()?.lire() ?? null;
    modele = lecture ? modeleDeLaCarte({ etat: lecture.etat, index: lecture.index, apparence: lecture.apparence, etoilesVisibles: lecture.etoilesVisibles }) : modeleDeLaCarte({});
    mesurer();
    racine.replaceChildren();
    ajouts = [];
    scene = null;
    bas = null;
    defile = null;
    natif = false;
    if (nombreDeMondes() > 0 && dimensions.largeur > 0) {
      const disposition = dispositionDeLaPile(dimensions, reglages);
      scene = construireLaScene({ modele, reglages: { ...reglages, echelleZoom }, disposition, centreDuMonde: centre });
      bas = construireLeBoutonTousLesMondes();
      bas.bouton.addEventListener('click', dezoomer);
      bas.bas.dataset.barres = deps.barresVisibles() ? 'visibles' : 'cachees';
      defile = construireLeDefilement({
        plateau: scene.plateau,
        hauteur: hauteurDuDefilement(dimensions, nombreDeMondes(), reglages),
        aimants: modele.mondes.map((m) => defilementDuMonde(dimensions, m.rang, nombreDeMondes(), reglages)),
      });
      defile.addEventListener('scroll', surDefilement, { passive: true });
      defile.addEventListener('scrollend', arret);
      // Un toucher, un clic ou la molette pendant la descente (lot 212) : la caméra arrive d'un coup, le geste part de là.
      for (const type of ['pointerdown', 'wheel']) defile.addEventListener(type, () => arreterLaDescente({ jusquAuBout: true }), { capture: true, passive: true });
      racine.append(defile, scene.resumes, bas.bas);
    }
    // Le monde affiché est gardé s'il existe encore ; sinon (ou au premier dessin) la carte s'ouvre sur le monde à ouvrir.
    const existe = modele.mondes.some((m) => m.monde === precedent);
    // Un monde qui vient de s'ouvrir et qui porte le niveau courant devient le monde affiché, zoomé (lot 208 § 6.9).
    const vientDOuvrir = existe && precedent !== modele.mondeAOuvrir && fermesAvant.has(modele.mondeAOuvrir);
    mondeAffiche = existe && !vientDOuvrir ? precedent : modele.mondeAOuvrir;
    if (!existe || vientDOuvrir) vue = 'zoom';
    poserLeMessage();
    deps.definirTotalEtoiles(lecture && modele.etoilesVisibles ? lecture.etat.totalEtoiles : null);
    // Aucune animation au redessin : la transition est coupée le temps de poser la caméra.
    pilotee = false;
    couperLesTransitions();
    appliquerLaVue();
    if (vue === 'zoom') passerEnNatif();
    else { poserLeDefilement(false); appliquerLaCamera(); }
  }

  // Sans paquet, la paillasse porte le message du lot 307 en son centre ; dès que l'index existe, il est retiré.
  let message = null;
  let fabriqueDuMessage = null;
  function poserLeMessage() {
    if (lecture && lecture.index) {
      if (message) { message.detruire(); message = null; }
      return;
    }
    if (!fabriqueDuMessage) return;
    if (!message) message = fabriqueDuMessage();
    message.element.classList.add('carte-sans-contenu');
    racine.append(message.element);
    message.mettreAJour();
  }
  Promise.resolve(deps.fabriqueDuMessage()).then((fabrique) => {
    if (typeof fabrique !== 'function') return;
    fabriqueDuMessage = fabrique;
    poserLeMessage();
  });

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
    // Glissement conduit par le script : la pile au doigt, la vue zoomée à la souris seulement (au doigt, le défilement est natif).
    debuterGlissement() {
      if (!scene) return;
      if (vue === 'zoom') {
        if (!natif) passerEnNatif();
        arreterLaSouris();
        clearTimeout(minuteurDArret);
        defilementProgramme = false;
        defile.style.scrollSnapType = 'none';
        souris = { depart: defile.scrollTop, rang: rangAffiche(), dy: 0, image: 0 };
        return;
      }
      // Un glissement pendant un mouvement de caméra le reprend où il en est.
      const courant = new DOMMatrix(getComputedStyle(scene.plateau).transform);
      couperLesTransitions();
      defilement = courant.f;
      controle.dernier = 0;
      appliquerLaCamera();
    },
    glisser(dy) {
      if (vue === 'zoom') {
        if (!souris) return;
        souris.dy = dy;
        if (!souris.image) souris.image = requestAnimationFrame(() => { if (!souris) return; souris.image = 0; defile.scrollTop = souris.depart - souris.dy; });
        return;
      }
      defilement += dy - (controle.dernier ?? 0);
      controle.dernier = dy;
      if (!imageEnAttente) imageEnAttente = requestAnimationFrame(() => { imageEnAttente = 0; appliquerLaCamera(); });
    },
    finirGlissement(dy) {
      if (vue === 'zoom') {
        if (!souris) return;
        const cible = mondeApresGlissement(souris.rang, dy, nombreDeMondes(), reglages.glissementChangementMonde);
        arreterLaSouris();
        allerAuMonde(cible);
        return;
      }
      if (imageEnAttente) { cancelAnimationFrame(imageEnAttente); imageEnAttente = 0; }
      controle.dernier = 0;
      mouvementCss();
      const { minimum, maximum } = bornesDeLaPile(dimensions, nombreDeMondes(), reglages);
      defilement = Math.min(maximum, Math.max(minimum, defilement));
      appliquerLaCamera();
    },
    defiler(dy) {
      mouvementCss();
      defilement += dy;
      appliquerLaCamera();
    },
    reveler(rang) {
      mouvementCss();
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
      if (cible !== rangAffiche()) allerAuMonde(cible);
    },
    activerPoint(bouton) {
      const mode = bouton.dataset.toucher;
      if (mode === 'annonce') {
        const monde = modele.mondes.find((m) => m.monde === bouton.dataset.monde);
        const point = monde?.points.find((p) => p.niveau === bouton.dataset.niveau);
        deps.annoncer(point?.annonce ?? TEXTES_DE_LA_CARTE.niveauVerrouilleAnnonce);
      }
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

  // Lot 216 : au changement de style, seuls les objets sont refaits ; un redessin couperait les transitions et reposerait la caméra.
  evenementsDuStyle.addEventListener('style-change', () => {
    if (!scene) return;
    const disposition = dispositionDeLaPile(dimensions, reglages);
    for (const { monde, objet } of modele.mondes) dessinerLesObjets({ ...scene.mondes.get(monde), nom: objet, disposition });
  });

  abonnerLaSource();
  dessiner();

  const boutonDuPoint = (idNiveau) => {
    for (const m of scene?.mondes.values() ?? []) {
      const bouton = m.boutons.get(idNiveau);
      if (bouton) return bouton;
    }
    return null;
  };
  // Un ajout ne reçoit ni le focus ni le toucher, et n'est pas lu par les lecteurs d'écran.
  const ajouter = (e) => {
    e.setAttribute('aria-hidden', 'true');
    e.inert = true;
    ajouts.push(e);
    return e;
  };

  return {
    zoomerSur(idMonde, { transition = true, duree = null } = {}) {
      const monde = modele.mondes.find((m) => m.monde === idMonde);
      if (!monde) return;
      if (transition === false) zoomerDUnCoup(monde.rang);
      else if (duree !== null) descendreVers(monde.rang, duree);
      else zoomerSur(monde.rang);
    },
    // Lot 212 § 6.9 : ce qui sert aux animations après une partie.
    instantane: () => (lecture ? { modele, index: lecture.index ?? null } : { modele: null, index: null }),
    elementDeLaColonie: (idNiveau) => boutonDuPoint(idNiveau)?.querySelector('.point-corps') ?? null,
    elementsDesEtoiles: (idNiveau) => [...(boutonDuPoint(idNiveau)?.querySelectorAll('.point-etoiles .etoile') ?? [])],
    elementDeLaStrie: (idMonde) => scene?.mondes.get(idMonde)?.boite.querySelector('.strie-tracee') ?? null,
    poserFantomeDuPoint(idNiveau, pointAvant) {
      const bouton = boutonDuPoint(idNiveau);
      if (!bouton || !pointAvant) return null;
      const fantome = ajouter(document.createElement('div'));
      fantome.className = 'carte-fantome';
      fantome.dataset.niveau = idNiveau;
      for (const cle of ['--x', '--y', '--cible']) fantome.style.setProperty(cle, bouton.style.getPropertyValue(cle));
      fantome.append(dessinerLeCorpsDuPoint(pointAvant, { fantome: true }));
      bouton.after(fantome);
      return fantome;
    },
    poserFantomeDuCouvercle(idMonde, mondeAvant) {
      const boite = scene?.mondes.get(idMonde)?.boite;
      if (!boite || !mondeAvant || !mondeAvant.couvercle) return null;
      // Deux couches : la couche (qui part) et le couvercle dessiné comme au lot 202 (qui se lève).
      const couche = ajouter(document.createElement('div'));
      couche.className = 'carte-fantome-couvercle';
      boite.append(couche);
      dessinerLeCouvercle(couche, mondeAvant);
      return couche;
    },
    poserCalqueDeReflet(idNiveau) {
      const corps = boutonDuPoint(idNiveau)?.querySelector('.point-corps');
      if (!corps) return null;
      const calque = ajouter(document.createElement('span'));
      calque.className = 'carte-reflet-calque';
      const bande = document.createElement('span');
      bande.className = 'carte-reflet-bande';
      calque.append(bande);
      corps.append(calque);
      return bande;
    },
    retirerAjouts() {
      for (const e of ajouts) e.remove();
      ajouts = [];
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

// Branche la carte sur l'écran « carte » de la navigation ; la source de l'état est posée par le lot 208 (demarrerProgression).
export function demarrerCarte() {
  definirEcran('carte', (conteneur) => creerCarte(conteneur));
}
