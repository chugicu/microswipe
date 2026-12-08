// Vue du swipe (lot-204.md § 6.9) : la carte qui suit le doigt, les boutons de direction dans une grille de 3 × 3, la correction sur les boutons.
// Les gestes se mesurent sur la zone de jeu ; seules transform et opacity s'animent ; les valeurs viennent des jetons.

import { creerIcone } from '../../design/icones.js';
import { animerRessort, lireDuree, lireJeton, lireLongueur, lireNombre, mouvementReduit } from '../../design/mouvement.js';
import { TEXTES_DU_JEU } from '../ecran/regles-ecran.js';
import { balisageDuDessin, couleurDuDessin } from './dessin-bacterie.js';
import {
  allumageDuGeste, CASE_DU_SENS, contenuDeLaCarte, directionDuGeste, emplacementsDesCinqDirections, lireReglagesDuSwipe, rotationDuGeste, saisieDuSwipe, SENS_DU_SWIPE, sensVisesDesCinqDirections,
} from './regles-swipe.js';

const TOUCHES = Object.freeze({ ArrowLeft: 'gauche', ArrowRight: 'droite', ArrowUp: 'haut', ArrowDown: 'bas' });
const TAILLE_ICONE_BOUTON = 16;

function noeud(nom, classe, parent) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (parent) parent.append(e);
  return e;
}

function lireSeuils() {
  return {
    horizontal: lireNombre('--swipe-seuil-horizontal'),
    vertical: lireNombre('--swipe-seuil-vertical'),
    vitesse: lireNombre('--swipe-seuil-vitesse'),
    allumageDebut: lireNombre('--swipe-allumage-debut'),
    allumageOpacite: lireNombre('--swipe-allumage-opacite'),
    allumageEchelle: lireNombre('--swipe-allumage-echelle'),
  };
}

// « 5 / 6 » → 5 / 6.
function lireRapport() {
  const [a, b] = lireJeton('--rapport-carte-swipe').split('/').map(Number);
  return a / b;
}

