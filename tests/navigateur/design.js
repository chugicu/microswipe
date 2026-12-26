// Catalogue et contrôles des lots 105 (16 à 22) et 106 (14 à 20, marqués « L106 ») : tous les composants communs avec des textes fictifs ; les lots suivants y ajoutent les leurs.
import { installerMatieres } from '../../client/design/matieres.js';
import { MILIEUX, poserMilieu } from '../../client/design/milieux.js';
import { ouvrirDialogue } from '../../client/design/dialogue.js';
import { ouvrirFiche } from '../../client/design/fiche.js';
import { creerScotch } from '../../client/design/scotch.js';
import { creerTrio, creerRangeeDEtoiles } from '../../client/design/etoiles.js';
import { pileDeRetour } from '../../client/design/retour.js';
import { jouerSequence } from '../../client/design/sequence.js';
import { ICONES, creerIcone } from '../../client/design/icones.js';
import { OBJETS_DE_PAILLASSE, creerObjet } from '../../client/design/objets.js';
import { OBJETS_CARTOON } from '../../client/design/objets-cartoon.js';
import { ETATS_DE_PASTILLE, creerPastilleDEtat } from '../../client/design/pastille-etat.js';
import { annoncer } from '../../client/design/annonce.js';
import { creerLame } from '../../client/design/lame.js';
import { creerCarteInvitation } from '../../client/design/invitation.js';
import { creerEcranVide } from '../../client/design/ecran-vide.js';
import { creerMedaillon } from '../../client/design/medaillon.js';
import { creerTampon } from '../../client/design/tampon.js';
import { gesteMimeDe } from '../../client/fiche/gestes-mimes.js';
import { demarrerOrientation, evenements as evenementsOrientation } from '../../client/coquille/orientation.js';
import { creerVueSwipe } from '../../client/jeu/swipe/vue-swipe.js';
import { TEXTES_DU_JEU } from '../../client/jeu/ecran/regles-ecran.js';
import { creerVueQcu } from '../../client/jeu/qcu/vue-qcu.js';
import '../../client/jeu/qcu/qcu.js';
import { creerIcone as iconeDuJeu } from '../../client/design/icones.js';

installerMatieres();

const racine = document.getElementById('catalogue');

function el(nom, classe, texte, parent = racine) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  parent.append(e);
  return e;
}
const rangee = (parent = racine, classe = 'rangee') => el('div', classe, undefined, parent);
const section = (titre) => el('h2', '', titre);
function bouton(classe, texte, parent, extra = {}) {
  const b = el('button', classe, texte, parent);
  b.type = 'button';
  if (extra.desactive) b.disabled = true;
  return b;
}
const icone = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="currentColor"/></svg>';
function avecIcone(b) { b.insertAdjacentHTML('afterbegin', icone); return b; }

el('h1', '', 'Catalogue du design system');
el('p', '', 'Textes fictifs. Largeur de référence : 390 px ; colonne jusqu\'à 768 px, centrée. Se regarde aussi à quatre tailles : grands-ecrans.html.');

// --- Contrôles ---
const barre = rangee();
const lancer = bouton('bouton-secondaire', 'Lancer', barre);
lancer.id = 'lancer';
const resume = el('p', '', '');
resume.id = 'resume';
const resultats = el('ul', '');
resultats.id = 'resultats';

// --- Jetons ---
section('Jetons de couleur');
const couleurs = rangee();
const jetons = [...document.styleSheets]
  .filter((f) => f.href && f.href.endsWith('jetons.css'))
  .flatMap((f) => [...f.cssRules])
  .flatMap((r) => [...r.style]).filter((n) => n.startsWith('--'));
