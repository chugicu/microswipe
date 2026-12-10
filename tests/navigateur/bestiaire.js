// Page de vérification du lot 210 (contrôles B1 à B10) : l'écran Collection, les fiches d'espèce et le lien de la fiche d'un niveau, sur le paquet « internes » fictif, avec un bestiaire en mémoire préparé.
// ?cadre=1&etat=vide|partiel|plein[&longs=1] (pour regarder) ; ?seulement=B3&taille=390x844 ; ?fioles=4 à 10 ; &titre=1 ; &reduit=1 ; ?sansconfig=1 ; ?auto=1. Aucun contenu médical.
import { gelerEnProfondeur } from '../../client/contenu/regles.js';
import { paquetInternesFictif } from '../../client/donnees-fictives/paquets-fictifs.js';
import { installerMatieres } from '../../client/design/matieres.js';
import { pileDeRetour } from '../../client/design/retour.js';
import { afficherLaNavigation } from '../../client/navigation/demarrage.js';
import { definirEcran, ouvrirOnglet, rafraichirEcran } from '../../client/navigation/routeur.js';
import { demarrerOrientation } from '../../client/coquille/orientation.js';
import { definirSourceDeLaCarte } from '../../client/carte/source.js';
import { definirLienFichesEspeces, demarrerFiche, fermerLaFiche, ouvrirFicheDuPoint } from '../../client/fiche/fiche-du-niveau.js';
import { demarrerJeu } from '../../client/jeu/ecran/lancement.js';
import { emetteurDuJeu } from '../../client/jeu/moteur/evenements.js';
import { indexerPaquet } from '../../client/jeu/moteur/lecture.js';
import { creerPartie, optionsDuNiveau } from '../../client/jeu/moteur/partie.js';
import { registreDesMecaniques } from '../../client/jeu/ecran/mecaniques.js';
import { preparerNiveauPourLeJeu } from '../../client/jeu/ecran/regles-ecran.js';
import { creerEcranCollection, lireFiolesParRangee } from '../../client/bestiaire/ecran-collection.js';
import { creerFichesDuBestiaire } from '../../client/bestiaire/fiche-espece.js';
import { installerFioles } from '../../client/bestiaire/fioles.js';
import { dessinerChamp } from '../../client/bestiaire/microscope.js';
import { CODES_DE_DESSIN, especesAffichablesDuNiveau, lireConfigurationDuBestiaire } from '../../client/bestiaire/regles.js';
import { creerBestiaire } from '../../client/bestiaire/suivi.js';
import { ETATS_DE_FICHE } from './fiche-etats.js';
import '../../client/jeu/swipe/swipe.js';
import '../../client/jeu/qcu/qcu.js';
import '../../client/jeu/qcm/qcm.js';
import '../../client/jeu/tri/tri.js';

const params = new URLSearchParams(location.search);
const TAILLES = ['320x640', '390x844', '600x960', '768x1024', '1180x820'];
const attendre = (ms = 40) => new Promise((r) => setTimeout(r, ms));
const attend = (cond, message) => { if (!cond) throw new Error(message); };
const jusque = async (cond, message, delai = 8000) => { for (let t = 0; t < delai && !cond(); t += 40) await attendre(40); attend(cond(), message); };
const $ = (s) => document.querySelector(s);
const $$ = (s, racine = document) => [...racine.querySelectorAll(s)];

