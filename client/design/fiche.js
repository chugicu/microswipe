// Fiche (design system § 9.8, § 7.2) en mouvement : elle monte, se ferme, suit le doigt et se range dans la pile du Retour (spec du lot 106 § 6.5).
import { memoriserLeFocus, pieger } from './piege-focus.js';
import { animerRessort, lireDuree, lireJeton, lireNombre, mouvementReduit } from './mouvement.js';
import { decisionAuRelachement, peutTirerLaFiche } from './regles-fiche.js';
import { pileDeRetour } from './retour.js';

let ficheOuverte = null; // { fermerDUnCoup }

export function ouvrirFiche({ libelle, contenu, sombre = false, surFermeture } = {}) {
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

  function retirer() {
    if (retiree) return;
    retiree = true;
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
    retirerDuRetour();
    document.removeEventListener('keydown', surTouche);
    const depart = position;
    const opaciteDepart = Number(getComputedStyle(voile).opacity);
    arreterLesAnimations();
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
    a.finished.then(retirer, retirer);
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
  // Montée de toute la hauteur ; voile en fondu.
  if (mouvementReduit()) {
    const duree = lireDuree('--duree-courte');
    element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duree, easing: 'linear' });
    voile.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duree, easing: 'linear' });
  } else {
    element.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: lireDuree('--duree-longue'), easing: lireJeton('--courbe-sortie') });
    voile.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-moyenne'), easing: lireJeton('--courbe-sortie') });
  }
  element.focus();
  ficheOuverte = { element, fermerDUnCoup: () => { if (!ferme) { ferme = true; retirerDuRetour(); } arreterLesAnimations(); retirer(); } };
  return { element, corps, fermer };
}
