// Page de vérification du lot 209 (contrôles R1 à R4) : le vrai écran de jeu rouvert par ouvrirLaPartie sur le paquet « internes » fictif, avec un suivi sur dépôt en mémoire. ?seulement=R3&taille=390x844 pour un seul contrôle dans un seul cadre ; &reduit=1 ; &apparence=sombre.
import { gelerEnProfondeur } from '../../client/contenu/regles.js';
import { paquetInternesFictif } from '../../client/donnees-fictives/paquets-fictifs.js';
import { installerMatieres } from '../../client/design/matieres.js';
import { afficherLaNavigation } from '../../client/navigation/demarrage.js';
import { demarrerOrientation } from '../../client/coquille/orientation.js';
import { definirApparenceDuJeu } from '../../client/jeu/ecran/ecran-de-jeu.js';
import { demarrerJeu } from '../../client/jeu/ecran/lancement.js';
import { emetteurDuJeu } from '../../client/jeu/moteur/evenements.js';
import { indexerPaquet } from '../../client/jeu/moteur/lecture.js';
import { creerPartie, optionsDuNiveau } from '../../client/jeu/moteur/partie.js';
import { registreDesMecaniques } from '../../client/jeu/ecran/mecaniques.js';
import { preparerNiveauPourLeJeu } from '../../client/jeu/ecran/regles-ecran.js';
import { creerDepotDeReprise } from '../../client/reprise/depot-indexeddb.js';
import { creerEnregistrement, decisionALOuverture } from '../../client/reprise/regles.js';
import { creerReprise } from '../../client/reprise/suivi.js';
import { ouvrirBase } from '../../client/stockage/base-locale.js';
import { MIGRATIONS } from '../../client/stockage/migrations.js';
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

