// Animateur de la carte après une partie (lot 212 § 6.7) : garde ce que la carte montrait, compare au retour et joue la différence par jouerSequence.
// Rien n'est stocké : les instantanés vivent en mémoire. Une erreur n'empêche jamais de jouer : la carte reste dans son état final.
import { annoncer as annoncerParDefaut } from '../design/annonce.js';
import { lireDuree, lireJeton, lireLongueur, lireNombre, mouvementReduit as mouvementReduitParDefaut } from '../design/mouvement.js';
import { jouerSequence as jouerSequenceParDefaut } from '../design/sequence.js';
import { emetteurDuJeu } from '../jeu/moteur/evenements.js';
import { MODE_CAMPAGNE } from '../jeu/moteur/constantes.js';
import { definirEcran, evenements as evenementsDuRouteur } from '../navigation/routeur.js';
import { signalerAuSon } from '../son/signal.js';
import { creerCarte } from './carte.js';
import { annoncesApresPartie, etapesApresPartie, transitionsEntre } from './regles-animations.js';

// Un jeton écrit avec une unité (« -35deg », « -100% ») : sa valeur numérique.
function lireValeur(nom, unite) {
  const valeur = lireJeton(nom);
  if (!valeur.endsWith(unite)) throw Object.assign(new Error('jeton_illisible'), { code: 'jeton_illisible' });
  const n = Number(valeur.slice(0, -unite.length));
  if (Number.isNaN(n)) throw Object.assign(new Error('jeton_illisible'), { code: 'jeton_illisible' });
  return n;
}

// Les nombres du § 6.6, lus dans jetons.css (§ 6.1 et jetons existants).
export function lireJetonsDesAnimations() {
  return {
    colonieEchelleDepart: lireNombre('--carte-colonie-echelle-depart'),
    colonieEchelleRebond: lireNombre('--carte-colonie-echelle-rebond'),
    colonieDuree: lireDuree('--carte-colonie-duree'),
    etoileDebut: lireDuree('--carte-etoile-debut'),
    etoilePas: lireDuree('--carte-etoile-pas'),
    etoileDuree: lireDuree('--carte-etoile-duree'),
    etoileEchelleRebond: lireNombre('--carte-etoile-echelle-rebond'),
    etoileRotationDepart: lireValeur('--carte-etoile-rotation-depart', 'deg'),
    annonceDebut: lireDuree('--carte-annonce-debut'),
    strieDebut: lireDuree('--carte-strie-debut'),
    strieDuree: lireDuree('--carte-strie-duree'),
    pointSuivantDebut: lireDuree('--carte-point-suivant-debut'),
    fonduDuree: lireDuree('--carte-fondu-duree'),
    descenteDebut: lireDuree('--carte-descente-debut'),
    descenteDuree: lireDuree('--carte-descente-duree'),
    couvercleLevee: lireLongueur('--carte-couvercle-levee'),
    couvercleLeveeDuree: lireDuree('--carte-couvercle-levee-duree'),
    couvercleDepartDuree: lireDuree('--carte-couvercle-depart-duree'),
    couvercleRotation: lireValeur('--carte-couvercle-rotation', 'deg'),
    couvercleDepartX: lireLongueur('--carte-couvercle-depart-x'),
    couvercleDepartY: lireLongueur('--carte-couvercle-depart-y'),
    refletDuree: lireDuree('--carte-reflet-duree'),
    refletDepart: lireValeur('--carte-reflet-depart', '%'),
    refletArrivee: lireValeur('--carte-reflet-arrivee', '%'),
    max: lireDuree('--duree-celebration-max'),
  };
}

const minuterieParDefaut = { apres: (ms, fn) => { const id = setTimeout(fn, ms); return () => clearTimeout(id); } };

function pointDuModele(modele, idNiveau) {
  for (const m of modele?.mondes ?? []) {
    const p = m.points.find((x) => x.niveau === idNiveau);
    if (p) return p;
  }
  return null;
}