export function creerVueSwipe(contexte) {
  const { question, ligne, niveau, index, zone, aleatoire, surReponse } = contexte;
  const reglages = lireReglagesDuSwipe(niveau['Réglages']);
  const contenu = contenuDeLaCarte({ ligne, question, reglagesSwipe: reglages, index });
  const { directions } = reglages;
  const attendue = directions.find((d) => d.reponse === question.attendu[0]) ?? null;

  const element = noeud('div', 'vue-de-jeu vue-swipe');
  element.dataset.directions = String(directions.length);
  const grille = noeud('div', 'swipe-grille', element);
  const occupees = (rang, position) => directions.some((d) => CASE_DU_SENS[d.sens][rang] === position);
  element.classList.toggle('sans-colonne-gauche', !occupees(1, 1));
  element.classList.toggle('sans-colonne-droite', !occupees(1, 3));
  element.classList.toggle('sans-ligne-haut', !occupees(0, 1));
  element.classList.toggle('sans-ligne-bas', !occupees(0, 3));

  // Boutons, dans l'ordre de lecture de la grille (haut, milieu, bas ; gauche à droite).
  const ordre = [...directions].sort((a, b) => {
    const [la, ca] = CASE_DU_SENS[a.sens];
    const [lb, cb] = CASE_DU_SENS[b.sens];
    return la - lb || ca - cb;
  });
  const boutons = new Map();
  const emplacements = emplacementsDesCinqDirections(directions);
  // Sur téléphone à cinq directions, le geste vise la place du bouton : sens → sens visé, et retour.
  const visesDesCinq = sensVisesDesCinqDirections(directions);
  const grandEcran = window.matchMedia(`(min-width: ${lireJeton('--seuil-large')})`);
  const vise = () => (visesDesCinq && !grandEcran.matches ? visesDesCinq : null);
  const sensVise = (sens) => vise()?.[sens] ?? sens;
  const directionsVisees = () => (vise() ? directions.map((d) => ({ ...d, sens: vise()[d.sens] })) : directions);
  const sensReel = (sensVisee) => directions.find((d) => sensVise(d.sens) === sensVisee)?.sens ?? sensVisee;
  for (const direction of ordre) {
    const bouton = noeud('button', `direction sens-${direction.sens}`);
    bouton.type = 'button';
    bouton.dataset.sens = direction.sens;
    if (emplacements) bouton.dataset.emplacement = emplacements[direction.sens];
    const libelle = noeud('span', 'direction-libelle', bouton);
    libelle.textContent = direction.libelle;
    const marque = noeud('span', 'direction-marque', bouton);
    const allume = noeud('span', 'direction-allumee', bouton);
    allume.setAttribute('aria-hidden', 'true');
    allume.textContent = direction.libelle;
    boutons.set(direction.sens, { bouton, libelle, marque, allume, direction });
  }

  const centre = noeud('div', 'swipe-centre');
  const carte = noeud('div', 'carte-swipe', centre);
  carte.setAttribute('role', 'group');
  carte.setAttribute('aria-label', contenu.lignes.join(' · '));
  noeud('div', 'carte-swipe-grain', carte).setAttribute('aria-hidden', 'true');
  const texteCarte = noeud('div', 'carte-swipe-texte', carte);
  for (const l of contenu.lignes) noeud('p', 'carte-swipe-ligne', texteCarte).textContent = l;
  if (contenu.dessin) {
    const dessin = noeud('div', 'dessin-bacterie', carte);
    dessin.innerHTML = balisageDuDessin(couleurDuDessin(aleatoire));
  }

  // La grille reçoit les boutons et la case du centre dans l'ordre de lecture (centre entre la ligne du haut et celle du bas).
  for (const { bouton, direction } of boutons.values()) if (CASE_DU_SENS[direction.sens][0] === 1) grille.append(bouton);
  for (const { bouton, direction } of boutons.values()) if (direction.sens === 'gauche') grille.append(bouton);
  grille.append(centre);
  for (const { bouton, direction } of boutons.values()) if (direction.sens === 'droite') grille.append(bouton);
  for (const { bouton, direction } of boutons.values()) if (CASE_DU_SENS[direction.sens][0] === 3) grille.append(bouton);

  // --- Mesures ---

  let observateur = null;
  function ajusterLaCarte() {
    const largeurMax = lireLongueur('--largeur-carte-swipe');
    const rapport = lireRapport();
    const { width, height } = centre.getBoundingClientRect();
    if (width === 0 || height === 0) return;
    const largeur = Math.max(0, Math.min(largeurMax, width, height * rapport));
    element.style.setProperty('--largeur-carte-calculee', `${largeur}px`);
    // Un libellé sur deux lignes garde des bouts arrondis (--rayon-3) au lieu de la pastille.
    const hauteurDirection = lireLongueur('--hauteur-direction');
    for (const { bouton } of boutons.values()) {
      bouton.classList.remove('direction-deux-lignes');
      if (bouton.getBoundingClientRect().height > hauteurDirection + 1) bouton.classList.add('direction-deux-lignes');
    }
    carte.classList.remove('carte-longue');
    if (texteCarte.scrollHeight > texteCarte.clientHeight + 1 || carte.scrollHeight > carte.clientHeight + 1) carte.classList.add('carte-longue');
  }

  // --- État ---

  let actif = false;
  let detruite = false;
  let repondu = false;
  let tenue = null; // { id, x0, y0, dx, dy, points: [{ t, x, y }] }
  let mouvement = null; // ressort en cours (retour ou départ)
  let minuterie = null;
  const animations = new Set();
  const reduit = () => mouvementReduit();

  const mesures = () => {
    const r = zone.getBoundingClientRect();
    return { largeur: r.width, hauteur: r.height };
  };

  function poser(x, y, rotation) {
    carte.style.transform = `translate(${x}px, ${y}px) rotate(${rotation}deg)`;
  }

  // Un calque s'allume ou s'éteint par opacité et échelle ; « visibility » suit pour que Safari iOS repeigne le calque éteint (sinon la couleur de l'ancienne direction pouvait rester).
  function regler(allume, opacite, echelle) {
    allume.style.opacity = String(opacite);
    allume.style.transform = `scale(${echelle})`;
    allume.style.visibility = opacite > 0 ? 'visible' : 'hidden';
  }

  let allumeCourant = null; // { sens, opacite, echelle } du calque allumé, pour n'écrire dans le DOM que ce qui change

  function eteindre() {
    allumeCourant = null;
    for (const { allume } of boutons.values()) regler(allume, 0, 1);
  }

  // Tout ce que le geste lit dans la page (mesures, jetons) : lu une fois à l'appui, jamais à chaque déplacement (chaque lecture de jeton force un recalcul de style, ce qui saccadait le glissement sur iPhone).
  function contexteDuGeste() {
    const { largeur, hauteur } = mesures();
    return { largeur, hauteur, seuils: lireSeuils(), directions: directionsVisees(), rotationMax: lireNombre('--swipe-rotation-max'), reduit: reduit() };
  }

  function allumer(dx, dy, contexte = contexteDuGeste()) {
    const { largeur, hauteur, seuils, directions: visees } = contexte;
    const a = allumageDuGeste({ dx, dy, largeur, hauteur, directions: visees, seuils });
    const sens = a ? sensReel(a.sens) : null;
    if (!a) {
      if (allumeCourant) eteindre();
      return;
    }
    if (!allumeCourant || allumeCourant.sens !== sens) eteindre(); // changement de décision : tous les calques repartent éteints
    if (allumeCourant && allumeCourant.opacite === a.opacite && allumeCourant.echelle === a.echelle) return;
    regler(boutons.get(sens).allume, a.opacite, a.echelle);
    allumeCourant = { sens, opacite: a.opacite, echelle: a.echelle };
  }

  function arreterMouvement() {
    if (mouvement) mouvement.forEach((m) => m.arreter());
    mouvement = null;
  }

  // La réponse donnée est celle de la direction partie ; la correction la retrouve ici.
  let choix = null;

  function repondre(direction, decideeA) {
    if (repondu || detruite) return;
    repondu = true;
    choix = direction.reponse;
    surReponse({ ...saisieDuSwipe({ direction, directions, temps: 0 }), decideeA });
  }

  // La carte part dans le sens choisi, depuis sa place et à sa vitesse ; elle est retirée au plus tard --duree-moyenne après.
  function partir(sens, { x = 0, y = 0, vx = 0, vy = 0 } = {}) {
    const decideeA = performance.now();
    actif = false;
    element.classList.add('swipe-part');
    const direction = boutons.get(sens).direction;
    arreterMouvement();
    allumer(...vecteurAllume(sens));
    const fin = () => {
      if (detruite) return;
      carte.style.opacity = '0';
      eteindre();
      repondre(direction, decideeA);
    };
    if (reduit()) {
      const animation = carte.animate([{ opacity: 1 }, { opacity: 0 }], { duration: lireDuree('--duree-courte'), easing: 'linear', fill: 'forwards' });
      animations.add(animation);
      animation.finished.then(fin, () => {});
      return;
    }
    const { largeur, hauteur } = mesures();
    const loin = Math.max(largeur, hauteur);
    const angle = (SENS_DU_SWIPE[sensVise(sens)] * Math.PI) / 180;
    const cibleX = Math.cos(angle) * loin;
    const cibleY = Math.sin(angle) * loin;
    const rotationMax = lireNombre('--swipe-rotation-max');
    const position = { x, y };
    const appliquer = () => poser(position.x, position.y, rotationDuGeste(position.x, largeur, rotationMax));
    mouvement = [
      animerRessort({ appliquer: (v) => { position.x = v; appliquer(); }, depuis: x, vers: cibleX, vitesse: vx, ressort: 'vif' }),
      animerRessort({ appliquer: (v) => { position.y = v; appliquer(); }, depuis: y, vers: cibleY, vitesse: vy, ressort: 'vif' }),
    ];
    minuterie = setTimeout(() => {
      minuterie = null;
      arreterMouvement();
      fin();
    }, lireDuree('--duree-moyenne'));
  }

  // Le bouton du sens s'allume en entier au départ par un bouton ou une touche.
  function vecteurAllume(sens) {
    const { largeur, hauteur } = mesures();
    const s = lireSeuils();
    const angle = (SENS_DU_SWIPE[sensVise(sens)] * Math.PI) / 180;
    const longueur = sensVise(sens) === 'gauche' || sensVise(sens) === 'droite' ? s.horizontal * largeur : s.vertical * hauteur;
    return [Math.cos(angle) * longueur, Math.sin(angle) * longueur];
  }

  function revenir({ x, y }) {
    eteindre();
    if (reduit()) {
      poser(0, 0, 0);
      return;
    }
    const { largeur } = mesures();
    const rotationMax = lireNombre('--swipe-rotation-max');
    const position = { x, y };
    const appliquer = () => poser(position.x, position.y, rotationDuGeste(position.x, largeur, rotationMax));
    arreterMouvement();
    mouvement = [
      animerRessort({ appliquer: (v) => { position.x = v; appliquer(); }, depuis: x, vers: 0, ressort: 'doux' }),
      animerRessort({ appliquer: (v) => { position.y = v; appliquer(); }, depuis: y, vers: 0, ressort: 'doux' }),
    ];
  }

  // --- Geste ---

  function vitesseRecente(points) {
    const fenetre = lireDuree('--duree-contact');
    const dernier = points[points.length - 1];
    let premier = dernier;
    for (let i = points.length - 1; i >= 0; i -= 1) {
      premier = points[i];
      if (dernier.t - points[i].t >= fenetre) break;
    }
    const dt = dernier.t - premier.t;
    if (dt <= 0) return { vx: 0, vy: 0 };
    return { vx: (dernier.x - premier.x) / dt, vy: (dernier.y - premier.y) / dt };
  }

  function surAppui(evenement) {
    if (!actif || tenue || evenement.button !== 0) return;
    arreterMouvement();
    tenue = { id: evenement.pointerId, x0: evenement.clientX, y0: evenement.clientY, dx: 0, dy: 0, contexte: contexteDuGeste(), points: [{ t: evenement.timeStamp, x: evenement.clientX, y: evenement.clientY }] };
    try { carte.setPointerCapture(evenement.pointerId); } catch { /* pointeur déjà relâché */ }
    element.classList.add('swipe-tenue');
  }

  function surDeplacement(evenement) {
    if (!tenue || evenement.pointerId !== tenue.id) return;
    tenue.dx = evenement.clientX - tenue.x0;
    tenue.dy = evenement.clientY - tenue.y0;
    tenue.points.push({ t: evenement.timeStamp, x: evenement.clientX, y: evenement.clientY });
    if (tenue.points.length > 64) tenue.points.splice(0, tenue.points.length - 64);
    planifierLImage();
  }

  // Le doigt envoie plus de déplacements que l'écran n'a d'images : la carte et l'allumage ne sont posés qu'une fois par image.
  let image = 0;

  function appliquerLeGeste() {
    if (!tenue) return;
    const { contexte, dx, dy } = tenue;
    poser(dx, dy, contexte.reduit ? 0 : rotationDuGeste(dx, contexte.largeur, contexte.rotationMax));
    allumer(dx, dy, contexte);
  }

  function planifierLImage() {
    if (image) return;
    image = requestAnimationFrame(() => {
      image = 0;
      appliquerLeGeste();
    });
  }

  // Au relâchement : la dernière position est posée tout de suite si une image était en attente.
  function acheverLImage() {
    if (!image) return;
    cancelAnimationFrame(image);
    image = 0;
    appliquerLeGeste();
  }

  function surRelachement(evenement) {
    if (!tenue || evenement.pointerId !== tenue.id) return;
    acheverLImage();
    const { dx, dy, points, contexte } = tenue;
    tenue = null;
    element.classList.remove('swipe-tenue');
    if (!actif) {
      revenir({ x: dx, y: dy });
      return;
    }
    const { vx, vy } = vitesseRecente(points);
    const { largeur, hauteur, directions: visees, seuils } = contexte;
    const sensVisee = directionDuGeste({ dx, dy, vx, vy, largeur, hauteur, directions: visees, seuils });
    const sens = sensVisee ? sensReel(sensVisee) : null;
    if (sens) partir(sens, { x: dx, y: dy, vx, vy });
    else revenir({ x: dx, y: dy });
  }

  function surAnnulation(evenement) {
    if (!tenue || evenement.pointerId !== tenue.id) return;
    acheverLImage();
    const { dx, dy } = tenue;
    tenue = null;
    element.classList.remove('swipe-tenue');
    revenir({ x: dx, y: dy });
  }

  carte.addEventListener('pointerdown', surAppui);
  carte.addEventListener('pointermove', surDeplacement);
  carte.addEventListener('pointerup', surRelachement);
  carte.addEventListener('pointercancel', surAnnulation);
  carte.addEventListener('lostpointercapture', surAnnulation);

  for (const { bouton, direction } of boutons.values()) {
    bouton.addEventListener('click', () => {
      if (!actif || tenue) return;
      partir(direction.sens);
    });
  }

  // Flèches du clavier : la vue active seulement, quand le focus est dans l'écran de jeu (pas dans un dialogue).
  const ecran = () => zone.closest('.ecran-enfant') ?? zone;
  function surTouche(evenement) {
    if (!actif || tenue || evenement.defaultPrevented || evenement.altKey || evenement.ctrlKey || evenement.metaKey) return;
    const sens = TOUCHES[evenement.key];
    if (!sens || !boutons.has(sens)) return;
    const cible = evenement.target;
    if (!(cible instanceof Node) || !(ecran().contains(cible) || cible === document.body)) return;
    evenement.preventDefault();
    partir(sens);
  }
  document.addEventListener('keydown', surTouche);

  // --- Correction ---

  function etatDuBouton(entree, etat, marque) {
    entree.bouton.classList.remove('direction-juste', 'direction-faux');
    for (const icone of entree.bouton.querySelectorAll('.direction-icone')) icone.remove();
    entree.marque.textContent = '';
    if (!etat) return;
    entree.bouton.classList.add(`direction-${etat}`);
    const icone = creerIcone(etat === 'juste' ? 'coche' : 'fermer', TAILLE_ICONE_BOUTON);
    icone.classList.add('direction-icone');
    icone.setAttribute('aria-hidden', 'true');
    entree.bouton.insertBefore(icone, entree.libelle);
    entree.marque.textContent = marque;
  }

  function secouer(bouton) {
    if (reduit()) return;
    const amplitude = lireLongueur('--amplitude-secousse');
    const allers = Math.max(1, Math.round(lireNombre('--allers-retours-secousse')));
    const images = [{ transform: 'translateX(0)' }];
    for (let i = 0; i < allers; i += 1) images.push({ transform: `translateX(${amplitude}px)` }, { transform: `translateX(${-amplitude}px)` });
    images.push({ transform: 'translateX(0)' });
    const animation = bouton.animate(images, { duration: lireDuree('--duree-moyenne'), easing: 'linear' });
    animations.add(animation);
  }

  function montrerCorrection({ juste, correction }) {
    void correction;
    const choisie = [...boutons.values()].find((e) => e.direction.reponse === choix);
    if (choisie) etatDuBouton(choisie, juste ? 'juste' : 'faux', TEXTES_DU_JEU.taReponseMarque);
    if (!juste && attendue) {
      const bonne = boutons.get(attendue.sens);
      if (bonne && bonne !== choisie) etatDuBouton(bonne, 'juste', TEXTES_DU_JEU.bonneReponseMarque);
      if (choisie) secouer(choisie.bouton);
    }
  }

  function effacerCorrection() {
    for (const entree of boutons.values()) etatDuBouton(entree, null, '');
  }

  // --- Cycle de vie ---

  function activer() {
    if (detruite) return Promise.resolve();
    const etaitSuivante = element.dataset.place === 'suivante';
    element.dataset.place = 'active';
    const promotion = () => {
      actif = !repondu && !detruite;
    };
    if (!etaitSuivante) {
      promotion();
      return Promise.resolve();
    }
    const echelle = lireNombre('--echelle-carte-suivante');
    const images = reduit()
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ transform: `scale(${echelle})` }, { transform: 'scale(1)' }];
    const options = reduit()
      ? { duration: lireDuree('--duree-courte'), easing: 'linear' }
      : { duration: lireDuree('--duree-moyenne'), easing: lireJeton('--courbe-sortie') };
    const a = centre.animate(images, options);
    const b = [...boutons.values()].map(({ bouton }) => bouton.animate([{ opacity: 0 }, { opacity: 1 }], options));
    [a, ...b].forEach((x) => animations.add(x));
    return Promise.all([a, ...b].map((x) => x.finished.catch(() => {}))).then(promotion);
  }

  function desactiver() {
    actif = false;
  }

  // Ramène la carte à sa place sans animation. Un départ en cours va à son terme ; une carte partie dont la réponse a été refusée revient.
  function annulerGeste() {
    if (tenue) {
      try { carte.releasePointerCapture(tenue.id); } catch { /* déjà relâché */ }
      tenue = null;
      element.classList.remove('swipe-tenue');
    }
    if (element.classList.contains('swipe-part') && !repondu) return;
    arreterMouvement();
    if (repondu) {
      repondu = false;
      choix = null;
      element.classList.remove('swipe-part');
      carte.style.opacity = '1';
    }
    poser(0, 0, 0);
    eteindre();
  }

  function detruire() {
    detruite = true;
    actif = false;
    arreterMouvement();
    if (image) cancelAnimationFrame(image);
    image = 0;
    if (minuterie) clearTimeout(minuterie);
    for (const a of animations) a.cancel();
    animations.clear();
    document.removeEventListener('keydown', surTouche);
    if (observateur) observateur.disconnect();
    element.remove();
  }

  eteindre();
  poser(0, 0, 0);
  observateur = new ResizeObserver(ajusterLaCarte);
  observateur.observe(centre);
  observateur.observe(zone);

  return {
    element,
    activer,
    desactiver,
    montrerCorrection,
    effacerCorrection,
    annulerGeste,
    detruire,
    libelleDeLAttendu: () => (attendue ? attendue.libelle : ''),
  };
}
