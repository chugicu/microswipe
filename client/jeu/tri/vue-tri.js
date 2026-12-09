// Vue du Tri (lot-206.md § 6.5) : l'énoncé, un plateau d'étiquettes, 2 à 6 cases, « Valider » ; glisser ou toucher, correction sur les étiquettes.
// Seules transform et opacity s'animent ; les valeurs viennent des jetons ; les mesures se font à l'appui, jamais pendant un déplacement.

import { creerIcone } from '../../design/icones.js';
import { animerRessort, lireDuree, lireJeton, lireLongueur, lireNombre, mouvementReduit } from '../../design/mouvement.js';
import { texte } from '../moteur/lecture.js';
import { formater } from '../ecran/regles-ecran.js';
import { melanger } from '../qcu/regles-qcu.js';
import { creerCase, creerEtiquette } from './aspects-tri.js';
import { caseSousLePoint, creerPlacement, etiquettesDeLaCase, placer, toutEstPlace } from './placement.js';
import {
  casesDuTri, etatsApresCorrection, etiquettesDuTri, libelleDeLaCorrection, lireReglagesDuTri, saisieDuTri, TEXTES_DU_TRI,
} from './regles-tri.js';

const TAILLE_ICONE = 16;

function noeud(nom, classe, parent) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (parent) parent.append(e);
  return e;
}

const rectangleDe = (e) => {
  const r = e.getBoundingClientRect();
  return { gauche: r.left, haut: r.top, largeur: r.width, hauteur: r.height };
};