// La transformation de repos d'un élément (la densité d'un point) reste sous celle de l'animation.
function composerAvecLeRepos(element, images) {
  const repos = typeof getComputedStyle === 'function' ? getComputedStyle(element).transform : 'none';
  if (!repos || repos === 'none') return images;
  return images.map((image) => (image.transform ? { ...image, transform: `${image.transform} ${repos}` } : image));
}

export function creerAnimateurDeLaCarte(dependances = {}) {
  const d = {
    emetteur: emetteurDuJeu,
    evenementsDeNavigation: evenementsDuRouteur,
    jouerSequence: jouerSequenceParDefaut,
    annoncer: annoncerParDefaut,
    lireJetons: lireJetonsDesAnimations,
    minuterie: minuterieParDefaut,
    mouvementReduit: mouvementReduitParDefaut,
    signalerLeRepos: () => {},
    composer: composerAvecLeRepos,
    ...dependances,
  };
  const { carte } = d;

  let montre = carte.instantane();
  let enAttente = null;
  let enCours = null;

  // Règle d'architecture 7 : une partie du mode test ne met rien en attente ; seule la campagne s'anime.
  const desabonner = d.emetteur.abonnerAuxFinsDePartie((fin) => {
    if (fin && fin.mode === MODE_CAMPAGNE && fin.modeTest !== true) enAttente = fin.niveau ?? null;
  });

  // Lot 310 : ni résultat à montrer au retour, ni enchaînement en cours ; l'état venu du serveur n'est appliqué qu'à ce moment, pour ne pas se mêler à l'animation.
  const auRepos = () => enAttente === null && enCours === null;

  function surCachee() {
    if (enCours) enCours.passer();
    montre = carte.instantane();
  }

  function resoudre(etape, fantomes, couvercles) {
    const c = etape.cible;
    switch (etape.role) {
      case 'colonie':
      case 'point': return carte.elementDeLaColonie(c.niveau);
      case 'etoile': return carte.elementsDesEtoiles(c.niveau)[c.indice] ?? null;
      case 'strie': return carte.elementDeLaStrie(c.monde);
      case 'fantome-point':
      case 'fantome-or': return fantomes.get(c.niveau) ?? null;
      // Le couvercle fantôme a deux couches : la levée déplace le couvercle, le départ emporte l'ensemble (deux animations sur un même élément s'écraseraient).
      case 'couvercle-levee': return couvercles.get(c.monde)?.firstElementChild ?? null;
      case 'couvercle-depart': return couvercles.get(c.monde) ?? null;
      case 'reflet': return carte.poserCalqueDeReflet(c.niveau);
      default: return null;
    }
  }

  function jouer(t, avant) {
    const reduit = d.mouvementReduit();
    const { etapes, debuts } = etapesApresPartie(t, d.lireJetons());
    const annonces = annoncesApresPartie(t, debuts);
    const descente = etapes.find((e) => e.role === 'descente') ?? null;

    // Les fantômes sont posés avant la première image.
    const fantomes = new Map();
    const couvercles = new Map();
    for (const e of etapes) {
      if ((e.role === 'fantome-point' || e.role === 'fantome-or') && !fantomes.has(e.cible.niveau)) {
        fantomes.set(e.cible.niveau, carte.poserFantomeDuPoint(e.cible.niveau, pointDuModele(avant.modele, e.cible.niveau)));
      }
      if (e.role === 'couvercle-levee' && !couvercles.has(e.cible.monde)) {
        couvercles.set(e.cible.monde, carte.poserFantomeDuCouvercle(e.cible.monde, avant.modele.mondes.find((m) => m.monde === e.cible.monde)));
      }
    }
    const aJouer = etapes.filter((e) => e.images).map((e) => {
      const element = resoudre(e, fantomes, couvercles);
      if (!element) throw Object.assign(new Error(`cible_introuvable : ${e.role}`), { code: 'cible_introuvable' });
      const images = e.trace ? e.images : d.composer(element, e.images);
      const pret = { element, images, debut: e.debut, duree: e.duree, courbe: e.courbe };
      if (e.trace) pret.trace = true;
      return pret;
    });

    // Une étape refusée par preparerSequence lève ici, avant toute minuterie.
    const sequence = d.jouerSequence(aJouer);
    signalerAuSon('carte-animee', { etapes: etapes.map(({ role, debut }) => ({ role, debut })) });
    const cetEnchainement = { passer: () => sequence.passer() };
    enCours = cetEnchainement;

    const annulations = [];
    const parties = new Set();
    let descendu = false;
    const lancerAnnonce = (i) => { parties.add(i); d.annoncer(annonces[i].texte); };
    // Mouvement réduit : rien de daté ; la fin montre l'état final et la dernière annonce.
    if (!reduit) {
      if (descente) annulations.push(d.minuterie.apres(descente.debut, () => { descendu = true; carte.zoomerSur(descente.cible.monde, { duree: descente.duree }); }));
      annonces.forEach((a, i) => {
        if (a.debut <= 0) lancerAnnonce(i);
        else annulations.push(d.minuterie.apres(a.debut, () => lancerAnnonce(i)));
      });
    }

    const finir = () => {
      for (const annuler of annulations) annuler();
      if (descente && !descendu) {
        if (reduit) carte.zoomerSur(descente.cible.monde);
        else carte.zoomerSur(descente.cible.monde, { transition: false });
      }
      const dernier = annonces.length - 1;
      if (dernier >= 0 && !parties.has(dernier)) lancerAnnonce(dernier);
      // L'état final des images est celui du dessin : les effets gardés à la fin ne servent plus.
      for (const { element } of aJouer) {
        for (const a of element.getAnimations?.() ?? []) if (a.constructor?.name === 'Animation') a.cancel();
      }
      carte.retirerAjouts();
      if (enCours === cetEnchainement) enCours = null;
      if (auRepos()) d.signalerLeRepos();
    };
    Promise.resolve(sequence.termine).then(finir, (erreur) => { console.error(erreur); finir(); });
  }

  function surVisible() {
    const apres = carte.instantane();
    const avant = montre;
    const t = transitionsEntre({ avant, apres, niveau: enAttente });
    enAttente = null;
    montre = apres;
    if (!t) {
      if (auRepos()) d.signalerLeRepos();
      return;
    }
    try {
      if (carte.vue() !== 'zoom' || carte.mondeAffiche() !== t.monde) carte.zoomerSur(t.monde, { transition: false });
      jouer(t, avant);
    } catch (erreur) {
      console.error(erreur);
      carte.retirerAjouts();
      enCours = null;
      d.signalerLeRepos();
    }
  }

  d.evenementsDeNavigation.addEventListener('carte-cachee', surCachee);
  d.evenementsDeNavigation.addEventListener('carte-visible', surVisible);

  return {
    instantaneMontre: () => montre,
    niveauEnAttente: () => enAttente,
    auRepos,
    detruire() {
      desabonner();
      d.evenementsDeNavigation.removeEventListener('carte-cachee', surCachee);
      d.evenementsDeNavigation.removeEventListener('carte-visible', surVisible);
      if (enCours) enCours.passer();
    },
  };
}

let demarre = false;
let animateur = null;

const abonnesAuRepos = [];

// Lot 310 : vrai tant qu'aucune carte n'est créée.
export function carteAuRepos() {
  return animateur === null || animateur.auRepos();
}

// fn() est appelée chaque fois que la carte revient au repos ; une erreur de fn est écrite, jamais propagée.
export function surCarteAuRepos(fn) {
  abonnesAuRepos.push(fn);
}

function signalerLeRepos() {
  for (const fn of abonnesAuRepos) {
    try {
      fn();
    } catch (erreur) {
      console.error(erreur);
    }
  }
}

// L'écran « carte » du lot 202 est repris tel quel ; l'animateur s'attache à chaque carte créée (l'ancien est détruit si la carte est recréée).
export function demarrerAnimationsDeLaCarte() {
  if (demarre) return;
  demarre = true;
  definirEcran('carte', (conteneur) => {
    const carte = creerCarte(conteneur);
    if (animateur) animateur.detruire();
    animateur = creerAnimateurDeLaCarte({ carte, signalerLeRepos });
    return carte;
  });
}