for (const nom of jetons) {
  const valeur = getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
  if (!/^(#|rgba?\()/.test(valeur)) continue;
  const p = el('div', 'pastille', undefined, couleurs);
  const echantillon = el('i', '', undefined, p);
  echantillon.style.background = `var(${nom})`;
  el('span', '', nom.slice(2), p);
}

section('Échelle typographique');
const echelle = el('div', 'echelle');
for (const [nom, police] of [['texte-score', 'Bricolage Grotesque'], ['texte-titre-1', 'Bricolage Grotesque'], ['texte-titre-2', 'Bricolage Grotesque'], ['texte-question', 'Inter'], ['texte-bouton', 'Inter'], ['texte-corps', 'Inter'], ['texte-petit', 'Inter'], ['texte-legende', 'Inter'], ['texte-ruban', 'Caveat']]) {
  const p = el('p', '', `${nom} · ${police} · Titre d'essai 0123456789`, echelle);
  p.style.font = `var(--${nom})`;
}

// --- Boutons ---
section('Boutons');
const claire = el('div', 'zone paillasse-claire');
for (const [classe, texte] of [['bouton-principal', 'Jouer'], ['bouton-boss', 'Jouer le boss'], ['bouton-tous-les-mondes', 'Tous les mondes'], ['bouton-secondaire', 'Rejouer'], ['lien-action', 'Revoir'], ['bouton-danger', 'Archiver']]) {
  const r = rangee(claire);
  avecIcone(bouton(classe, texte, r));
  avecIcone(bouton(classe, texte, r, { desactive: true }));
}
const sombre = el('div', 'zone paillasse-sombre');
bouton('bouton-boss', 'Jouer le boss', sombre);
const surGelose = el('div', 'zone gelose');
poserMilieu(surGelose, 'sang');
const bg = bouton('bouton-icone sur-gelose', '', surGelose); bg.setAttribute('aria-label', 'Essai'); bg.insertAdjacentHTML('afterbegin', icone);
const surEncre = el('div', 'zone encre');
const be = bouton('bouton-icone sur-encre', '', surEncre); be.setAttribute('aria-label', 'Essai'); be.style.color = 'var(--creme)'; be.insertAdjacentHTML('afterbegin', icone);

// Indicateur de chargement (design system § 9.10, lot 315) : toujours avec un texte.
const enCours = el('div', 'zone paillasse-claire');
const boutonEnCours = bouton('bouton-principal', 'Enregistrement…', rangee(enCours), { desactive: true });
const anneau = document.createElement('span');
anneau.className = 'indicateur';
anneau.setAttribute('aria-hidden', 'true');
boutonEnCours.prepend(anneau);

// --- Matières ---
section('Matières');
const m1 = el('div', 'matiere paillasse-claire', 'Paillasse claire');
const m2 = el('div', 'matiere paillasse-sombre', 'Paillasse sombre');
const cles = [...Object.keys(MILIEUX), 'cle-inconnue'];
for (const cle of cles) {
  const g = el('div', 'matiere gelose', `Gélose : ${cle}`);
  poserMilieu(g, cle);
}

// --- Scotch ---
section('Scotch');
const scotchs = rangee();
scotchs.append(creerScotch({ texte: 'Monde 1 · −4°', angle: -4 }), creerScotch({ texte: 'à réviser · +3°', angle: 3, revision: true }));

// --- Étoiles ---
section('Étoiles');
for (const variante of ['fiche', 'fin']) {
  el('p', '', `Trio « ${variante} », de 0 à 3 étoiles`);
  const r = rangee();
  for (let n = 0; n <= 3; n += 1) {
    r.append(creerTrio({ nombre: n, variante, pourcentages: ['60 %', '80 %', '100 %'], libelle: `${n} étoiles sur 3` }));
  }
}
el('p', '', 'Rangée sombre, de 0 à 3 étoiles');
const sr = rangee();
for (let n = 0; n <= 3; n += 1) sr.append(creerRangeeDEtoiles({ nombre: n }));

// --- Ouvertures ---
section('Fiches et dialogues');
const ouvertures = rangee();
const contenuFiche = () => { const d = document.createElement('div'); d.append(Object.assign(document.createElement('h2'), { textContent: 'Titre d’essai', className: 'fiche-titre-essai' })); return d; };
bouton('bouton-secondaire', 'Ouvrir une fiche claire', ouvertures).addEventListener('click', () => ouvrirFiche({ libelle: 'Fiche d’essai', contenu: contenuFiche() }));
bouton('bouton-secondaire', 'Ouvrir une fiche sombre', ouvertures).addEventListener('click', () => ouvrirFiche({ libelle: 'Fiche sombre d’essai', sombre: true, contenu: contenuFiche() }));
const essai = (extra = {}) => ouvrirDialogue({ titre: 'Titre d’essai', texte: 'Texte d’essai pour le dialogue.', action: { libelle: 'Confirmer', surAppui() {} }, ...extra });
bouton('bouton-secondaire', 'Ouvrir un dialogue', ouvertures).addEventListener('click', () => essai());
bouton('bouton-secondaire', 'Ouvrir un dialogue irréversible', ouvertures).addEventListener('click', () => essai({ irreversible: true }));
bouton('bouton-secondaire', 'Ouvrir deux dialogues', ouvertures).addEventListener('click', () => { essai({ titre: 'Premier' }); essai({ titre: 'Second' }); });

// --- Mouvement (lot 106) ---
section('Mouvement : séquence d’essai');
el('p', '', 'Trois carrés apparaissent l’un après l’autre en 1 200 ms ; un toucher n’importe où saute à la fin.');
const zoneSequence = el('div', 'zone paillasse-claire');
const carres = rangee(zoneSequence);
const creerCarres = () => {
  carres.replaceChildren();
  return [0, 1, 2].map(() => el('i', 'carre-essai', undefined, carres));
};
const etapesEssai = (elements) => elements.map((element, i) => ({
  element, debut: i * 400, duree: 400, courbe: 'courbe-sortie',
  images: [{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'scale(1)' }],
}));
bouton('bouton-secondaire', 'Jouer la séquence', zoneSequence).addEventListener('click', () => jouerSequence(etapesEssai(creerCarres())));
creerCarres();
el('p', '', 'Le dialogue (normal et irréversible) et la fiche (qui monte, se tire par le haut ou par son contenu remonté) s’ouvrent dans la section suivante.');
const surPapier = el('div', 'zone paillasse-claire');
el('p', '', 'Bouton de danger sur paillasse claire (sans fond) :', surPapier);
bouton('bouton-danger', 'Archiver', surPapier);

// --- Navigation et écrans (lot 106, étape 2) ---
section('Lames (lignes de Profil)');
const zoneLames = el('div', 'zone paillasse-claire');
const colonne = el('div', 'colonne-lames', undefined, zoneLames);
colonne.append(
  creerLame({ icone: 'installer', texte: 'Ligne d’action d’essai', surAppui() {} }),
  creerLame({ icone: 'envoi', texte: 'Ligne d’information d’essai' }),
  creerLame({ icone: 'elo', texte: 'Autre ligne d’information' }),
);

section('Carte d’invitation');
for (const moyen of ['bouton', 'consignes']) {
  el('p', '', `Moyen : ${moyen}`);
  const zone = el('div', 'zone');
  zone.append(creerCarteInvitation({ moyen, surInstaller() {}, surPlusTard() {} }));
}

section('Écran vide');
const zoneVide = el('div', 'zone paillasse-claire ecran-vide-essai');
zoneVide.append(creerEcranVide({ icone: 'collection', texte: 'Texte d’essai d’un écran vide.' }));

section('Colonne de lecture et zone de jeu');
const blocLargeur = (classe, texte) => {
  const b = el('div', `${classe} bloc-largeur`, texte);
  const mesure = el('span', '', '', b);
  const maj = () => { mesure.textContent = ` : ${Math.round(b.getBoundingClientRect().width)} px`; };
  maj();
  addEventListener('resize', maj);
};
blocLargeur('colonne-de-lecture', 'Colonne de lecture (560 px au plus à partir de 600 px)');
blocLargeur('zone-de-jeu', 'Zone de jeu (560 px au plus à partir de 600 px)');

section('Tourne ton téléphone');
let mesureOrientation = { largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'portrait-primary' };
let signalOrientation = () => {};
demarrerOrientation({ lireMesures: () => mesureOrientation, ecouter: (fn) => { signalOrientation = fn; } });
evenementsOrientation.addEventListener('orientation-change', () => {});
const orientation = rangee();
bouton('bouton-secondaire', 'Afficher l’écran (téléphone en paysage)', orientation).addEventListener('click', () => { mesureOrientation = { largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'landscape-primary' }; signalOrientation(); });
bouton('bouton-secondaire', 'Cacher l’écran', orientation).addEventListener('click', () => { mesureOrientation = { largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'portrait-primary' }; signalOrientation(); });

section('Objets de paillasse (lots 202 et 216)');
el('p', '', 'Style sérieux, puis style cartoon : à plat, puis dans la pose de la vue zoomée, puis dans celle de la pile.');
// Mise en page propre au catalogue : chaque objet dans sa case, sans chevauchement.
function rangeeDObjets() {
  const r = rangee(el('div', 'zone paillasse-claire'));
  Object.assign(r.style, { display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'flex-end', padding: '16px' });
  return r;
}
function caseDObjet(parent, nom, style, rotation = 0, echelle = 1) {
  const c = el('div', '', undefined, parent);
  Object.assign(c.style, { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' });
  const objet = creerObjet(nom, style);
  const taille = Math.max(Number(objet.getAttribute('width')), Number(objet.getAttribute('height'))) * echelle;
  const cadre = el('div', '', undefined, c);
  Object.assign(cadre.style, { width: `${taille * 1.3}px`, height: `${taille * 1.3}px`, display: 'flex', alignItems: 'center', justifyContent: 'center' });
  objet.style.transform = `rotate(${rotation}deg) scale(${echelle})`;
  cadre.append(objet);
  el('span', '', nom, c);
}
for (const [style, nomDuStyle, objets] of [['serieux', 'Sérieux', OBJETS_DE_PAILLASSE], ['cartoon', 'Cartoon', OBJETS_CARTOON]]) {
  for (const [titre, pose] of [['à plat', () => [0, 1]], ['pose de la vue zoomée', (o) => [o.poseZoom.rotation, 1]], ['pose de la pile', (o) => [o.posePile.rotation, o.posePile.echelle * 0.6]]]) {
    el('p', '', `${nomDuStyle}, ${titre}`);
    const ligne = rangeeDObjets();
    for (const o of objets) caseDObjet(ligne, o.nom, style, ...pose(o));
  }
}

section('Pastille d’état (lot 202)');
const pastilles = rangee(el('div', 'zone paillasse-claire'));
for (const etat of ETATS_DE_PASTILLE) {
  const p = el('div', 'pastille', undefined, pastilles);
  p.append(creerPastilleDEtat({ etat, texte: etat === 'maitrise' ? '✓' : etat === 'ferme' ? '' : '3' }));
  el('span', '', etat, p);
}

section('Annonce (lot 202)');
bouton('bouton-secondaire', 'Annoncer « Niveau réussi · 2 étoiles »', rangee()).addEventListener('click', () => annoncer('Niveau réussi · 2 étoiles'));

// --- Lot 203 : médaillon, tampon, paillasse sombre et focus, geste mimé ---
section('Médaillon (lot 203)');
const zoneMedaillons = el('div', 'zone paillasse-claire');
const medaillons = [];
for (const milieu of ['sang', 'bcp']) {
  const r = rangee(zoneMedaillons);
  for (const [cas, aspect] of [['colonie', 'lisse'], ['colonie', 'muqueuse'], ['colonie', 'rugueuse'], ['jamais-joue'], ['boss-ouvert'], ['boss-verrouille']]) {
    const m = creerMedaillon({ cas, milieu, aspect });
    r.append(m.element);
    medaillons.push(m);
  }
}
bouton('bouton-secondaire', 'Rejouer l’apparition', zoneMedaillons).addEventListener('click', () => medaillons.forEach((m) => m.jouerApparition()));

section('Tampon (lot 203)');
const zoneTampon = el('div', 'zone paillasse-claire');
zoneTampon.append(creerTampon());

section('Paillasse sombre et focus (lot 203)');
const zoneSombre = el('div', 'zone paillasse-sombre');
bouton('bouton-boss', 'Jouer', zoneSombre);
const bi = bouton('bouton-icone sur-encre', '', zoneSombre); bi.setAttribute('aria-label', 'Fermer'); bi.style.color = 'var(--creme)'; bi.append(creerIcone('fermer', 18));
el('p', '', 'Au clavier (Tab) : anneau orange de 3 px, décalé de 3 px.', zoneSombre);

section('Geste mimé (lot 203)');
const zoneGeste = el('div', 'zone paillasse-claire');
const swipe = gesteMimeDe('swipe')();
zoneGeste.append(swipe.element);
let gesteEnCours = swipe.lancer();
bouton('bouton-secondaire', 'Relancer le geste', zoneGeste).addEventListener('click', () => { gesteEnCours.arreter(); gesteEnCours = swipe.lancer(); });

// --- Lot 204 : carte de swipe, boutons de direction, correction ---
// Une vue de swipe réelle dans une boîte de la taille d'un plateau de téléphone, sur des réglages fictifs.
const reglagesFictifs = (directions, dessin) => JSON.stringify({ v: 1, correspondances: {}, swipe: { directions, dessin: dessin ? 'oui' : 'non' } });
const dir = (sens, reponse, libelle = reponse) => ({ sens, reponse, libelle });
function vueDuCatalogue(parent, { enonce, directions, dessin }) {
  const boite = el('div', 'zone paillasse-claire boite-swipe', undefined, parent);
  Object.assign(boite.style, { position: 'relative', width: '358px', height: '460px', overflow: 'hidden' });
  const vue = creerVueSwipe({
    question: { id: 'Q-000001', mecanique: 'swipe', forme: 'normale', faits: [], attendu: [directions[0].reponse], leurres: [] },
    ligne: { 'Énoncé': enonce },
    niveau: { 'Réglages': reglagesFictifs(directions, dessin) },
    index: { faitsParCle: new Map() },
    zone: boite,
    aleatoire: Math.random,
    surReponse: () => {},
  });
  vue.element.dataset.place = 'active';
  Object.assign(vue.element.style, { position: 'absolute', inset: '0' });
  boite.append(vue.element);
  return vue;
}
const DEUX = [dir('gauche', 'Réponse 1'), dir('droite', 'Réponse 2')];

section('Carte de swipe (lot 204)');
el('p', '', 'Avec et sans dessin, texte court et long. Le bouton tire une nouvelle couleur de dessin.');
const cartes = rangee();
Object.assign(cartes.style, { display: 'flex', flexWrap: 'wrap', gap: '16px' });
const avecDessin = [];
const nouvelleCarteDessinee = () => vueDuCatalogue(cartes, { enonce: 'Énoncé fictif court', directions: DEUX, dessin: true });
avecDessin.push(nouvelleCarteDessinee());
vueDuCatalogue(cartes, { enonce: 'Énoncé fictif court', directions: DEUX, dessin: false });
vueDuCatalogue(cartes, { enonce: `Énoncé fictif long. ${'Texte de remplissage fictif. '.repeat(10)}`, directions: DEUX, dessin: false });
bouton('bouton-secondaire', 'Nouvelle couleur', rangee()).addEventListener('click', () => {
  const ancienne = avecDessin.pop();
  const boite = ancienne.element.parentElement;
  ancienne.detruire();
  const nouvelle = nouvelleCarteDessinee();
  boite.replaceWith(nouvelle.element.parentElement);
  avecDessin.push(nouvelle);
});

section('Boutons de direction (lot 204)');
el('p', '', 'Éteint, allumé à 0,6 et à 1, juste, faux, libellé long.');
const directionsAffichees = rangee();
Object.assign(directionsAffichees.style, { display: 'flex', flexWrap: 'wrap', gap: '16px' });
const vueBoutons = vueDuCatalogue(directionsAffichees, {
  enonce: 'Énoncé fictif',
  directions: [dir('haut', 'oui'), dir('gauche', 'Réponse 1'), dir('droite', 'Réponse 2'), dir('bas', 'non'), dir('bas-droite', 'Réponse 3', 'Libellé fictif très long')],
  dessin: false,
});
const calque = (sens) => vueBoutons.element.querySelector(`.direction[data-sens="${sens}"] .direction-allumee`);
// Allumage figé pour le regard : opacité et échelle comme au fil du geste (§ 6.5).
Object.assign(calque('gauche').style, { opacity: '0.6', transform: 'scale(1.012)' });
Object.assign(calque('droite').style, { opacity: '1', transform: 'scale(1.02)' });
// Juste et faux : une vraie réponse fausse (bouton droit), puis la carte remise en place pour qu'on la voie.
const vueCorrigee = vueDuCatalogue(directionsAffichees, { enonce: 'Énoncé fictif', directions: DEUX, dessin: false });
vueCorrigee.activer().then(() => {
  vueCorrigee.element.querySelector('.direction[data-sens="droite"]').click();
  setTimeout(() => { vueCorrigee.montrerCorrection({ juste: false }); vueCorrigee.annulerGeste(); }, 600);
});

section('Correction (lot 204)');
const zoneCorrection = el('div', 'zone paillasse-claire');
const juste = el('div', 'bandeau-correction bandeau-juste', undefined, zoneCorrection);
juste.append(iconeDuJeu('coche', 24));
el('span', 'bandeau-correction-texte', TEXTES_DU_JEU.juste, juste);
const faux = el('div', 'bandeau-correction bandeau-faux', undefined, zoneCorrection);
faux.append(iconeDuJeu('fermer', 24));
el('span', 'bandeau-correction-texte', TEXTES_DU_JEU.faux, faux);
const detail = el('span', 'bandeau-detail', TEXTES_DU_JEU.bonneReponse.split('{libelle}')[0], faux);
el('strong', '', 'Réponse 1', detail);
bouton('bouton-secondaire', 'Ouvrir le dialogue de sortie', rangee()).addEventListener('click', () => ouvrirDialogue({
  titre: TEXTES_DU_JEU.dialogueTitre,
  texte: TEXTES_DU_JEU.dialogueTexte,
  action: { libelle: TEXTES_DU_JEU.dialogueQuitter, surAppui: () => {} },
  secondaire: { libelle: TEXTES_DU_JEU.dialogueRester, surAppui: () => {} },
  irreversible: true,
}));

// --- Lot 205 : choix de QCU et geste mimé du QCU (aucun contenu médical) ---
section('Choix de QCU (lot 205)');
function qcuDuCatalogue({ enonce, choix, etat, hauteur = 440, longs = false }) {
  const boite = el('div', 'zone paillasse-claire plateau-de-jeu', undefined, undefined);
  boite.style.height = `${hauteur}px`;
  const leurres = Array.from({ length: choix - 1 }, (_, i) => (longs ? `Leurre fictif ${i + 1} très long pour essayer les choix sur plusieurs lignes dans le catalogue` : `Leurre ${i + 1}`));
  const vue = creerVueQcu({
    question: { id: 'Q-CATALOGUE', attendu: ['Réponse propre A'], leurres },
    ligne: { 'Énoncé': enonce },
    niveau: { 'Réglages': JSON.stringify({ v: 1, qcu: { choix } }) },
    zone: boite,
    aleatoire: () => 0,
    surReponse() {},
  });
  boite.append(vue.element);
  vue.activer();
  const boutonsDuCatalogue = [...vue.element.querySelectorAll('.choix-qcu')];
  if (etat === 'juste' || etat === 'faux') {
    const rang = boutonsDuCatalogue.findIndex((b) => b.textContent.startsWith('Réponse propre') === (etat === 'juste'));
    boutonsDuCatalogue[rang].click();
    vue.montrerCorrection({ juste: etat === 'juste', correction: {} });
  }
  return boite;
}
const COURT = 'Énoncé fictif court';
const LONG = 'Énoncé fictif très long pour essayer le défilement du cadre. '.repeat(12);
for (const [titre, options] of [
  ['Repos, quatre choix', { enonce: COURT, choix: 4 }],
  ['Juste', { enonce: COURT, choix: 4, etat: 'juste' }],
  ['Faux', { enonce: COURT, choix: 4, etat: 'faux' }],
  ['Deux choix', { enonce: COURT, choix: 2 }],
  ['Cinq choix, énoncé long', { enonce: LONG, choix: 5 }],
  ['Choix longs', { enonce: COURT, choix: 3, longs: true }],
]) {
  el('h3', '', titre);
  qcuDuCatalogue(options);
}

section('Geste mimé du QCU (lot 205)');
const zoneGesteQcu = el('div', 'zone paillasse-claire');
const gesteQcu = gesteMimeDe('qcu')();
zoneGesteQcu.append(gesteQcu.element);
let gesteQcuEnCours = gesteQcu.lancer();
bouton('bouton-secondaire', 'Relancer le geste', zoneGesteQcu).addEventListener('click', () => { gesteQcuEnCours.arreter(); gesteQcuEnCours = gesteQcu.lancer(); });

section('Icônes');
const icones = rangee(el('div', 'zone paillasse-claire'));
for (const nom of Object.keys(ICONES)) {
  const p = el('div', 'pastille', undefined, icones);
  p.append(creerIcone(nom, 24));
  el('span', '', nom, p);
}

// --- Contrôles automatiques ---
const attendre = (condition, delai = 1500) => new Promise((resolve, reject) => {
  const debut = performance.now();
  (function boucle() {
    if (condition()) resolve();
    else if (performance.now() - debut > delai) reject(new Error('délai dépassé'));
    else setTimeout(boucle, 20);
  }());
});
const verifier = (c, m) => { if (!c) throw new Error(m); };
const dialogues = () => document.querySelectorAll('.dialogue-voile');
const touche = (cible, key, extra = {}) => cible.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra }));
const fichesVisibles = () => document.querySelectorAll('.fiche');
const fermerTout = async () => {
  for (const f of fichesVisibles()) f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await attendre(() => document.querySelectorAll('.fiche, .fiche-voile').length === 0).catch(() => {});
  for (const v of [...document.querySelectorAll('.fiche, .fiche-voile')]) v.remove();
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const retourArriere = async () => { history.back(); await pause(150); };
function doigt(cible, type, y, t) {
  const touche = new Touch({ identifier: 1, target: cible, clientX: 100, clientY: y });
  cible.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [touche], changedTouches: [touche] }));
}
// Un glissement lent : 10 points, 100 ms entre chacun (vitesse faible).
async function glisser(f, fraction, cible = f.element) {
  const h = f.element.offsetHeight;
  doigt(cible, 'touchstart', 100, 0);
  for (let i = 1; i <= 10; i += 1) { doigt(cible, 'touchmove', 100 + (h * fraction * i) / 10, i); await pause(100); }
  doigt(cible, 'touchend', 100 + h * fraction, 11);
}