export function creerVueTri(contexte) {
  const { question, ligne, niveau, index, zone, aleatoire, surReponse } = contexte;
  const reglagesTri = lireReglagesDuTri(niveau['Réglages']);
  const { aspect } = reglagesTri;
  const noms = etiquettesDuTri({ question, reglagesTri, index }).textes;
  const cases = casesDuTri({ question, ligne, niveau });
  const nombreDEtiquettes = noms.length;
  const enonceTexte = texte(ligne['Énoncé']);
  const reduit = () => mouvementReduit();
  const seuil = lireLongueur('--tri-seuil-glisser');

  // Ordre d'affichage du plateau : mélangé à chaque affichage (rang = rang du fait).
  const ordreAffichage = melanger(noms.map((_, rang) => rang), aleatoire);

  const element = noeud('div', `vue-de-jeu vue-tri tri-aspect-${aspect}`);
  const colonne = noeud('div', 'colonne-de-lecture tri-colonne', element);

  let enonce = null;
  if (enonceTexte !== '') {
    enonce = noeud('div', 'tri-enonce', colonne);
    enonce.setAttribute('role', 'group');
    enonce.setAttribute('aria-label', enonceTexte);
    noeud('p', 'tri-enonce-texte', enonce).textContent = enonceTexte;
  }

  const plateau = noeud('div', 'tri-plateau', colonne);
  plateau.setAttribute('role', 'group');
  plateau.setAttribute('aria-label', TEXTES_DU_TRI.groupeEtiquettes);

  const groupeCases = noeud('div', 'tri-cases', colonne);
  groupeCases.setAttribute('role', 'group');
  groupeCases.setAttribute('aria-label', TEXTES_DU_TRI.groupeCases);
  groupeCases.dataset.nombre = String(cases.length);

  const valider = noeud('button', 'bouton-principal tri-valider', colonne);
  valider.type = 'button';
  valider.textContent = TEXTES_DU_TRI.valider;
  valider.disabled = true;

  const annonce = noeud('span', 'tri-annonce', element);
  annonce.setAttribute('aria-live', 'polite');

  const etiquettes = noms.map((nom, rang) => {
    const bouton = creerEtiquette({ aspect, texte: nom, aleatoire });
    bouton.dataset.rang = String(rang);
    bouton.setAttribute('aria-pressed', 'false');
    return bouton;
  });
  const entrees = cases.map((nom) => {
    const c = creerCase({ aspect, texte: nom, aleatoire });
    groupeCases.append(c.element);
    return c;
  });

  let placement = creerPlacement(nombreDEtiquettes, cases.length);
  let choisi = null;
  let actif = false;
  let repondu = false;
  let corrige = false;
  let detruite = false;
  let geste = null;
  let clicSupprime = false;
  const animations = new Set();
  const ressorts = new Set();

  // --- Rendu du placement ---

  function libelleDe(rang) {
    const c = placement.cases[rang];
    return formater(c === null ? TEXTES_DU_TRI.etiquetteAPlacer : TEXTES_DU_TRI.etiquetteDans, { etiquette: noms[rang], case: c === null ? '' : cases[c] });
  }

  function rendre() {
    const focus = document.activeElement;
    for (const rang of ordreAffichage) if (placement.cases[rang] === null) plateau.append(etiquettes[rang]);
    cases.forEach((nom, c) => {
      etiquettesDeLaCase(placement, c).forEach((rang, i) => {
        etiquettes[rang].style.setProperty('--tri-rang', String(i));
        entrees[c].place.append(etiquettes[rang]);
      });
      entrees[c].bouton.setAttribute('aria-label', `${nom} (${etiquettesDeLaCase(placement, c).length})`);
    });
    etiquettes.forEach((e, rang) => {
      e.setAttribute('aria-label', libelleDe(rang));
      e.setAttribute('aria-pressed', String(choisi === rang));
      e.classList.toggle('tri-choisie', choisi === rang);
    });
    if (focus instanceof HTMLElement && element.contains(focus) && document.activeElement !== focus) focus.focus({ preventScroll: true });
    valider.disabled = !actif || !toutEstPlace(placement);
    element.classList.toggle('tri-plateau-vide', plateau.childElementCount === 0);
  }

  // --- Mise en page : hauteur des cases fixée ici, jamais pendant un geste (§ 6.5) ---

  let besoinDuPlateau = 0;
  // Hauteur occupée par les lignes d'étiquettes du plateau, de la première à la dernière.
  function hauteurDuContenuDuPlateau(minimum) {
    const rects = [...plateau.children].map((e) => e.getBoundingClientRect());
    if (rects.length === 0) return minimum;
    return Math.max(minimum, Math.max(...rects.map((r) => r.bottom)) - Math.min(...rects.map((r) => r.top)));
  }

  function ajuster() {
    if (detruite || geste !== null || colonne.clientHeight === 0) return;
    const hEtiquette = lireLongueur('--tri-hauteur-etiquette');
    const decalage = lireLongueur('--tri-pile-decalage');
    const ecart = parseFloat(getComputedStyle(groupeCases).rowGap) || 0;
    const colonnes = cases.length <= 2 || cases.length === 4 ? 2 : 3;
    const rangees = Math.ceil(cases.length / colonnes);
    const largeurCase = (groupeCases.clientWidth - ecart * (colonnes - 1)) / colonnes;
    const entete = entrees[0].element.querySelector('.tri-case-libelle')?.offsetHeight ?? 0;
    const horizontal = aspect === 'tubes';
    const hEtiqCase = horizontal ? lireLongueur('--tri-tube-hauteur') : hEtiquette;
    const pasMax = horizontal ? lireLongueur('--tri-place-tube') : hEtiquette;
    const place = horizontal ? largeurCase - 20 : 0; // 20 = les deux marges latérales de la place des tubes (tri.css)
    const marge = aspect === 'petri' ? 0 : entete + 4 + (horizontal ? lireLongueur('--tri-portoir-pied') : 0);
    groupeCases.style.setProperty('--tri-entete', `${entete}px`);
    // Hauteur idéale : une place par étiquette ; minimale : chevauchées de `--tri-pile-decalage`.
    let hauteur;
    if (aspect === 'petri') {
      hauteur = Math.min(largeurCase, lireLongueur('--tri-petri-taille-max'));
    } else {
      const ideale = marge + (horizontal ? hEtiqCase : nombreDEtiquettes * hEtiqCase);
      const minimale = marge + (horizontal ? hEtiqCase : hEtiqCase + (nombreDEtiquettes - 1) * decalage);
      // Ce que le plateau demande (mesuré une fois, étiquettes toutes au plateau), l'énoncé réduit à une ligne, « Valider » entier : le reste va aux cases.
      if (placement.cases.every((c) => c === null)) besoinDuPlateau = hauteurDuContenuDuPlateau(hEtiqCase);
      plateau.style.minHeight = `${Math.round(Math.max(besoinDuPlateau, hEtiqCase))}px`;
      const style = getComputedStyle(colonne);
      const espace = parseFloat(style.rowGap) || 0;
      const marges = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
      const nombreDEnfants = (enonce ? 1 : 0) + 3;
      const hEnonce = enonce ? Math.min(enonce.scrollHeight, 28) : 0;
      const total = colonne.clientHeight - marges - espace * (nombreDEnfants - 1) - hEnonce - Math.max(besoinDuPlateau, hEtiqCase) - valider.offsetHeight;
      const dispo = (total - ecart * (rangees - 1)) / rangees;
      // La place disponible commande : les cases et « Valider » restent entiers ; sous la hauteur minimale (pile de 14 px), les étiquettes se serrent davantage (à signaler à l'auteur, PROGRESS.md).
      void minimale;
      hauteur = Math.max(marge + hEtiqCase, Math.min(ideale, dispo));
    }
    groupeCases.style.setProperty('--tri-case-hauteur', `${Math.round(hauteur)}px`);
    // Pas entre deux étiquettes d'une même case : plein si la case a la place de toutes, sinon chevauchement.
    let pas;
    if (nombreDEtiquettes <= 1) pas = 0;
    else if (horizontal) pas = Math.min(pasMax, Math.max(decalage, (place - pasMax) / (nombreDEtiquettes - 1)));
    else pas = Math.min(pasMax, Math.max(1, (hauteur - marge - hEtiqCase) / (nombreDEtiquettes - 1)));
    groupeCases.style.setProperty('--tri-pas', `${Math.round(pas)}px`);
    // Noms trop longs pour deux lignes : texte plus petit.
    for (const e of etiquettes) {
      const t = e.querySelector('.tri-etiquette-texte');
      if (!t || e.classList.contains('etiquette-longue')) continue;
      if (t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1) e.classList.add('etiquette-longue');
    }
    if (enonce) enonce.classList.toggle('tri-enonce-defile', enonce.scrollHeight > enonce.clientHeight + 1);
  }
  const observateur = new ResizeObserver(() => ajuster());
  observateur.observe(colonne);

  // --- Poser, ramener, choisir ---

  function annoncerLaPose(rang) {
    annonce.textContent = libelleDe(rang);
  }

  function effacerLaTenue(e) {
    e.classList.remove('tri-tenue');
    e.style.translate = '';
    e.style.willChange = '';
  }

  // Pose (ou retour au plateau) : l'étiquette glisse de sa position de relâchement à sa place (FLIP) ; en mouvement réduit, fondu.
  function poser(rang, rangCase) {
    const e = etiquettes[rang];
    const avant = e.getBoundingClientRect();
    effacerLaTenue(e);
    placement = placer(placement, rang, rangCase);
    if (choisi === rang) choisi = null;
    rendre();
    annoncerLaPose(rang);
    const apres = e.getBoundingClientRect();
    if (reduit()) {
      animations.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-courte'), easing: 'linear' }));
    } else {
      const dx = avant.left - apres.left;
      const dy = avant.top - apres.top;
      if (dx !== 0 || dy !== 0) {
        animations.add(e.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: lireDuree('--duree-courte'), easing: lireJeton('--courbe-sortie') }));
      }
    }
  }

  function choisir(rang) {
    choisi = rang;
    rendre();
  }

  function toucherEtiquette(rang) {
    choisir(choisi === rang ? null : rang);
  }

  function toucherCase(c) {
    if (choisi === null) return;
    poser(choisi, c);
  }

  function toucherPlateau() {
    if (choisi === null || placement.cases[choisi] === null) return;
    poser(choisi, null);
  }

  entrees.forEach((c, rang) => c.bouton.addEventListener('click', () => { if (actif && !repondu) toucherCase(rang); }));
  plateau.addEventListener('click', (evenement) => { if (actif && !repondu && evenement.target === plateau) toucherPlateau(); });
  etiquettes.forEach((e, rang) => e.addEventListener('click', () => {
    if (clicSupprime) {
      clicSupprime = false;
      return;
    }
    if (actif && !repondu) toucherEtiquette(rang);
  }));

  // --- Glisser ---

  function appliquerLeDeplacement() {
    if (geste === null) return;
    geste.image = 0;
    const { dx, dy, x, y, etiquette } = geste;
    etiquette.style.translate = `${dx}px ${dy}px`;
    const cible = caseSousLePoint(geste.rectangles, x, y);
    if (cible !== geste.cible) {
      if (geste.cible !== null) entrees[geste.cible].allumee.style.opacity = '0';
      if (cible !== null) entrees[cible].allumee.style.opacity = '1';
      geste.cible = cible;
    }
  }

  function eteindreLesCases() {
    entrees.forEach((c) => { c.allumee.style.opacity = ''; });
  }

  function finirLeGeste() {
    if (geste === null) return null;
    const g = geste;
    geste = null;
    if (g.image) cancelAnimationFrame(g.image);
    eteindreLesCases();
    try { g.etiquette.releasePointerCapture(g.id); } catch { /* déjà relâchée */ }
    return g;
  }

  function surAppui(evenement, rang) {
    if (!actif || repondu || geste !== null || !evenement.isPrimary || (evenement.pointerType === 'mouse' && evenement.button !== 0)) return;
    const etiquette = etiquettes[rang];
    try { etiquette.setPointerCapture(evenement.pointerId); } catch { /* sans capture : le glisser reste suivi par la page */ }
    geste = {
      rang, id: evenement.pointerId, etiquette, x0: evenement.clientX, y0: evenement.clientY, x: evenement.clientX, y: evenement.clientY,
      dx: 0, dy: 0, tenu: false, cible: null, image: 0,
      // Mesurés une fois, à l'appui.
      rectangles: entrees.map((c) => rectangleDe(c.element)), plateau: rectangleDe(plateau),
    };
  }

  function surDeplacement(evenement) {
    if (geste === null || evenement.pointerId !== geste.id) return;
    geste.x = evenement.clientX;
    geste.y = evenement.clientY;
    geste.dx = geste.x - geste.x0;
    geste.dy = geste.y - geste.y0;
    if (!geste.tenu) {
      if (Math.hypot(geste.dx, geste.dy) <= seuil) return;
      geste.tenu = true;
      geste.etiquette.classList.add('tri-tenue');
      geste.etiquette.style.willChange = 'transform';
    }
    if (!geste.image) geste.image = requestAnimationFrame(appliquerLeDeplacement);
  }

  function retourALaPlace(g) {
    if (reduit()) {
      effacerLaTenue(g.etiquette);
      return;
    }
    const { dx, dy, etiquette } = g;
    const r = animerRessort({
      appliquer: (v) => { etiquette.style.translate = `${dx * v}px ${dy * v}px`; },
      depuis: 1,
      vers: 0,
      ressort: 'doux',
    });
    ressorts.add(r);
    r.termine.then(() => { ressorts.delete(r); if (!detruite) effacerLaTenue(etiquette); });
  }

  function surRelachement(evenement) {
    if (geste === null || evenement.pointerId !== geste.id) return;
    geste.x = evenement.clientX;
    geste.y = evenement.clientY;
    geste.dx = geste.x - geste.x0;
    geste.dy = geste.y - geste.y0;
    const cible = caseSousLePoint(geste.rectangles, geste.x, geste.y);
    const g = finirLeGeste();
    if (!g.tenu) return; // un toucher : le clic qui suit choisit l'étiquette
    clicSupprime = true;
    setTimeout(() => { clicSupprime = false; }, 0);
    const p = g.plateau;
    const surLePlateau = g.x >= p.gauche && g.x <= p.gauche + p.largeur && g.y >= p.haut && g.y <= p.haut + p.hauteur;
    if (cible !== null) poser(g.rang, cible);
    else if (surLePlateau) poser(g.rang, null);
    else retourALaPlace(g);
  }

  function surAnnulation(evenement) {
    if (geste === null || evenement.pointerId !== geste.id) return;
    const g = finirLeGeste();
    if (g.tenu) retourALaPlace(g);
  }

  etiquettes.forEach((e, rang) => {
    e.addEventListener('pointerdown', (evenement) => surAppui(evenement, rang));
    e.addEventListener('pointermove', surDeplacement);
    e.addEventListener('pointerup', surRelachement);
    e.addEventListener('pointercancel', surAnnulation);
  });

  // --- Clavier : chiffres 1 à n posent l'étiquette choisie, 0 la ramène, Échap libère le choix ---

  const ecran = () => zone.closest('.ecran-enfant') ?? zone;
  function surTouche(evenement) {
    if (!actif || repondu || detruite || evenement.defaultPrevented || evenement.altKey || evenement.ctrlKey || evenement.metaKey) return;
    const cible = evenement.target;
    if (!(cible instanceof Node) || !(ecran().contains(cible) || cible === document.body)) return;
    if (evenement.key === 'Escape') {
      if (choisi === null) return;
      evenement.preventDefault();
      choisir(null);
      return;
    }
    if (!/^[0-9]$/.test(evenement.key) || choisi === null) return;
    const n = Number(evenement.key);
    if (n > cases.length) return;
    evenement.preventDefault();
    poser(choisi, n === 0 ? null : n - 1);
  }
  document.addEventListener('keydown', surTouche);

  // --- Valider ---

  function envoyer() {
    if (!actif || repondu || detruite || !toutEstPlace(placement)) return;
    actif = false;
    repondu = true;
    valider.disabled = true;
    const saisie = saisieDuTri({ placement, cases, temps: 0 });
    surReponse({ reponse: saisie.reponse, reponsesProposees: saisie.reponsesProposees });
  }
  valider.addEventListener('click', envoyer);

  // --- Correction ---

  function etatDeLEtiquette(rang, etat, attendu) {
    const e = etiquettes[rang];
    e.classList.remove('tri-juste', 'tri-faux');
    e.querySelector('.tri-marque')?.remove();
    e.querySelector('.tri-bonne-case')?.remove();
    if (!etat) return;
    e.classList.add(`tri-${etat}`);
    const marque = noeud('span', 'tri-marque', e);
    marque.setAttribute('aria-hidden', 'true');
    marque.append(creerIcone(etat === 'juste' ? 'coche' : 'fermer', TAILLE_ICONE));
    if (!reduit()) animations.add(marque.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-courte'), easing: 'linear' }));
    if (etat === 'faux') {
      const bonne = noeud('span', 'tri-bonne-case', e);
      bonne.setAttribute('aria-hidden', 'true');
      bonne.textContent = formater(TEXTES_DU_TRI.bonneCase, { case: attendu });
      e.setAttribute('aria-label', `${libelleDe(rang)}, ${formater(TEXTES_DU_TRI.bonneCaseLue, { case: attendu })}`);
      if (!reduit()) {
        const amplitude = lireLongueur('--amplitude-secousse');
        const allers = Math.max(1, Math.round(lireNombre('--allers-retours-secousse')));
        const images = [{ transform: 'translateX(0)' }];
        for (let i = 0; i < allers; i += 1) images.push({ transform: `translateX(${amplitude}px)` }, { transform: `translateX(${-amplitude}px)` });
        images.push({ transform: 'translateX(0)' });
        animations.add(e.animate(images, { duration: lireDuree('--duree-moyenne'), easing: 'linear' }));
      }
    }
  }

  function montrerCorrection({ correction }) {
    corrige = true;
    etatsApresCorrection({ correction }).forEach((etat, rang) => etatDeLEtiquette(rang, etat, correction.attendu[rang]));
  }

  function effacerCorrection() {
    corrige = false;
    placement = creerPlacement(nombreDEtiquettes, cases.length);
    choisi = null;
    etiquettes.forEach((e, rang) => etatDeLEtiquette(rang, null, ''));
    rendre();
  }

  // --- Cycle de vie ---

  function activer() {
    if (detruite) return Promise.resolve();
    element.dataset.place = 'active';
    repondu = false;
    actif = true;
    plateau.inert = false;
    groupeCases.inert = false;
    rendre();
    ajuster();
    return Promise.resolve();
  }

  function desactiver() {
    actif = false;
    valider.disabled = true;
    if (!repondu) {
      plateau.inert = true;
      groupeCases.inert = true;
    }
  }

  // Une étiquette tenue revient à sa place sans animation ; le choix est libéré ; rien n'est posé.
  function annulerGeste() {
    const g = finirLeGeste();
    if (g) effacerLaTenue(g.etiquette);
    if (choisi !== null) choisir(null);
    if (repondu && !corrige && !detruite) {
      // L'écran n'a pas pris la réponse : la vue reprend, placements gardés.
      repondu = false;
    }
  }

  function detruire() {
    detruite = true;
    actif = false;
    finirLeGeste();
    document.removeEventListener('keydown', surTouche);
    observateur.disconnect();
    for (const a of animations) a.cancel();
    animations.clear();
    for (const r of ressorts) r.arreter();
    ressorts.clear();
    element.remove();
  }

  rendre();
  desactiver();

  return {
    element,
    activer,
    desactiver,
    montrerCorrection,
    effacerCorrection,
    annulerGeste,
    detruire,
    libelleDeLAttendu: () => '',
    libelleDeLaCorrection,
  };
}