let reduit = params.get('reduit') === '1';
const natif = window.matchMedia.bind(window);
window.matchMedia = (q) => (q.includes('prefers-reduced-motion') && reduit ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : natif(q));
// La requête CSS du mouvement réduit ne s'émule pas : avec &reduit=1, la page pose elle-même l'effet de la règle « reduce » de bestiaire.css.
if (reduit) document.head.insertAdjacentHTML('beforeend', '<style>.fiole-bouton .fiole { transition: none; } .fiole-bouton:active .fiole { transform: none; }</style>');
if (params.has('fioles')) {
  const n = Math.max(4, Math.min(10, Number(params.get('fioles')) || 6));
  document.documentElement.style.setProperty('--fioles-par-rangee', String(n));
  document.documentElement.style.setProperty('--fioles-par-rangee-large', String(n));
}
installerMatieres();
installerFioles(document);
demarrerOrientation({ lireMesures: () => ({ largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'portrait-primary', largeurFenetre: innerWidth, hauteurFenetre: innerHeight }), ecouter: () => {} });
afficherLaNavigation($('#appli'), { etatDeLInstallation: () => ({ installee: false, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });
demarrerJeu();
demarrerFiche();
const erreurs = [];
window.addEventListener('error', (e) => erreurs.push(String(e.message)));

// --- Index et états préparés ---
const NOM_LONG = (n) => `Bactérie fictive au nom vraiment très long, numéro ${n}, pour voir`.padEnd(64, '.');
function fabriquerIndex({ titre = false, sansConfig = false, nomsLongs = false } = {}) {
  const paquet = paquetInternesFictif();
  if (titre) paquet.niveaux.find((n) => n.ID === 'NIV-0001').Titre = 'Niveau fictif de la Famille fictive 2';
  if (sansConfig) for (const cle of Object.keys(paquet.reglages)) if (cle.startsWith('bestiaire.')) delete paquet.reglages[cle];
  if (nomsLongs) paquet.especes.forEach((l, i) => { l.Nom = NOM_LONG(i + 1); });
  return indexerPaquet(gelerEnProfondeur(paquet));
}
const r = (question, niveau, rang = 0) => ({ question, niveau, rang });
const ligne = (espece, ...rencontres) => ({ compte: 'local', espece, rencontreeLe: '2026-12-10T12:00:00.000Z', rencontres });
const ETATS = {
  vide: { lignes: [], niveaux: [] },
  partiel: {
    lignes: [
      ligne('EF-01', r('Q-000001', 'NIV-0001'), r('Q-000020', 'NIV-0003'), r('Q-000021', 'NIV-0003'), r('Q-000022', 'NIV-0003')),
      ligne('EF-02', r('Q-000002', 'NIV-0001')),
    ],
    niveaux: ['NIV-0001', 'NIV-0003'],
  },
  une: {
    lignes: [ligne('EF-01', r('Q-000020', 'NIV-0003'))],
    niveaux: ['NIV-0003'],
  },
  plein: {
    lignes: [
      ligne('EF-01', r('Q-000001', 'NIV-0001'), r('Q-000020', 'NIV-0003'), r('Q-000021', 'NIV-0003'), r('Q-000022', 'NIV-0003'), r('Q-000011', 'NIV-0005', 0)),
      ligne('EF-02', r('Q-000002', 'NIV-0001'), r('Q-000011', 'NIV-0005', 1)),
      ligne('EF-03', r('Q-000003', 'NIV-0001'), r('Q-000011', 'NIV-0005', 2)),
      ligne('EF-04'),
      ligne('EF-05'),
    ],
    niveaux: ['NIV-0001', 'NIV-0003', 'NIV-0005'],
  },
};
function depotEnMemoire(etat) {
  const magasin = new Map(etat.lignes.map((l) => [l.espece, structuredClone(l)]));
  let niveaux = { compte: 'local', niveaux: [...etat.niveaux] };
  return {
    magasin,
    niveaux: () => niveaux,
    lireDuCompte: async () => [...magasin.values()].map((l) => structuredClone(l)),
    lireNiveaux: async () => structuredClone(niveaux),
    ecrire: async (l) => { magasin.set(l.espece, structuredClone(l)); },
    ecrireNiveaux: async (l) => { niveaux = structuredClone(l); },
  };
}

// Monte un bestiaire neuf sur l'état demandé, l'écran Collection et le lien de la fiche d'un niveau, comme demarrerBestiaire.
let monte = null;
async function monter({ etat = 'partiel', ...options } = {}) {
  if (monte) monte.bestiaire.arreter();
  const index = fabriquerIndex({ titre: params.get('titre') === '1', sansConfig: params.get('sansconfig') === '1', ...options });
  const depot = depotEnMemoire(ETATS[etat]);
  const lireIndex = () => index;
  const bestiaire = creerBestiaire({ depot, emetteur: emetteurDuJeu, lireIndex, compteCourant: () => 'local' });
  await bestiaire.pret;
  const fiches = creerFichesDuBestiaire({ bestiaire, lireIndex, lireFiolesParRangee });
  definirEcran('collection', creerEcranCollection({ bestiaire, lireIndex, evenementsDeLIndex: new EventTarget(), ouvrirFicheDEspece: fiches.ouvrirFicheDEspece }));
  const especesDe = (niveau) => {
    const config = lireConfigurationDuBestiaire(index.reglages);
    return config ? especesAffichablesDuNiveau({ idNiveau: niveau, index, config, debloquees: bestiaire.debloquees() }) : [];
  };
  definirLienFichesEspeces({
    disponible: (niveau) => especesDe(niveau).length > 0,
    ouvrir: (niveau) => fermerLaFiche(() => {
      const especes = especesDe(niveau);
      if (especes.length === 1) fiches.ouvrirFicheDEspece(especes[0]);
      else if (especes.length > 1) fiches.ouvrirPetiteEtagere(niveau);
    }),
  });
  const carte = ETATS_DE_FICHE['tout-ouvert'].creer();
  definirSourceDeLaCarte({ lire: () => ({ ...carte, index }), ecouter: () => () => {} });
  ouvrirOnglet('collection');
  rafraichirEcran('collection');
  await attendre(80);
  monte = { index, depot, bestiaire, fiches };
  return monte;
}

// --- Aides de lecture ---
const etageres = () => $$('.ecran-onglet:not([hidden]) .etagere, .collection .etagere').filter((e, i, t) => t.indexOf(e) === i && !e.closest('.fiche'));
const titreDe = (etagere) => etagere.querySelector('h2')?.textContent.trim() ?? null;
const cases = (racine) => $$('.fiole-case:not(.fiole-complement)', racine);
const boutonsDe = (racine) => $$('.fiole-bouton', racine);
const ficheOuverte = () => $$('.fiche').at(-1) ?? null;
const dansLaBoite = (e) => {
  const a = e.getBoundingClientRect();
  const b = $('#boite').getBoundingClientRect();
  return a.left >= b.left - 1 && a.right <= b.right + 1;
};
const chevauche = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
async function fermerToutesLesFiches() {
  for (let i = 0; i < 4 && $('.fiche'); i += 1) {
    fermerLaFiche(null, { immediat: true });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await attendre(500);
  }
}
const boutonDuTexte = (texte) => $$('button').find((b) => b.textContent.trim() === texte);
async function quitterSiOuvert() {
  for (let essai = 0; essai < 6 && $('.ecran-jeu'); essai += 1) {
    const suite = boutonDuTexte('Continuer') ?? $$('.ecran-jeu *').find((e) => e.textContent.trim() === 'Touche pour continuer');
    if (suite) { suite.click(); await attendre(700); continue; }
    const dialogue = $$('button').find((b) => b.textContent === 'Quitter' && !b.classList.contains('barre-de-partie-quitter'));
    if (dialogue) { dialogue.click(); await attendre(700); continue; }
    $('.barre-de-partie-quitter')?.click();
    await attendre(700);
  }
  attend(!$('.ecran-jeu'), 'écran de jeu encore ouvert');
}

// Joue NIV-0003 en entier, réponses justes, dans le vrai écran de jeu.
async function jouerLeNiveau3({ modeTest = false } = {}) {
  const { index } = monte;
  const prep = preparerNiveauPourLeJeu(index, 'NIV-0003', registreDesMecaniques());
  const etat = creerPartie(prep.niveauPrepare, { ...optionsDuNiveau(index, modeTest ? 'pessaitest' : 'pessaivrai'), modeTest });
  const attendus = new Map(etat.questions.map((q) => [index.questionsParId.get(q.id)['Énoncé'], q.attendu[0]]));
  demarrerJeu().ouvrirLaPartie({ etat, index, contexte: { niveau: 'NIV-0003', monde: 'MON-01', type: 'normal', titre: 'Niveau fictif 3' }, sansEntree: true });
  const n = etat.questions.length;
  for (let i = 1; i <= n; i += 1) {
    await jusque(() => $('.compteur-partie')?.textContent.trim() === `${i} / ${n}` && $('.vue-de-jeu[data-place="active"] .choix-qcu:not([disabled])'), `question ${i} non jouable`);
    await attendre(150);
    const vue = $('.vue-de-jeu[data-place="active"]');
    const enonce = vue.querySelector('.qcu-enonce-texte').textContent.trim();
    const juste = $$('.choix-qcu', vue).find((b) => b.querySelector('.choix-qcu-texte').textContent === attendus.get(enonce));
    attend(juste, `réponse introuvable pour ${enonce}`);
    juste.click();
    await attendre(1200);
  }
  await attendre(800);
  await quitterSiOuvert();
}

// --- Contrôles ---
const CONTROLES = {
  B1: ['Étagères, état partiel', async () => {
    await monter({ etat: 'partiel' });
    const e = etageres();
    attend(e.length === 3, `${e.length} étagères`);
    attend(titreDe(e[0]) === 'Famille fictive 1' && titreDe(e[1]) === 'Famille 2' && titreDe(e[2]) === 'Famille 3', `titres : ${e.map(titreDe).join(' | ')}`);
    attend(boutonsDe(e[0]).length === 2 && boutonsDe(e[0]).every((b) => b.querySelector('.fiole-etiquette')?.textContent.trim()), 'deux fioles pleines étiquetées');
    attend(boutonsDe(e[1]).length === 0 && boutonsDe(e[2]).length === 0, 'fioles pleines hors de la famille 1');
    attend(cases(e[1]).length === 2 && cases(e[2]).length === 1, 'fioles vides des familles 2 et 3');
    attend(e.reduce((s, x) => s + cases(x).length, 0) === 5, 'EF-06 a une fiole');
    const colonne = $('.collection');
    attend(colonne.scrollWidth <= colonne.clientWidth + 1, 'débordement horizontal');
    for (const x of e) {
      const c = cases(x);
      for (const un of c) attend(dansLaBoite(un), 'fiole hors du cadre');
      for (let i = 0; i < c.length; i += 1) for (let j = i + 1; j < c.length; j += 1) attend(!chevauche(c[i].getBoundingClientRect(), c[j].getBoundingClientRect()), 'fioles qui se chevauchent');
    }
    const etiquettes = $$('.fiole-etiquette');
    for (let i = 0; i < etiquettes.length; i += 1) for (let j = i + 1; j < etiquettes.length; j += 1) attend(!chevauche(etiquettes[i].getBoundingClientRect(), etiquettes[j].getBoundingClientRect()), 'étiquettes qui se chevauchent');
  }],
  B2: ['Noms longs, état plein : étiquettes', async () => {
    await monter({ etat: 'plein', nomsLongs: true });
    const etiquettes = $$('.collection .fiole-etiquette');
    attend(etiquettes.length === 5, `${etiquettes.length} étiquettes`);
    const colonne = $('.collection').getBoundingClientRect();
    for (const t of etiquettes) {
      const s = getComputedStyle(t);
      attend(/caveat/i.test(s.fontFamily), `police ${s.fontFamily}`);
      attend(s.webkitLineClamp === '2' || s.getPropertyValue('-webkit-line-clamp') === '2', 'deux lignes au plus');
      attend(t.scrollHeight > t.clientHeight + 1, 'nom long non coupé (« … » attendu)');
      const h = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.2;
      const contenu = t.getBoundingClientRect().height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
      attend(contenu <= h * 2 + 2, `hauteur ${Math.round(contenu)} pour ${Math.round(h)} par ligne`);
      const a = t.getBoundingClientRect();
      attend(a.left >= colonne.left - 1 && a.right <= colonne.right + 1, 'étiquette hors de la colonne');
    }
    const basses = $$('.collection .fiole-bouton.etiquette-basse');
    attend(basses.length >= 1, 'aucune étiquette décalée');
    // Haute et basse alternent dans chaque rangée.
    for (const x of etageres()) {
      for (const rangee of x.querySelectorAll('.etagere-rangee')) {
        boutonsDe(rangee).forEach((un, i) => attend(un.classList.contains('etiquette-basse') === (i % 2 === 1), 'alternance haute / basse'));
      }
    }
  }],
  B3: ['Fiole pleine : fiche, puis Retour', async () => {
    await monter({ etat: 'partiel' });
    const bouton = boutonsDe(etageres()[0]).find((b) => b.dataset.espece === 'EF-01');
    attend(bouton.getAttribute('aria-label') === 'Bactérie A, voir la fiche', `libellé ${bouton.getAttribute('aria-label')}`);
    bouton.click();
    await jusque(() => ficheOuverte()?.querySelector('.fiche-espece'), 'fiche non ouverte');
    await attendre(600);
    const f = ficheOuverte();
    attend(f.querySelector('.fiche-espece-fiole svg use'), 'fiole détaillée');
    attend(f.querySelector('.fiche-espece-fiole svg').style.getPropertyValue('--detail').trim() === '1', 'détails affichés');
    attend(f.querySelector('.fiche-espece-famille').textContent.includes('Famille fictive 1'), 'titre de l’étagère');
    attend(f.querySelector('.fiche-espece-nom').textContent === 'Bactérie A', 'nom');
    attend(f.querySelector('.fiche-espece-champ svg'), 'dessin');
    attend($$('.fiche-espece-notions li', f).length === 4, `${$$('.fiche-espece-notions li', f).length} notions`);
    history.back();
    await jusque(() => !$('.fiche'), 'Retour ne ferme pas la fiche');
  }],
  B4: ['Fiole vide : pas un bouton, hors du Tab', async () => {
    await monter({ etat: 'partiel' });
    const vides = $$('.collection .fiole-case[role="img"]');
    attend(vides.length === 3, `${vides.length} fioles vides`);
    for (const v of vides) {
      attend(v.tagName !== 'BUTTON' && !v.querySelector('button, a, [tabindex]'), 'fiole vide activable');
      attend(v.getAttribute('aria-label') === 'Espèce pas encore rencontrée', `libellé ${v.getAttribute('aria-label')}`);
      attend(v.tabIndex < 0, 'fiole vide dans l’ordre du Tab');
    }
    const focusables = $$('.collection button, .collection [tabindex]:not([tabindex="-1"])');
    attend(focusables.length === 2 && focusables.every((b) => b.classList.contains('fiole-bouton')), 'seules les fioles pleines prennent le focus');
  }],
  B5: ['Partie réelle sur NIV-0003 : la Collection se met à jour', async () => {
    await monter({ etat: 'vide' });
    attend(etageres().length === 3 && boutonsDe($('.collection')).length === 0, 'état vide');
    await jouerLeNiveau3();
    ouvrirOnglet('collection');
    await jusque(() => boutonsDe(etageres()[0] ?? document.body).some((b) => b.dataset.espece === 'EF-01'), 'fiole de EF-01 non remplie');
    attend(titreDe(etageres()[0]) === 'Famille fictive 1', `titre : ${titreDe(etageres()[0])}`);
    boutonsDe(etageres()[0]).find((b) => b.dataset.espece === 'EF-01').click();
    await jusque(() => ficheOuverte()?.querySelector('.fiche-espece-champ'), 'fiche non ouverte');
    const champ = ficheOuverte().querySelector('.fiche-espece-champ');
    attend(champ.dataset.dessin === 'bacille', `dessin ${champ.dataset.dessin}`);
    const rect = champ.querySelector('rect.bacterie');
    attend(rect, 'aucun bâtonnet');
    const violet = getComputedStyle(document.documentElement).getPropertyValue('--gram-positif').trim();
    const fond = getComputedStyle(rect).fill;
    const sonde = document.createElement('div');
    sonde.style.color = violet;
    document.body.append(sonde);
    const attendu = getComputedStyle(sonde).color;
    sonde.remove();
    attend(fond === attendu, `couleur ${fond}, attendue ${attendu}`);
    await fermerToutesLesFiches();
  }],
  B6: ['La même partie en mode test : rien ne change', async () => {
    const m = await monter({ etat: 'vide' });
    const avant = JSON.stringify([[...m.depot.magasin], m.depot.niveaux(), [...m.bestiaire.debloquees()], m.bestiaire.niveauxJoues()]);
    const dessin = $('.collection').innerHTML;
    await jouerLeNiveau3({ modeTest: true });
    ouvrirOnglet('collection');
    await attendre(300);
    attend(JSON.stringify([[...m.depot.magasin], m.depot.niveaux(), [...m.bestiaire.debloquees()], m.bestiaire.niveauxJoues()]) === avant, 'le bestiaire a changé');
    attend($('.collection').innerHTML === dessin, 'la Collection a changé');
  }],
  B7: ['Fiche d’un niveau : lien, petite étagère, fiche directe', async () => {
    const lien = () => $$('.fiche button').find((b) => b.textContent.trim() === 'Revoir les fiches espèces');
    await monter({ etat: 'vide' });
    ouvrirFicheDuPoint({ niveau: 'NIV-0001', monde: 'MON-01', type: 'normal', element: null });
    await jusque(() => $('.fiche'), 'fiche du niveau non ouverte');
    await attendre(400);
    attend(!lien(), 'lien visible sans espèce débloquée');
    await fermerToutesLesFiches();
    await monter({ etat: 'partiel' });
    ouvrirFicheDuPoint({ niveau: 'NIV-0001', monde: 'MON-01', type: 'normal', element: null });
    await jusque(() => lien(), 'lien absent avec deux espèces débloquées');
    await attendre(400);
    attend(dansLaBoite(lien()), 'lien hors du cadre');
    lien().click();
    await jusque(() => $('.petite-etagere'), 'petite étagère absente');
    await attendre(600);
    const petite = $('.petite-etagere');
    attend(petite.querySelector('.petite-etagere-titre').textContent === 'Les espèces de ce niveau', 'titre de la petite étagère');
    attend(boutonsDe(petite).map((b) => b.dataset.espece).join() === 'EF-01,EF-02', `fioles : ${boutonsDe(petite).map((b) => b.dataset.espece).join()}`);
    for (const c of cases(petite)) attend(dansLaBoite(c), 'fiole hors du cadre');
    boutonsDe(petite)[1].click();
    await jusque(() => ficheOuverte()?.querySelector('.fiche-espece-nom')?.textContent === 'Bactérie B' && !$('.petite-etagere'), 'fiche de EF-02 après la petite étagère');
    await fermerToutesLesFiches();
    // Une seule espèce : NIV-0003 ne cite qu'EF-01 et EF-02 ; avec la seule EF-01 débloquée, sa fiche s'ouvre directement.
    await monter({ etat: 'une' });
    ouvrirFicheDuPoint({ niveau: 'NIV-0003', monde: 'MON-01', type: 'normal', element: null });
    await jusque(() => lien(), 'lien absent avec une espèce');
    lien().click();
    await jusque(() => ficheOuverte()?.querySelector('.fiche-espece-nom')?.textContent === 'Bactérie A', 'fiche directe de EF-01');
    attend(!$('.petite-etagere'), 'petite étagère ouverte pour une seule espèce');
    await fermerToutesLesFiches();
  }],
  B8: ['Fiche d’une espèce, planche des dessins, mouvement réduit', async () => {
    await monter({ etat: 'partiel' });
    for (const [espece, type] of [['EF-02', 'generique'], ['EF-01', 'bacille']]) {
      monte.fiches.ouvrirFicheDEspece(espece);
      await jusque(() => ficheOuverte()?.querySelector('.fiche-espece-champ'), `fiche de ${espece}`);
      await attendre(600);
      const f = ficheOuverte();
      const champ = f.querySelector('.fiche-espece-champ');
      attend(champ.dataset.dessin === type, `${espece} : ${champ.dataset.dessin}`);
      attend(f.querySelector('.fiche-espece-legende').textContent === (type === 'generique' ? 'Dessin provisoire : il se précisera au fil du jeu.' : 'Vue au microscope.'), 'légende');
      for (const e of $$('.fiche-espece-fiole, .fiche-espece-champ, .fiche-espece-nom, .fiche-espece-notions, .fiche-espece-sans-notion', f)) attend(dansLaBoite(e), `${e.className} hors du cadre`);
      const corps = f.querySelector('.fiche-corps') ?? f;
      attend(corps.scrollWidth <= corps.clientWidth + 1, 'débordement horizontal');
      const r1 = f.querySelector('.fiche-espece-champ').getBoundingClientRect();
      const r2 = f.querySelector('.fiche-espece-fiole').getBoundingClientRect();
      attend(!chevauche(r1, r2), 'fiole et dessin se chevauchent');
      await fermerToutesLesFiches();
    }
    // Planche de contrôle : les sept codes en positif et en négatif (à regarder).
    const planche = document.createElement('div');
    planche.id = 'planche';
    planche.style.cssText = 'display:grid;grid-template-columns:repeat(7,1fr);gap:4px;width:100%;position:absolute;inset:0;background:var(--papier, white);z-index:50;overflow:auto';
    for (const gram of ['positif', 'negatif']) for (const type of CODES_DE_DESSIN) planche.insertAdjacentHTML('beforeend', `<div title="${type} ${gram}">${dessinerChamp({ dessin: { type, gram }, couleur: 1, graine: 12345 })}</div>`);
    $('#boite').append(planche);
    attend($$('#planche svg').length === 14, 'planche incomplète');
    if (!params.has('seulement')) planche.remove();
    // Mouvement réduit : pas de compression à l'appui. La requête CSS ne s'émule pas ici : on lit la règle appliquée sous « reduce ».
    const feuille = [...document.styleSheets].find((f) => f.href && f.href.endsWith('bestiaire/bestiaire.css'));
    const regles = [...feuille.cssRules].filter((x) => x instanceof CSSMediaRule && /prefers-reduced-motion:\s*reduce/.test(x.conditionText)).flatMap((x) => [...x.cssRules]);
    const appui = regles.find((x) => x.selectorText === '.fiole-bouton:active .fiole');
    attend(appui && appui.style.transform === 'none', 'compression non annulée en mouvement réduit');
    attend(regles.some((x) => x.selectorText === '.fiole-bouton .fiole' && x.style.transition.startsWith('none')), 'transition non retirée en mouvement réduit');
  }],
  B9: ['Configuration retirée : écran vide', async () => {
    await monter({ etat: 'partiel', sansConfig: true });
    attend(!$('.collection .etagere'), 'étagères sans configuration');
    attend($$('.ecran-vide, [class*="ecran-vide"]').some((e) => e.textContent.includes('Ta collection se remplira au fil des niveaux.')), 'écran vide de la Collection absent');
  }],
  B10: ['Nom de famille connu par un titre', async () => {
    await monter({ etat: 'partiel', titre: true });
    attend(titreDe(etageres()[1]) === 'Famille fictive 2', `avec titre : ${titreDe(etageres()[1])}`);
    await monter({ etat: 'partiel', titre: false });
    attend(titreDe(etageres()[1]) === 'Famille 2', `sans titre : ${titreDe(etageres()[1])}`);
  }],
};

// Chaque contrôle tourne dans une iframe à la taille du cadre (les feuilles se posent sur la page entière) ; ?cadre=1 est la page dans l'iframe.
const resultats = $('#resultats');
const DANS_UN_CADRE = params.get('cadre') === '1';
if (DANS_UN_CADRE) document.body.classList.add('cadre');
const PASSES = ['fioles', 'titre', 'reduit', 'sansconfig'].filter((p) => params.has(p)).map((p) => `&${p}=${encodeURIComponent(params.get(p))}`).join('');

async function jouerDansLeCadre(cle) {
  erreurs.length = 0;
  try {
    await CONTROLES[cle][1]();
    attend(erreurs.length === 0, `erreurs : ${erreurs.join(' ; ')}`);
    return { ok: true };
  } catch (erreur) {
    return { ok: false, message: erreur.message };
  }
}

async function lancerUn(cle, taille, garder) {
  const [l, h] = taille.split('x').map(Number);
  const li = document.createElement('li');
  li.textContent = `${cle} — ${CONTROLES[cle][0]} (${taille})`;
  resultats.append(li);
  const cadre = document.createElement('iframe');
  cadre.style.cssText = `width:${l}px;height:${h}px;border:0;background:#fff`;
  $('#boite').replaceChildren(cadre);
  $('#boite').style.width = `${l}px`;
  $('#boite').style.height = `${h}px`;
  await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.src = `bestiaire.html?cadre=1&seulement=${cle}&taille=${taille}${PASSES}`; });
  for (let t = 0; t < 60000 && !cadre.contentWindow.resultatDuControle; t += 100) await attendre(100);
  const resultat = cadre.contentWindow.resultatDuControle ?? { ok: false, message: 'délai dépassé' };
  li.className = resultat.ok ? 'ok' : 'ko';
  if (!resultat.ok) li.textContent += ` : ${resultat.message}`;
  if (!garder) cadre.remove();
}
const LOGIQUE = new Set(['B3', 'B4', 'B5', 'B6', 'B9', 'B10']);
async function lancerTout(seulement = null, tailleDonnee = null) {
  resultats.replaceChildren();
  const liste = [];
  for (const cle of Object.keys(CONTROLES)) {
    if (seulement && cle !== seulement) continue;
    for (const t of tailleDonnee ? [tailleDonnee] : LOGIQUE.has(cle) ? ['390x844'] : TAILLES) liste.push([cle, t]);
  }
  for (const [i, [cle, t]] of liste.entries()) await lancerUn(cle, t, i === liste.length - 1);
  const ko = resultats.querySelectorAll('li.ko').length;
  $('#resume').textContent = `${resultats.querySelectorAll('li.ok').length} réussis, ${ko} échec(s)`;
  document.title = ko === 0 ? 'OK bestiaire' : 'KO bestiaire';
}
window.controles = { monter, CONTROLES, pileDeRetour };
if (DANS_UN_CADRE && !params.has('seulement')) {
  // ?cadre=1&etat=… : l'écran seul, à regarder.
  monter({ etat: ETATS[params.get('etat')] ? params.get('etat') : 'partiel', nomsLongs: params.get('longs') === '1' });
} else if (DANS_UN_CADRE) {
  jouerDansLeCadre(params.get('seulement')).then((r) => { window.resultatDuControle = r; document.title = r.ok ? 'OK' : `KO ${r.message}`; });
} else {
  for (const c of Object.keys(CONTROLES)) $('#choix').append(new Option(c, c));
  for (const t of TAILLES) $('#taille').append(new Option(t, t, false, t === '390x844'));
  $('#lancer').addEventListener('click', () => lancerTout($('#choix').value, $('#taille').value));
  $('#tout').addEventListener('click', () => lancerTout());
  if (params.has('seulement') || params.get('auto') === '1') lancerTout(params.get('seulement'), params.get('taille'));
  else monter({ etat: ETATS[params.get('etat')] ? params.get('etat') : 'partiel' });
}