const CONTROLES = [
  [14, 'L106 · ouvrirFiche : montée de 400 ms, voile de 240 ms, fermeture', async () => {
    let fermetures = 0;
    const f = ouvrirFiche({ libelle: 'Fiche d’essai', surFermeture: () => { fermetures += 1; } });
    const a = f.element.getAnimations().find((x) => x.effect.getKeyframes().some((k) => k.transform));
    const v = document.querySelector('.fiche-voile').getAnimations().find((x) => x.effect.getKeyframes().some((k) => k.opacity !== undefined));
    verifier(a && a.effect.getTiming().duration === 400, 'montée de 400 ms');
    verifier(v && v.effect.getTiming().duration === 240, 'voile de 240 ms');
    f.fermer();
    f.fermer();
    verifier(f.element.isConnected, 'encore là pendant la fermeture');
    await attendre(() => !f.element.isConnected);
    verifier(fermetures === 1 && !document.querySelector('.fiche-voile'), 'retirée, surFermeture une fois');
    verifier(pileDeRetour().nombre() === 0, 'pile vide');
  }],
  [15, 'L106 · glissement : 20 % lentement revient, 40 % ferme', async () => {
    const f = ouvrirFiche({ libelle: 'Fiche d’essai' });
    await pause(450);
    await glisser(f, 0.2);
    await attendre(() => f.element.style.transform === '' && f.element.isConnected, 2500);
    verifier(Math.abs(f.element.getBoundingClientRect().bottom - innerHeight) < 1, 'revenue à sa place');
    await glisser(f, 0.4);
    await attendre(() => !f.element.isConnected);
  }],
  [16, 'L106 · contenu défilé : le geste ne tire pas la fiche', async () => {
    const long = document.createElement('div');
    long.style.height = '3000px';
    const f = ouvrirFiche({ libelle: 'Fiche longue', contenu: long });
    await pause(450);
    f.corps.scrollTop = 200;
    const cible = f.corps;
    doigt(cible, 'touchstart', 100, 0);
    doigt(cible, 'touchmove', 300, 1);
    verifier(f.element.style.transform === '', 'la fiche ne bouge pas');
    doigt(cible, 'touchend', 300, 2);
    f.fermer();
    await attendre(() => !f.element.isConnected);
  }],
  [17, 'L106 · Retour : le dialogue se ferme avant la fiche', async () => {
    const f = ouvrirFiche({ libelle: 'Fiche d’essai' });
    let secondaire = 0;
    const d = essai({ secondaire: { libelle: 'Non', surAppui: () => { secondaire += 1; } } });
    verifier(pileDeRetour().nombre() === 2, 'deux entrées');
    await retourArriere();
    verifier(secondaire === 1, 'secondaire appelé');
    await attendre(() => dialogues().length === 0);
    verifier(f.element.isConnected && !f.element.getAnimations().some((a) => a.playState === 'running' && a.effect.getTiming().fill === 'forwards'), 'la fiche reste');
    await retourArriere();
    await attendre(() => !f.element.isConnected);
    verifier(pileDeRetour().nombre() === 0, 'pile vide à la fin');
    d.fermer();
  }],
  [18, 'L106 · dialogue piste B : scotch tourné et centré, danger sans fond', async () => {
    const d = essai({ irreversible: true });
    const dialogue = d.element.querySelector('.dialogue');
    const titre = dialogue.querySelector('h2.scotch');
    verifier(titre && dialogue.getAttribute('aria-labelledby') === titre.id, 'h2.scotch lié');
    const enveloppe = titre.parentElement;
    const m = new DOMMatrix(getComputedStyle(enveloppe).transform);
    const angle = Math.atan2(m.b, m.a) * 180 / Math.PI;
    verifier(Math.abs(angle + 3) < 0.05, `angle ${angle}`);
    const e = enveloppe.getBoundingClientRect();
    const c = dialogue.getBoundingClientRect();
    verifier(Math.abs((e.left + e.width / 2) - (c.left + c.width / 2)) < 1, 'centré');
    const action = d.element.querySelector('.dialogue-boutons button');
    verifier(action.classList.contains('bouton-danger'), 'bouton-danger');
    verifier(getComputedStyle(action).backgroundColor === 'rgba(0, 0, 0, 0)', 'fond transparent');
    d.element.querySelector('.bouton-secondaire').click();
    await attendre(() => dialogues().length === 0);
  }],
  [19, 'L106 · séquence passable : un toucher saute à la fin', async () => {
    const elements = [0, 1, 2].map(() => el('i', 'carre-essai', undefined, document.body));
    const s = jouerSequence(etapesEssai(elements));
    await pause(300);
    document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await attendre(() => elements.every((x) => x.getAnimations().every((a) => a.playState === 'finished')), 500);
    await s.termine;
    elements.forEach((x) => x.remove());
  }],
  [16, 'dialogue : rôles, libellés et focus', async () => {
    const d = essai();
    const dialogue = d.element.querySelector('.dialogue');
    verifier(dialogue.getAttribute('role') === 'dialog' && dialogue.getAttribute('aria-modal') === 'true', 'role / aria-modal');
    for (const attribut of ['aria-labelledby', 'aria-describedby']) verifier(document.getElementById(dialogue.getAttribute(attribut)), attribut);
    verifier(document.activeElement === dialogue, 'focus dans le dialogue');
    d.fermer();
    await attendre(() => dialogues().length === 0);
  }],
  [17, 'Tab et Maj+Tab restent dans le dialogue', async () => {
    const d = essai();
    const b = [...d.element.querySelectorAll('button')];
    b[b.length - 1].focus();
    touche(document.activeElement, 'Tab');
    verifier(document.activeElement === b[0], 'Tab depuis le dernier');
    touche(document.activeElement, 'Tab', { shiftKey: true });
    verifier(document.activeElement === b[b.length - 1], 'Maj+Tab depuis le premier');
    d.fermer();
    await attendre(() => dialogues().length === 0);
  }],
  [18, 'Échap = secondaire, le focus revient', async () => {
    const ouvreur = bouton('bouton-secondaire', 'ouvreur', document.body);
    ouvreur.focus();
    let appele = 0;
    const d = essai({ secondaire: { libelle: 'Plus tard', surAppui: () => { appele += 1; } } });
    touche(document.activeElement, 'Escape');
    verifier(appele === 1, 'secondaire appelé une fois');
    await attendre(() => dialogues().length === 0);
    verifier(document.activeElement === ouvreur, 'focus rendu');
    ouvreur.remove();
    d.fermer();
  }],
  [19, 'toucher sur le voile', async () => {
    let n = 0;
    const normal = essai({ secondaire: { libelle: 'Non', surAppui: () => { n += 1; } } });
    normal.element.click();
    verifier(n === 1, 'dialogue normal : secondaire appelé');
    await attendre(() => dialogues().length === 0);
    const irreversible = essai({ irreversible: true, secondaire: { libelle: 'Non', surAppui: () => { n += 1; } } });
    irreversible.element.click();
    await new Promise((r) => setTimeout(r, 400));
    verifier(n === 1 && dialogues().length === 1, 'irréversible : rien');
    touche(document.activeElement, 'Escape');
    verifier(n === 2, 'Échap ferme quand même');
    await attendre(() => dialogues().length === 0);
  }],
  [20, 'deux dialogues : un seul à la fois', async () => {
    const a = essai({ titre: 'Premier' });
    const b = essai({ titre: 'Second' });
    verifier(dialogues().length === 1 && document.querySelector('.dialogue-titre').textContent === 'Premier', 'premier seul');
    a.fermer();
    await attendre(() => dialogues().length === 1 && document.querySelector('.dialogue-titre').textContent === 'Second');
    b.fermer();
    await attendre(() => dialogues().length === 0);
  }],
  [21, 'fiche', async () => {
    let fermetures = 0;
    const f = ouvrirFiche({ libelle: 'Fiche d’essai', surFermeture: () => { fermetures += 1; } });
    verifier(f.element.getAttribute('role') === 'dialog' && f.element.getAttribute('aria-label') === 'Fiche d’essai', 'role / aria-label');
    touche(document, 'Escape');
    await attendre(() => !f.element.isConnected);
    verifier(fermetures === 1, 'Échap ferme');
    const g = ouvrirFiche({ libelle: 'Autre', surFermeture: () => { fermetures += 1; } });
    document.querySelector('.fiche-voile').click();
    await attendre(() => !g.element.isConnected);
    verifier(fermetures === 2, 'voile ferme');
    let premiere = 0;
    const h = ouvrirFiche({ libelle: 'Première', surFermeture: () => { premiere += 1; } });
    const i = ouvrirFiche({ libelle: 'Seconde' });
    verifier(premiere === 1 && !h.element.isConnected && document.querySelectorAll('.fiche').length === 1, 'une seule fiche');
    const d = essai();
    touche(document.activeElement, 'Escape');
    await attendre(() => dialogues().length === 0);
    verifier(i.element.isConnected, 'Échap ferme le dialogue seul');
    i.fermer();
    d.fermer();
  }],
  [22, 'installerMatieres deux fois : un seul svg', async () => {
    installerMatieres();
    installerMatieres();
    verifier(document.querySelectorAll('svg.filtres-matieres').length === 1, 'un seul svg');
  }],
];

// ?seulement=L106-19 (lot 212) : ce contrôle seul (« L106-N » pour ceux du lot 106, « N » pour les autres), lancé à l'ouverture.
const seulement = new URLSearchParams(location.search).get('seulement');
const nomDuControle = (numero, titre) => (titre.startsWith('L106') ? `L106-${numero}` : String(numero));
async function lancerLesControles() {
  resultats.replaceChildren();
  let reussis = 0;
  const choisis = CONTROLES.filter(([numero, titre]) => !seulement || nomDuControle(numero, titre) === seulement);
  for (const [numero, titre, executer] of choisis) {
    const li = el('li', '', '', resultats);
    try {
      await executer();
      li.className = 'ok';
      li.textContent = `${numero}. ${titre} : réussi`;
      reussis += 1;
    } catch (erreur) {
      li.className = 'ko';
      li.textContent = `${numero}. ${titre} : échoué (${erreur.message})`;
    }
    await fermerTout();
  }
  resume.textContent = `${reussis} contrôles réussis sur ${choisis.length}`;
  document.title = `${reussis}/${choisis.length}`;
}
lancer.addEventListener('click', lancerLesControles);
if (seulement) lancerLesControles();
