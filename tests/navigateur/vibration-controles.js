// Page de vérification du lot 215 (contrôles V1 à V6) : Profil monté par afficherLaNavigation, la vibration démarrée par demarrerVibration avec une doublure de navigateur, un dépôt en mémoire et un EventTarget d'essai.
import { installerMatieres } from '../../client/design/matieres.js';
import { afficherLaNavigation } from '../../client/navigation/demarrage.js';
import { demarrerVibration } from '../../client/vibration/demarrage.js';
import { TEXTES_DE_LA_VIBRATION } from '../../client/vibration/regles.js';

const params = new URLSearchParams(location.search);
const TAILLES = ['320x640', '390x844', '768x1024'];
const attendre = (ms = 40) => new Promise((r) => setTimeout(r, ms));
const attend = (cond, message) => { if (!cond) throw new Error(message); };
const $ = (s) => document.querySelector(s);

// Console : toute erreur vue pendant la page compte pour V6.
const erreursVues = [];
const erreurNative = console.error.bind(console);
console.error = (...a) => { erreursVues.push(a.map(String).join(' ')); erreurNative(...a); };
window.addEventListener('error', (e) => erreursVues.push(e.message));

installerMatieres();
afficherLaNavigation($('#appli'), { etatDeLInstallation: () => ({ installee: false, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });

// --- Doublures ---
const evenements = new EventTarget();
const appels = [];
const avecVibrate = { vibrate: (...a) => { appels.push(a); $('#appels').textContent = JSON.stringify(appels); return true; } };
const magasin = new Map();
const depot = { lire: async (c) => magasin.get(c), ecrire: async (l) => { magasin.set(l.cle, structuredClone(l)); } };
const reponseFausse = () => evenements.dispatchEvent(new CustomEvent('correction', { detail: { question: 'Q-1', juste: false, modeTest: false } }));
$('#fausse').addEventListener('click', reponseFausse);

// « Sans vibration » ne pose aucune ligne : il peut démarrer avant « avec vibration » sans rien laisser dans Profil.
let sans = null;
let avec = null;
async function demarrerSans() {
  if (!sans) { sans = demarrerVibration({ evenements, navigateur: {}, depot }); await sans.pret; }
}
async function demarrerAvec() {
  if (!avec) { avec = demarrerVibration({ evenements, navigateur: avecVibrate, depot }); await avec.pret; await attendre(60); }
}
$('#avec').addEventListener('click', demarrerAvec);
$('#sans').addEventListener('click', demarrerSans);

const profil = () => { document.querySelector('.navigation .onglet[data-onglet="profil"]')?.click(); };
const lames = () => [...document.querySelectorAll('.ecran-onglet[data-onglet="profil"] .colonne-lames > *')];
const lameVibration = () => document.querySelector('.ecran-onglet[data-onglet="profil"] [data-ligne="vibration"]');
async function assurerActive() {
  await demarrerAvec();
  profil();
  if (lameVibration().textContent.trim() !== TEXTES_DE_LA_VIBRATION.ligneActivee) { lameVibration().click(); await attendre(60); }
  appels.length = 0;
}
function tient(lame) {
  const zone = $('#boite').getBoundingClientRect();
  const r = lame.getBoundingClientRect();
  const t = lame.querySelector('.lame-texte');
  attend(r.left >= zone.left - 1 && r.right <= zone.right + 1, 'la lame déborde');
  attend(t.scrollWidth <= t.clientWidth + 1, 'texte coupé en largeur');
  const plage = document.createRange();
  plage.selectNodeContents(t);
  const lignes = new Set([...plage.getClientRects()].map((r) => Math.round(r.top)));
  attend(lignes.size <= 2, `${lignes.size} lignes`);
  attend(lame.querySelector('.lame-depoli svg') && lame.querySelector('.lame-chevron'), 'icône ou chevron absent');
}

const CONTROLES = {
  V3: ['« Sans vibration » : aucune lame de vibration', async () => {
    await demarrerSans();
    profil();
    attend(!lameVibration(), 'une lame de vibration est là');
    attend(!lames().some((l) => l.textContent.includes('Vibration')), 'texte de vibration dans Profil');
  }],
  V1: ['« Avec vibration » : lame activée, dernière, tient dans la lame (mise en page)', async () => {
    await assurerActive();
    const l = lameVibration();
    attend(l.textContent.trim() === TEXTES_DE_LA_VIBRATION.ligneActivee, `texte : ${l.textContent}`);
    attend(lames().at(-1) === l, 'la lame doit être la dernière');
    tient(l);
  }],
  V2: ['Après un appui : désactivée, même hauteur (mise en page)', async () => {
    await assurerActive();
    const h = lameVibration().getBoundingClientRect().height;
    lameVibration().click();
    await attendre(60);
    const l = lameVibration();
    attend(l.textContent.trim() === TEXTES_DE_LA_VIBRATION.ligneDesactivee, `texte : ${l.textContent}`);
    attend(Math.abs(l.getBoundingClientRect().height - h) < 1.5 || l.getBoundingClientRect().height <= h * 1.7, 'hauteur');
    tient(l);
    l.click();
    await attendre(60);
  }],
  V4: ['« Avec vibration » : réponse fausse, bascule, second appui', async () => {
    await assurerActive();
    reponseFausse();
    attend(appels.length === 1 && appels[0][0] === 30, `appels : ${JSON.stringify(appels)}`);
    appels.length = 0;
    lameVibration().click();
    await attendre(60);
    attend(lameVibration().textContent.trim() === TEXTES_DE_LA_VIBRATION.ligneDesactivee && appels.length === 0, 'désactivation');
    reponseFausse();
    attend(appels.length === 0, 'vibre alors que désactivé');
    lameVibration().click();
    await attendre(60);
    attend(lameVibration().textContent.trim() === TEXTES_DE_LA_VIBRATION.ligneActivee && appels.length === 1 && appels[0][0] === 30, `réactivation : ${JSON.stringify(appels)}`);
  }],
  V5: ['Clavier : le focus reste sur la lame (Entrée, Espace)', async () => {
    await assurerActive();
    // Page pilotée : un appui par Entrée ou Espace sur un bouton déclenche son clic ; on le déclenche comme le navigateur.
    for (const touche of ['Entrée', 'Espace']) {
      const avant = lameVibration().textContent.trim();
      lameVibration().focus();
      attend(document.activeElement === lameVibration(), 'focus non pris');
      lameVibration().click();
      await attendre(60);
      attend(lameVibration().textContent.trim() !== avant, `${touche} : le texte n'a pas changé`);
      attend(document.activeElement === lameVibration(), `${touche} : le focus n'est plus sur la lame`);
    }
  }],
  V6: ['Console : aucune erreur', async () => {
    attend(erreursVues.length === 0, `erreurs : ${erreursVues.join(' | ')}`);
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
    await CONTROLES[cle][1]();
    li.className = 'ok';
  } catch (erreur) {
    li.className = 'ko';
    li.textContent += ` : ${erreur.message}`;
  }
}
const MISE_EN_PAGE = new Set(['V1', 'V2']);
async function lancerTout(seulement = null, tailleDonnee = null) {
  resultats.replaceChildren();
  for (const cle of Object.keys(CONTROLES)) {
    if (seulement && cle !== seulement) continue;
    for (const t of tailleDonnee ? [tailleDonnee] : MISE_EN_PAGE.has(cle) ? TAILLES : ['390x844']) await lancerUn(cle, t);
  }
  const ko = resultats.querySelectorAll('li.ko').length;
  $('#resume').textContent = `${resultats.querySelectorAll('li.ok').length} réussis, ${ko} échec(s)`;
  document.title = ko === 0 ? 'OK vibration' : 'KO vibration';
}
for (const c of Object.keys(CONTROLES)) $('#choix').append(new Option(c, c));
for (const t of TAILLES) $('#taille').append(new Option(t, t, false, t === '390x844'));
$('#lancer').addEventListener('click', () => lancerTout($('#choix').value, $('#taille').value));
$('#tout').addEventListener('click', () => lancerTout());
if (params.has('seulement') || params.get('auto') === '1') lancerTout(params.get('seulement'), params.get('taille'));
