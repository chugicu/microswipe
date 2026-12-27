// Page de vérification du lot 317 (contrôles U1 à U4) : vrai écran Admin ouvert depuis Profil par demarrerModeTest, serveur en doublure. Données fictives.
import { installerMatieres } from '../../client/design/matieres.js';
import { afficherLaNavigation } from '../../client/navigation/demarrage.js';
import { definirChargeurDuPaquetAdmin, definirFournisseurDeDroits } from '../../client/mode-test/acces.js';
import { ecrireLaSessionPartagee, effacerLaSessionPartagee, lireLaSessionPartagee } from '../../client/compte/session-partagee.js';
import { restaurer } from '../../client/compte/session.js';
import { demarrerModeTest } from '../../client/mode-test/demarrage.js';
import { TEXTES_DU_MODE_TEST } from '../../client/mode-test/regles.js';
import { TEXTES_DES_SAUVEGARDES as T } from '../../client/sauvegardes/regles.js';

const params = new URLSearchParams(location.search);
const TAILLES = ['320x640', '390x844', '768x1024'];
const MISE_EN_PAGE = new Set(['U1']);
const attendre = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const attend = (cond, message) => { if (!cond) throw new Error(message); };
const $ = (s) => document.querySelector(s);

// Console : toute erreur vue pendant la page compte pour U4.
const erreursVues = [];
const erreurNative = console.error.bind(console);
console.error = (...a) => { erreursVues.push(a.map(String).join(' ')); erreurNative(...a); };
window.addEventListener('error', (e) => erreursVues.push(e.message));
window.addEventListener('unhandledrejection', (e) => erreursVues.push(String(e.reason)));

// Un compte fictif, en mémoire seulement (une session déjà là n'est pas touchée).
const dejaLa = lireLaSessionPartagee() !== null;
if (!dejaLa) ecrireLaSessionPartagee('jeton-essai', { id: 'compte-A', username: 'compte-a', prenom: 'Essai' });
restaurer();
if (!dejaLa) effacerLaSessionPartagee();