if (params.get('reduit') === '1') {
  const natif = window.matchMedia.bind(window);
  window.matchMedia = (q) => (q.includes('prefers-reduced-motion') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : natif(q));
}
installerMatieres();
demarrerOrientation({ lireMesures: () => ({ largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'portrait-primary', largeurFenetre: innerWidth, hauteurFenetre: innerHeight }), ecouter: () => {} });
afficherLaNavigation($('#appli'), { etatDeLInstallation: () => ({ installee: false, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });
demarrerJeu();
if (params.has('apparence')) definirApparenceDuJeu(params.get('apparence'));

const index = indexerPaquet(gelerEnProfondeur(paquetInternesFictif()));
const fins = [];
emetteurDuJeu.abonnerAuxFinsDePartie((f) => fins.push(f));

function etatApresDeux() {
  const prep = preparerNiveauPourLeJeu(index, 'NIV-0001', registreDesMecaniques());
  const etat = creerPartie(prep.niveauPrepare, optionsDuNiveau(index, 'prepriseab'));
  const reponses = etat.questions.slice(0, 2).map(() => ({ resultat: 1, reponseDonnee: 'x', temps: 1000 }));
  return { ...etat, reponses };
}

// Ouvre la partie comme le démarrage de la reprise : suivi sur dépôt en mémoire, décision, ouvrirLaPartie avec l'intercalaire.
async function rouvrir() {
  const magasin = new Map();
  const depot = { lire: async (c) => magasin.get(c) ?? null, ecrire: async (e) => { magasin.set(e.compte, structuredClone(e)); }, effacer: async (c) => { magasin.delete(c); } };
  const etat = etatApresDeux();
  magasin.set('local', creerEnregistrement({ compte: 'local', etat, versionContenu: index.versionContenu, enregistreLe: '2026-12-09T12:00:00.000Z' }));
  const reprise = creerReprise({ depot, compteCourant: () => 'local', lireIndex: () => index });
  await reprise.pret;
  const d = decisionALOuverture({ enregistrement: reprise.enAttente(), compte: 'local', index, registre: registreDesMecaniques() });
  attend(d.action === 'reprendre', `décision : ${d.action}`);
  demarrerJeu().ouvrirLaPartie({ etat: d.etat, index, contexte: d.contexte, sansEntree: true, intercalaire: d.intercalaire });
  await jusque(() => $('.intercalaire'), 'intercalaire absent');
  return { reprise, magasin, d };
}
const boutonQuitterDuDialogue = () => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Quitter' && !b.classList.contains('barre-de-partie-quitter'));
// Entre deux contrôles : ferme l'écran de jeu pour de bon (dialogue confirmé s'il s'ouvre), puis attend qu'il ait disparu.
async function quitterSiOuvert() {
  for (let essai = 0; essai < 3 && $('.ecran-jeu'); essai += 1) {
    if (!boutonQuitterDuDialogue()) $('.barre-de-partie-quitter')?.click();
    for (let t = 0; t < 6000 && !boutonQuitterDuDialogue() && $('.ecran-jeu'); t += 40) await attendre(40);
    boutonQuitterDuDialogue()?.click();
    for (let t = 0; t < 6000 && $('.ecran-jeu'); t += 40) await attendre(40);
  }
  attend(!$('.ecran-jeu'), 'écran du contrôle précédent encore ouvert');
}
const compteur = () => $('.compteur-partie')?.textContent.trim();

const CONTROLES = {
  R1: ['Dépôt IndexedDB réel, base d’essai', async () => {
    const nom = 'microbio-essai-209';
    const ouvrirEssai = () => ouvrirBase({ nom, migrations: MIGRATIONS });
    const e = creerEnregistrement({ compte: 'local', etat: etatApresDeux(), versionContenu: index.versionContenu, enregistreLe: '2026-12-09T12:00:00.000Z' });
    let base = await ouvrirEssai();
    try {
      let depot = creerDepotDeReprise({ obtenirBase: async () => base });
      attend((await depot.lire('local')) === null, 'base d’essai non vide');
      await depot.ecrire(e);
      await base.fermer();
      base = await ouvrirEssai();
      depot = creerDepotDeReprise({ obtenirBase: async () => base });
      attend(JSON.stringify(await depot.lire('local')) === JSON.stringify(e), 'relecture différente');
      await depot.effacer('local');
      attend((await depot.lire('local')) === null, 'effacement');
    } finally {
      await base.fermer();
      await new Promise((r) => { const q = indexedDB.deleteDatabase(nom); q.onsuccess = q.onerror = q.onblocked = () => r(); });
    }
  }],
  R2: ['Intercalaire de reprise (mise en page)', async () => {
    const { reprise } = await rouvrir();
    reprise.arreter();
    const carte = $('.intercalaire');
    const n = etatApresDeux().questions.length;
    attend($('.intercalaire-titre').textContent === 'Ta partie reprend', 'titre');
    attend(/ · question 3 sur \d+$/.test($('.intercalaire-texte').textContent) && $('.intercalaire-texte').textContent.endsWith(`sur ${n}`), `texte : ${$('.intercalaire-texte').textContent}`);
    attend($('.intercalaire-bouton').textContent === 'Continuer', 'bouton');
    attend(compteur() === `3 / ${n}`, `compteur : ${compteur()}`);
    const r = carte.getBoundingClientRect();
    const zone = $('#boite').getBoundingClientRect();
    attend(r.left >= zone.left - 1 && r.right <= zone.right + 1 && r.top >= zone.top - 1 && r.bottom <= zone.bottom + 1, 'l’intercalaire déborde');
    attend(carte.scrollWidth <= carte.clientWidth + 1, 'texte qui déborde');
  }],
  R3: ['« Continuer », jouer jusqu’au bout', async () => {
    fins.length = 0;
    const { magasin, reprise } = await rouvrir();
    const n = etatApresDeux().questions.length;
    $('.intercalaire-bouton').click();
    await jusque(() => !$('.intercalaire'), 'intercalaire encore là');
    for (let i = 3; i <= n; i++) {
      await jusque(() => compteur() === `${i} / ${n}` && $('.direction'), `question ${i} non jouable (${compteur()})`);
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
      await attendre(500);
    }
    await jusque(() => fins.length === 1, 'fin de partie');
    attend(fins[0].resultats.length === n, `résultats : ${fins[0].resultats.length}`);
    attend(fins[0].resultats.map((r) => r.question).join() === etatApresDeux().questions.map((q) => q.id).join(), 'résultats dans l’ordre, les deux d’avant compris');
    await jusque(() => magasin.size === 0, 'dépôt non vide après la fin');
    reprise.arreter();
  }],
  R4: ['« Quitter » sur l’intercalaire', async () => {
    const { magasin, reprise } = await rouvrir();
    $('.barre-de-partie-quitter').click();
    await jusque(() => [...document.querySelectorAll('h2, h3, p')].some((e) => e.textContent === 'Quitter la partie ?'), 'dialogue absent');
    [...document.querySelectorAll('button')].find((b) => b.textContent === 'Continuer à jouer').click();
    await attendre(500);
    attend($('.intercalaire'), 'l’intercalaire doit rester');
    $('.barre-de-partie-quitter').click();
    await jusque(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'Quitter'), 'bouton Quitter');
    boutonQuitterDuDialogue().click();
    await jusque(() => !$('.ecran-jeu'), 'écran non fermé');
    await jusque(() => magasin.size === 0, 'dépôt non vide après « Quitter »');
    reprise.arreter();
  }],
};

const resultats = $('#resultats');
async function lancerUn(cle, taille) {
  const [l, h] = taille.split('x').map(Number);
  $('#boite').style.width = `${l}px`;
  $('#boite').style.height = `${h}px`;
  const li = document.createElement('li');
  li.textContent = `${cle} — ${CONTROLES[cle][0]} (${taille})`;
  resultats.append(li);
  try {
    await quitterSiOuvert();
    await CONTROLES[cle][1]();
    li.className = 'ok';
  } catch (erreur) {
    li.className = 'ko';
    li.textContent += ` : ${erreur.message}`;
  } finally {
    await quitterSiOuvert();
  }
}
const LOGIQUE = new Set(['R1', 'R3', 'R4']);
async function lancerTout(seulement = null, tailleDonnee = null) {
  resultats.replaceChildren();
  for (const cle of Object.keys(CONTROLES)) {
    if (seulement && cle !== seulement) continue;
    for (const t of tailleDonnee ? [tailleDonnee] : LOGIQUE.has(cle) ? ['390x844'] : TAILLES) await lancerUn(cle, t);
  }
  const ko = resultats.querySelectorAll('li.ko').length;
  $('#resume').textContent = `${resultats.querySelectorAll('li.ok').length} réussis, ${ko} échec(s)`;
  document.title = ko === 0 ? 'OK reprise' : 'KO reprise';
}
for (const c of Object.keys(CONTROLES)) $('#choix').append(new Option(c, c));
for (const t of TAILLES) $('#taille').append(new Option(t, t, false, t === '390x844'));
$('#lancer').addEventListener('click', () => lancerTout($('#choix').value, $('#taille').value));
$('#tout').addEventListener('click', () => lancerTout());
if (params.has('seulement') || params.get('auto') === '1') lancerTout(params.get('seulement'), params.get('taille'));
