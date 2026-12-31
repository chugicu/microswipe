// Fiche (design system § 9.8, § 7.2) en mouvement : elle monte, se ferme, suit le doigt et se range dans la pile du Retour (spec du lot 106 § 6.5).
import { memoriserLeFocus, pieger } from './piege-focus.js';
import { animerRessort, lireDuree, lireJeton, lireNombre, mouvementReduit } from './mouvement.js';
import { decisionAuRelachement, peutTirerLaFiche } from './regles-fiche.js';
import { pileDeRetour } from './retour.js';
import { continuitePossible, trajetDeContinuite } from './regles-continuite.js';
import { signalerAuSon } from '../son/signal.js';

const ATTENTE_DU_RETOUR = 300; // ms : au plus, l'attente du retour d'historique avant de retirer la fiche quand même

let ficheOuverte = null; // { fermerDUnCoup }

const rectDe = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, largeur: r.width, hauteur: r.height }; };
const fenetre = () => ({ largeur: window.innerWidth, hauteur: window.innerHeight });

// Continuité colonie → médaillon (lot 203 § 6.6) : `continuite` = { depuis, vers(), sinon() } ; `sinon` est appelée quand la fiche monte sans continuité (hors mouvement réduit).
export function ouvrirFiche({ libelle, contenu, sombre = false, surFermeture, continuite } = {}) {
  if (typeof libelle !== 'string' || libelle.trim() === '') {
    const e = new Error('fiche_mal_formee');
    e.code = 'fiche_mal_formee';
    throw e;
  }
  if (ficheOuverte) ficheOuverte.fermerDUnCoup();
  const rendreLeFocus = memoriserLeFocus();

  const voile = document.createElement('div');
  voile.className = 'fiche-voile';
  const element = document.createElement('div');
  element.className = `fiche ${sombre ? 'paillasse-sombre fiche-sombre' : 'paillasse-claire'}`;
  element.setAttribute('role', 'dialog');
  element.setAttribute('aria-modal', 'true');
  element.setAttribute('aria-label', libelle);
  element.tabIndex = -1;
  const corps = document.createElement('div');
  corps.className = 'fiche-corps';
  if (contenu) corps.append(contenu);
  element.append(corps);

  let ferme = false; // la fermeture est lancée
  let retiree = false; // les éléments sont retirés
  let ressortEnCours = null;
  let position = 0; // décalage vers le bas, en px

  const poser = (px) => {
    position = px;
    element.style.transform = px === 0 ? '' : `translateY(${px}px)`;
    voile.style.opacity = px === 0 ? '' : String(Math.max(0, 1 - px / element.offsetHeight));
  };
  const arreterLesAnimations = () => {
    if (ressortEnCours) ressortEnCours.arreter();
    ressortEnCours = null;
    for (const a of [...element.getAnimations(), ...voile.getAnimations()]) a.cancel();
  };

  // --- Continuité : le fantôme est une copie de la colonie, posé au-dessus de la fiche ---
  const depuis = continuite?.depuis ?? null;
  let centre = null;
  let fantome = null;
  let animationDuFantome = null;
  let fonduDuBord = [];

  function nettoyerLaContinuite() {
    if (animationDuFantome) animationDuFantome.cancel();
    animationDuFantome = null;
    fonduDuBord.forEach((a) => a.cancel());
    fonduDuBord = [];
    if (fantome) fantome.remove();
    fantome = null;
    if (centre) centre.style.opacity = '';
    if (depuis) depuis.style.opacity = '';
  }

  // Pose un fantôme neuf dont le centre est celui de `rect` ; rend sa taille naturelle pour calculer les échelles.
  function poserLeFantome(rect) {
    if (fantome) fantome.remove();
    fantome = document.createElement('div');
    fantome.className = 'fiche-fantome';
    fantome.setAttribute('aria-hidden', 'true');
    fantome.inert = true;
    const copie = depuis.cloneNode(true);
    copie.removeAttribute('id');
    copie.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    // Seule la forme de la colonie voyage : ni étiquette, ni étoiles, ni score, ni ondes.
    copie.querySelectorAll('.point-etiquette, .point-etoiles, .point-pastille, .onde').forEach((n) => n.remove());
    copie.style.setProperty('--densite', '1');
    copie.style.transform = 'none';
    copie.style.opacity = '';
    fantome.append(copie);
    document.body.append(fantome);
    const naturelle = { largeur: copie.offsetWidth || rect.largeur, hauteur: copie.offsetHeight || rect.hauteur };
    fantome.style.setProperty('--fantome-largeur', `${naturelle.largeur}px`);
    fantome.style.setProperty('--fantome-hauteur', `${naturelle.hauteur}px`);
    fantome.style.setProperty('--fantome-x', `${rect.x + rect.largeur / 2 - naturelle.largeur / 2}px`);
    fantome.style.setProperty('--fantome-y', `${rect.y + rect.hauteur / 2 - naturelle.hauteur / 2}px`);
    return { naturelle, echelle: rect.largeur / naturelle.largeur };
  }

  // Lance le trajet du fantôme de `rect` vers `cible` ; rend l'animation.
  function lancerLeFantome(rect, cible, duree, courbe) {
    const { echelle } = poserLeFantome(rect);
    const trajet = trajetDeContinuite(rect, cible);
    const arrivee = `translate(${trajet.dx}px, ${trajet.dy}px) scale(${echelle * trajet.echelle})`;
    return fantome.animate(
      [{ transform: `scale(${echelle})` }, { transform: arrivee }],
      { duration: duree, easing: courbe, fill: 'forwards' },
    );
  }

  function terminerLOuverture() {
    if (animationDuFantome) animationDuFantome.finish();
  }

  function retirer() {
    if (retiree) return;
    retiree = true;
    nettoyerLaContinuite();
    document.removeEventListener('keydown', surTouche);
    voile.remove();
    element.remove();
    if (ficheOuverte && ficheOuverte.element === element) ficheOuverte = null;
    rendreLeFocus();
    if (typeof surFermeture === 'function') surFermeture();
  }

  const retirerDuRetour = pileDeRetour().ajouter(() => fermer());

  function fermer() {
    if (ferme) return;
    ferme = true;
    signalerAuSon('fiche', { ouverte: false });
    retirerDuRetour();
    document.removeEventListener('keydown', surTouche);
    const depart = position;
    const opaciteDepart = Number(getComputedStyle(voile).opacity);
    // Continuité : le départ est mesuré avant d'arrêter les animations (le fantôme, ou le médaillon là où il est, glissement compris).
    let retour = null;
    if (centre && depuis && depuis.isConnected && !mouvementReduit()) {
      const cible = rectDe(depuis);
      if (continuitePossible(cible, fenetre())) retour = { depart: rectDe(fantome ?? centre), cible };
    }
    arreterLesAnimations();
    if (animationDuFantome) { animationDuFantome.cancel(); animationDuFantome = null; }
    fonduDuBord.forEach((a) => a.cancel());
    fonduDuBord = [];
    if (!retour && fantome) {
      // Pas de trajet de retour : le fantôme d'une ouverture encore en route disparaît, le médaillon reste tel quel.
      fantome.remove();
      fantome = null;
      if (centre) centre.style.opacity = '';
    }
    let images;
    let imagesVoile;
    let options;
    if (mouvementReduit()) {
      images = [{ opacity: 1 }, { opacity: 0 }];
      imagesVoile = [{ opacity: opaciteDepart }, { opacity: 0 }];
      options = { duration: lireDuree('--duree-courte'), easing: 'linear', fill: 'forwards' };
      poser(0);
    } else {
      images = [{ transform: `translateY(${depart}px)` }, { transform: `translateY(${element.offsetHeight}px)` }];
      imagesVoile = [{ opacity: opaciteDepart }, { opacity: 0 }];
      options = { duration: lireDuree('--duree-moyenne'), easing: lireJeton('--courbe-entree'), fill: 'forwards' };
    }
    const a = element.animate(images, options);
    voile.animate(imagesVoile, options);
    if (retour) {
      const afantome = lancerLeFantome(retour.depart, retour.cible, lireDuree('--duree-moyenne'), lireJeton('--courbe-entree'));
      depuis.style.opacity = '0';
      centre.style.opacity = '0';
      Promise.all([a.finished, afantome.finished]).then(retirer, retirer);
    } else {
      a.finished.then(retirer, retirer);
    }
  }

  function surTouche(evenement) {
    if (evenement.key === 'Escape') {
      evenement.preventDefault();
      fermer();
    } else {
      pieger(element, evenement);
    }
  }
  document.addEventListener('keydown', surTouche);
  voile.addEventListener('click', fermer);

  // --- Glissement au doigt ---
  let geste = null;
  element.addEventListener('touchstart', (e) => {
    if (ferme || e.touches.length !== 1) { geste = null; return; }
    const y = e.touches[0].clientY;
    geste = {
      y0: y,
      surPoignee: Boolean(e.target.closest && e.target.closest('[data-poignee]')),
      defilementEnHaut: corps.scrollTop <= 0,
      tire: false,
      origine: 0,
      points: [{ y, t: e.timeStamp }],
    };
  }, { passive: true });
  element.addEventListener('touchmove', (e) => {
    if (!geste) return;
    const y = e.touches[0].clientY;
    geste.points.push({ y, t: e.timeStamp });
    if (geste.points.length > 2) geste.points.shift();
    if (!geste.tire) {
      if (!peutTirerLaFiche({ surPoignee: geste.surPoignee, defilementEnHaut: geste.defilementEnHaut, versLeBas: y > geste.y0 })) return;
      geste.tire = true;
      geste.origine = geste.y0;
      terminerLOuverture(); // le médaillon reprend sa place : il suit la fiche tirée
      arreterLesAnimations();
    }
    if (e.cancelable) e.preventDefault();
    poser(Math.max(0, y - geste.origine)); // jamais au-dessus de sa place
  }, { passive: false });
  const relacher = (e) => {
    if (!geste || !geste.tire) { geste = null; return; }
    const [a, b] = [geste.points[0], geste.points[geste.points.length - 1]];
    const dt = b.t - a.t;
    const vitesse = dt > 0 ? (b.y - a.y) / dt : 0;
    geste = null;
    const decision = decisionAuRelachement({
      deplacement: position,
      hauteur: element.offsetHeight,
      vitesse,
      seuilDistance: lireNombre('--fiche-seuil-distance'),
      seuilVitesse: lireNombre('--fiche-seuil-vitesse'),
    });
    if (decision === 'fermer') fermer();
    else if (mouvementReduit()) poser(0);
    else {
      const hauteur = element.offsetHeight;
      ressortEnCours = animerRessort({
        appliquer: (p) => { position = p; element.style.transform = p === 0 ? '' : `translateY(${p}px)`; voile.style.opacity = p === 0 ? '' : String(Math.max(0, 1 - p / hauteur)); },
        depuis: position,
        vers: 0,
        vitesse,
        ressort: 'doux',
      });
    }
  };
  element.addEventListener('touchend', relacher);
  element.addEventListener('touchcancel', relacher);

  document.body.append(voile, element);
  signalerAuSon('fiche', { ouverte: true });
  // Continuité : l'arrivée est mesurée la fiche à sa place, avant que la montée ne la déplace.
  if (continuite && typeof continuite.vers === 'function') {
    const trouve = continuite.vers();
    centre = trouve && trouve.isConnected ? trouve : null;
  }
  let arriveeDuFantome = null;
  if (centre && depuis && depuis.isConnected && !mouvementReduit()) {
    const rectDepuis = rectDe(depuis);
    if (continuitePossible(rectDepuis, fenetre())) arriveeDuFantome = { rectDepuis, rectCentre: rectDe(centre) };
  }
  // Montée de toute la hauteur ; voile en fondu.
  if (mouvementReduit()) {
    const duree = lireDuree('--duree-courte');
    element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duree, easing: 'linear' });
    voile.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duree, easing: 'linear' });
  } else {
    element.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: lireDuree(arriveeDuFantome ? '--duree-camera' : '--duree-longue'), easing: lireJeton('--courbe-sortie') });
    voile.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-moyenne'), easing: lireJeton('--courbe-sortie') });
  }
  if (arriveeDuFantome) {
    animationDuFantome = lancerLeFantome(arriveeDuFantome.rectDepuis, arriveeDuFantome.rectCentre, lireDuree('--duree-camera'), lireJeton('--courbe-sortie'));
    depuis.style.opacity = '0';
    centre.style.opacity = '0';
    const arrivee = animationDuFantome;
    arrivee.onfinish = () => {
      centre.style.opacity = '';
      if (fantome) fantome.remove();
      fantome = null;
      animationDuFantome = null;
    };
    // Le bord et l'intérieur du médaillon apparaissent en fondu pendant le trajet.
    fonduDuBord = [...centre.parentElement.children].filter((c) => c !== centre)
      .map((c) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-moyenne'), easing: lireJeton('--courbe-sortie') }));
  } else if (continuite && !mouvementReduit() && typeof continuite.sinon === 'function') {
    continuite.sinon();
  }
  element.focus();
  ficheOuverte = { element, fermerDUnCoup: () => { if (!ferme) { ferme = true; retirerDuRetour(); } arreterLesAnimations(); retirer(); } };
  // Retrait d'un coup, sans descente (« Jouer » : le jeu prend la place sans laisser voir ce qu'il y a dessous). La fiche reste en place, inerte, le temps que le cran d'historique soit rendu (un nouvel écran qui empile avant ce retour le perdrait) ; puis elle est retirée et `surFermeture` rend la main.
  function retirerSurLeChamp() {
    if (ferme) return;
    ferme = true;
    retirerDuRetour();
    document.removeEventListener('keydown', surTouche);
    element.inert = true;
    let fait = false;
    const retirerMaintenant = () => {
      if (fait) return;
      fait = true;
      window.removeEventListener('popstate', retirerMaintenant);
      arreterLesAnimations();
      retirer();
    };
    window.addEventListener('popstate', retirerMaintenant);
    setTimeout(retirerMaintenant, ATTENTE_DU_RETOUR);
  }
  return { element, corps, fermer, retirerSurLeChamp };
}