installerMatieres();
afficherLaNavigation($('#appli'), { etatDeLInstallation: () => ({ installee: false, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });

// --- Doublures ---
const appels = [];
let etat = async () => reponse();
let noter = async () => ({ ok: true });
const appel = (action) => {
  appels.push(action);
  return action === 'etatDesSauvegardes' ? etat() : noter();
};
definirFournisseurDeDroits(async () => ({ contenu: true, resultats: true }));
let paquetsDemandes = 0;
definirChargeurDuPaquetAdmin(() => { paquetsDemandes += 1; return new Promise(() => {}); });

const reponse = (extra = {}) => ({ ok: true, reussie: { jour: '2027-04-18', heure: '03h14' }, probleme: null, aTelecharger: false, ...extra });
const ETATS = {
  normal: async () => reponse(),
  rappel: async () => reponse({ aTelecharger: true }),
  'erreur et rappel': async () => reponse({ probleme: 'erreur', aTelecharger: true }),
  jamais: async () => reponse({ reussie: null, probleme: 'retard' }),
  refus: async () => ({ ok: false, erreur: 'droit_refuse' }),
  'hors ligne': () => Promise.reject(Object.assign(new Error('reseau'), { code: 'reseau' })),
};

// --- Pilotage ---
const bloc = () => $('.ecran-admin .sauvegardes');
const boutonFait = () => [...(bloc()?.querySelectorAll('button') ?? [])].find((b) => b.textContent === T.boutonFait);
const entrer = () => [...($('.ecran-admin')?.querySelectorAll('button') ?? [])].find((b) => b.textContent === TEXTES_DU_MODE_TEST.boutonEntrer);
const croix = () => $(`.ecran-enfant [aria-label="${TEXTES_DU_MODE_TEST.fermer}"]`);
const boutonDuDialogue = (classe) => $(`.dialogue .${classe}`);
let demarrage = null;
async function fermer() {
  if (!$('.ecran-enfant')) return;
  croix().click();
  await attendre(400);
  attend(!$('.ecran-enfant'), 'l\'écran reste ouvert');
}
async function ouvrir(rendu) {
  demarrage ??= demarrerModeTest({ appelerServeur: appel });
  await demarrage;
  $('.navigation .onglet[data-onglet="profil"]')?.click();
  await fermer();
  etat = rendu;
  $('.ecran-onglet[data-onglet="profil"] [data-ligne="admin"]').click();
  await attendre(400);
  attend(bloc(), 'bloc absent de l\'écran Admin');
}

function tient(nom) {
  const zone = $('#boite').getBoundingClientRect();
  const page = $('.ecran-enfant');
  attend(page.scrollWidth <= page.clientWidth + 1, `${nom} : défilement en largeur`);
  for (const e of $('.ecran-admin').querySelectorAll('h2, p, button, section')) {
    if (e.closest('[hidden]')) continue;
    const r = e.getBoundingClientRect();
    attend(r.left >= zone.left - 1 && r.right <= zone.right + 1, `${nom} : « ${e.textContent.slice(0, 30)} » déborde`);
    attend(e.scrollWidth <= e.clientWidth + 1, `${nom} : « ${e.textContent.slice(0, 30)} » coupé`);
  }
}
// L'annonce tient sur une ligne : elle doit rester dans la colonne.
function annonceTient(texte) {
  const a = $('.annonce');
  attend(a?.textContent === texte, `annonce : ${a?.textContent}`);
  const zone = $('#boite').getBoundingClientRect();
  attend(a.getBoundingClientRect().width <= zone.width, `annonce « ${texte} » plus large que l'écran`);
}

// Pour les captures : ?etat=rappel ouvre seulement cet état.
const CONTROLES = {
  U1: ['Six états : rien ne déborde (mise en page)', async () => {
    for (const [nom, rendu] of Object.entries(ETATS)) {
      await ouvrir(rendu);
      attend(!bloc().hidden && bloc().querySelector('h2').textContent === T.titre, `${nom} : titre`);
      const texte = bloc().textContent;
      attend(!!boutonFait() === (nom === 'rappel' || nom === 'erreur et rappel'), `${nom} : bouton`);
      attend(!!bloc().querySelector('[role="alert"]') === (nom === 'erreur et rappel' || nom === 'jamais'), `${nom} : alerte`);
      if (nom === 'refus' || nom === 'hors ligne') attend(texte === T.titre + T.indisponible, `${nom} : ${texte}`);
      tient(nom);
    }
  }],
  U2: ['Réponse lente : « Entrer en mode test » marche, rien ne se déplace au-dessus du bloc', async () => {
    let finir;
    await ouvrir(() => new Promise((r) => { finir = r; }));
    attend(bloc().hidden, 'bloc visible avant la réponse');
    const haut = () => [...$('.ecran-admin').children].filter((e) => e !== bloc()).map((e) => Math.round(e.getBoundingClientRect().top));
    const avant = haut();
    const demandes = paquetsDemandes;
    entrer().click();
    await attendre();
    attend(paquetsDemandes === demandes + 1, '« Entrer en mode test » n\'a rien demandé');
    finir(reponse({ probleme: 'erreur', aTelecharger: true }));
    await attendre();
    attend(!bloc().hidden && JSON.stringify(haut()) === JSON.stringify(avant), `déplacé : ${avant} → ${haut()}`);
  }],
  U3: ['« C\'est fait » : annuler, échec, réussite', async () => {
    await ouvrir(ETATS['erreur et rappel']);
    appels.length = 0;
    const ouvrirLeDialogue = async () => {
      boutonFait().click();
      await attendre(400);
      attend($('.dialogue-titre')?.textContent === T.titreDialogue && $('.dialogue-texte').textContent === T.texteDialogue, 'dialogue');
    };
    await ouvrirLeDialogue();
    boutonDuDialogue('bouton-secondaire').click();
    await attendre(500);
    attend(appels.length === 0 && boutonFait() && !boutonFait().disabled, 'annuler');
    noter = () => Promise.reject(Object.assign(new Error('reseau'), { code: 'reseau' }));
    await ouvrirLeDialogue();
    attend(boutonDuDialogue('bouton-principal').textContent === T.confirmer, 'bouton « Oui »');
    boutonDuDialogue('bouton-principal').click();
    await attendre(500);
    attend(boutonFait() && !boutonFait().disabled, 'échec : bouton inactif');
    annonceTient(T.echec);
    noter = async () => ({ ok: true });
    await ouvrirLeDialogue();
    boutonDuDialogue('bouton-principal').click();
    await attendre(500);
    attend(appels.join() === 'noterTelechargement,noterTelechargement', `appels : ${appels}`);
    attend(!boutonFait() && !bloc().textContent.includes(T.rappel), 'le rappel reste');
    attend(bloc().querySelector('[role="alert"]')?.textContent === T.erreur, 'alerte disparue');
    annonceTient(T.note);
  }],
  U4: ['Fermé pendant l\'attente, puis rouvert : nouvel état ; console sans erreur', async () => {
    let finir;
    await ouvrir(() => new Promise((r) => { finir = r; }));
    const ancien = bloc();
    await fermer();
    finir(ETATS.rappel());
    await attendre();
    attend(!bloc() && !ancien.isConnected, 'le bloc fermé réapparaît');
    appels.length = 0;
    await ouvrir(ETATS.jamais);
    attend(appels.join() === 'etatDesSauvegardes' && bloc().textContent.includes(T.jamais), `état non relu : ${appels}`);
    await fermer();
    attend(erreursVues.length === 0, `erreurs : ${erreursVues.join(' | ')}`);
  }],
};

const resultats = $('#resultats');
function dimensionner(taille) {
  const [l, h] = taille.split('x').map(Number);
  $('#boite').style.width = `${l}px`;
  $('#boite').style.height = `${h}px`;
}
async function lancerUn(cle, taille) {
  dimensionner(taille);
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
async function lancerTout(seulement = null, tailleDonnee = null) {
  resultats.replaceChildren();
  for (const cle of Object.keys(CONTROLES)) {
    if (seulement && cle !== seulement) continue;
    for (const t of tailleDonnee ? [tailleDonnee] : MISE_EN_PAGE.has(cle) ? TAILLES : ['390x844']) await lancerUn(cle, t);
  }
  const ko = resultats.querySelectorAll('li.ko').length;
  $('#resume').textContent = `${resultats.querySelectorAll('li.ok').length} réussis, ${ko} échec(s)`;
  document.title = ko === 0 ? 'OK sauvegardes' : 'KO sauvegardes';
}
for (const c of Object.keys(CONTROLES)) $('#choix').append(new Option(c, c));
for (const t of TAILLES) $('#taille').append(new Option(t, t, false, t === '390x844'));
$('#lancer').addEventListener('click', () => lancerTout($('#choix').value, $('#taille').value));
$('#tout').addEventListener('click', () => lancerTout());
if (params.has('seulement') || params.get('auto') === '1') lancerTout(params.get('seulement'), params.get('taille'));
if (params.has('etat')) {
  dimensionner(params.get('taille') ?? '390x844');
  ouvrir(ETATS[params.get('etat')]).then(() => { document.title = 'PRET'; });
}
