// Page de vérification du lot 314 (contrôles X1 à X6) : Profil monté par afficherLaNavigation, ligne « Admin » par demarrerModeTest avec une doublure du serveur. Données fictives.
import { installerMatieres } from '../../client/design/matieres.js';
import { afficherLaNavigation } from '../../client/navigation/demarrage.js';
import { definirFournisseurDeDroits } from '../../client/mode-test/acces.js';
import { ecrireLaSessionPartagee, effacerLaSessionPartagee, lireLaSessionPartagee } from '../../client/compte/session-partagee.js';
import { restaurer } from '../../client/compte/session.js';
import { demarrerModeTest } from '../../client/mode-test/demarrage.js';
import { creerEcranAdmin } from '../../client/mode-test/ecran-admin.js';
import { TEXTES_DU_MODE_TEST } from '../../client/mode-test/regles.js';
import { TEXTES_DE_L_EXPORT as T } from '../../client/export/regles.js';

const params = new URLSearchParams(location.search);
const TAILLES = ['320x640', '390x844', '768x1024'];
const MISE_EN_PAGE = new Set(['X1', 'X2']);
const attendre = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const attend = (cond, message) => { if (!cond) throw new Error(message); };
const $ = (s) => document.querySelector(s);

// Console : toute erreur vue pendant la page compte pour X6.
const erreursVues = [];
const erreurNative = console.error.bind(console);
console.error = (...a) => { erreursVues.push(a.map(String).join(' ')); erreurNative(...a); };
window.addEventListener('error', (e) => erreursVues.push(e.message));
window.addEventListener('unhandledrejection', (e) => erreursVues.push(String(e.reason)));

// La progression, lancée par le mode test, lit les lignes d'un compte : un compte fictif, en mémoire seulement (une session déjà là n'est pas touchée).
const dejaLa = lireLaSessionPartagee() !== null;
if (!dejaLa) ecrireLaSessionPartagee('jeton-essai', { id: 'compte-A', username: 'compte-a', prenom: 'Essai' });
restaurer();
if (!dejaLa) effacerLaSessionPartagee();

installerMatieres();
afficherLaNavigation($('#appli'), { etatDeLInstallation: () => ({ installee: false, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });

// --- Doublure du serveur ---
const appels = [];
let repondre = null;
const appel = (action, corps, options) => { appels.push([action, corps, options]); return repondre(); };
let droits = { contenu: false, resultats: false };
definirFournisseurDeDroits(async () => droits);

const COLONNES = ['Semestre du pré-test', 'Origine', 'Internes', 'Avec post-test', 'Score avant (%)', 'Score après (%)', 'Progrès (points)'];
const reponse = (lignes) => ({
  ok: true,
  exporteLe: '2028-05-01',
  fichiers: [
    { nom: '1-synthese', colonnes: COLONNES, lignes },
    ...['2-internes', '3-reponses', '4-questions', '5-dictionnaire'].map((nom) => ({ nom, colonnes: ['Colonne fictive'], lignes: [['Valeur é']] })),
  ],
  controle: { lignesIllisibles: 0, passagesEcartes: 0 },
});
const QUATRE_GROUPES = [
  ['Hiver 2027-2028', 'service', 12, 9, 48.5, 73, 24.5],
  ['Hiver 2027-2028', 'autonome', 1, 1, 33.3, 66.7, 33.4],
  ['Été 2027', 'service', 10, 0, null, null, null],
  ['Été 2027', 'autonome', 3, 2, 100, 100, 0],
];

// --- Pilotage ---
const onglet = () => { $('.navigation .onglet[data-onglet="profil"]')?.click(); };
const ligne = () => $('.ecran-onglet[data-onglet="profil"] [data-ligne="admin"]');
const entree = () => $('.ecran-admin [data-entree="resultats"]');
const racine = () => $('.export');
const boutonDe = (texte) => [...(racine()?.querySelectorAll('button') ?? [])].find((b) => b.textContent === texte);
const croix = () => $(`.ecran-enfant [aria-label="${T.fermer}"]`);
let demarrage = null;
async function demarrer() {
  droits = { contenu: true, resultats: true };
  demarrage ??= demarrerModeTest({ appelerServeur: appel });
  await demarrage;
  onglet();
}
// Ferme les résultats puis l'écran Admin, s'ils sont ouverts.
async function fermer() {
  for (let i = 0; i < 2 && $('.ecran-enfant'); i += 1) {
    croix().click();
    await attendre(400);
  }
  attend(!$('.ecran-enfant'), 'l\'écran reste ouvert');
}
async function ouvrirAdmin() {
  await demarrer();
  await fermer();
  ligne().click();
  await attendre(400);
  attend(entree(), 'entrée absente de l\'écran Admin');
}
async function ouvrir() {
  await ouvrirAdmin();
  entree().click();
  await attendre(400);
  attend(racine(), 'écran non ouvert');
}
async function preparer(rendu) {
  repondre = rendu;
  boutonDe(T.boutonPreparer).click();
  await attendre();
}

function tient(etat) {
  const zone = $('#boite').getBoundingClientRect();
  const page = racine();
  attend(page.scrollWidth <= page.clientWidth + 1, `${etat} : défilement en largeur`);
  for (const e of page.querySelectorAll('h1, h2, p, button, li, span')) {
    const r = e.getBoundingClientRect();
    attend(r.left >= zone.left - 1 && r.right <= zone.right + 1, `${etat} : « ${e.textContent.slice(0, 30)} » déborde`);
    attend(e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display === 'inline', `${etat} : « ${e.textContent.slice(0, 30)} » coupé`);
  }
}

const CONTROLES = {
  X3: ['Chaque entrée de l\'écran Admin suit son droit', async () => {
    const monter = (options) => {
      const bloc = document.createElement('div');
      creerEcranAdmin(options)(bloc);
      return bloc.textContent;
    };
    const sans = monter({ entrer: () => {} });
    attend(sans.includes(TEXTES_DU_MODE_TEST.boutonEntrer) && !sans.includes(T.entreeAdmin), `sans le droit « résultats » : ${sans}`);
    const seuls = monter({ surResultats: () => {} });
    attend(!seuls.includes(TEXTES_DU_MODE_TEST.boutonEntrer) && seuls.includes(T.entreeAdmin), `sans le droit « contenu » : ${seuls}`);
  }],
  X1: ['Sous-menu d\'Admin ; départ, attente, erreur, vide sans débordement (mise en page)', async () => {
    await ouvrirAdmin();
    attend(!$('.ecran-onglet[data-onglet="profil"]').textContent.includes(T.entreeAdmin), 'ligne de résultats dans Profil');
    attend(entree().textContent.trim() === T.entreeAdmin, 'texte de l\'entrée');
    const zone = $('#boite').getBoundingClientRect();
    const r = entree().getBoundingClientRect();
    attend(r.left >= zone.left && r.right <= zone.right + 1, 'l\'entrée déborde');
    await ouvrir();
    tient('départ');
    let finir;
    await preparer(() => new Promise((r) => { finir = r; }));
    attend(racine().querySelector('[role="status"]')?.textContent === T.attente && !boutonDe(T.boutonPreparer), 'attente');
    tient('attente');
    finir({ ok: false, erreur: 'journal_incomplet' });
    await attendre();
    attend(racine().querySelector('[role="alert"]')?.textContent === T.journalAbsent, 'erreur');
    tient('erreur');
    repondre = async () => reponse([]);
    boutonDe(T.boutonReessayer).click();
    await attendre();
    attend(racine().querySelector('[role="status"]')?.textContent === T.vide, 'vide');
    tient('vide');
  }],
  X2: ['Prêt à quatre groupes : tout se lit en défilant (mise en page)', async () => {
    await ouvrir();
    await preparer(async () => reponse(QUATRE_GROUPES));
    attend(racine().querySelectorAll('.export-groupe').length === 4, 'quatre groupes');
    attend(racine().querySelectorAll('.export-scores').length === 3, 'scores des groupes avec post-test');
    attend(racine().textContent.includes('73,0 %') && racine().textContent.includes(T.avertissement), 'textes');
    tient('prêt');
    const page = racine();
    page.scrollTop = page.scrollHeight;
    await attendre();
    attend(boutonDe(T.boutonTelecharger).getBoundingClientRect().bottom <= $('#boite').getBoundingClientRect().bottom + 1, 'bouton hors d\'atteinte');
    page.scrollTop = 0;
  }],
  X4: ['Erreur, « Réessayer », prêt ; focus sur « Télécharger » ; aucun bouton sans le droit', async () => {
    await ouvrir();
    await preparer(() => Promise.reject(Object.assign(new Error('reseau'), { code: 'reseau' })));
    attend(racine().querySelector('[role="alert"]')?.textContent === T.horsLigne, 'hors ligne');
    repondre = async () => reponse(QUATRE_GROUPES);
    appels.length = 0;
    boutonDe(T.boutonReessayer).click();
    await attendre();
    attend(appels.length === 1 && appels[0][0] === 'exporterResultats' && appels[0][2].delaiMaxMs === 330000, `appel : ${JSON.stringify(appels)}`);
    attend(document.activeElement === boutonDe(T.boutonTelecharger), 'focus');
    await ouvrir();
    await preparer(async () => ({ ok: false, erreur: 'droit_refuse' }));
    attend(racine().querySelector('[role="alert"]')?.textContent === T.droitRefuse && !boutonDe(T.boutonReessayer), 'droit refusé');
  }],
  X5: ['Téléchargement : nom, cinq fichiers relus ; second appui sans appel', async () => {
    await ouvrir();
    await preparer(async () => reponse(QUATRE_GROUPES));
    appels.length = 0;
    const liens = [];
    const noter = (e) => {
      if (!e.target.download) return;
      e.preventDefault();
      liens.push({ nom: e.target.download, contenu: fetch(e.target.href).then((r) => r.arrayBuffer()) });
    };
    document.addEventListener('click', noter, true);
    try {
      boutonDe(T.boutonTelecharger).click();
      boutonDe(T.boutonTelecharger).click();
    } finally {
      document.removeEventListener('click', noter, true);
    }
    attend(liens.length === 2 && liens.every((l) => l.nom === 'microswipe-resultats-2028-05-01.zip'), `liens : ${liens.map((l) => l.nom)}`);
    const octets = new Uint8Array(await liens[0].contenu);
    const vue = new DataView(octets.buffer);
    attend(vue.getUint32(octets.length - 22, true) === 0x06054B50 && vue.getUint16(octets.length - 12, true) === 5, 'cinq fichiers');
    const texte = new TextDecoder().decode(octets);
    for (const nom of ['1-synthese', '2-internes', '3-reponses', '4-questions', '5-dictionnaire']) {
      attend(texte.includes(`microswipe-resultats-2028-05-01/${nom}.csv`), nom);
    }
    attend(texte.includes('Hiver 2027-2028;service;12;9;48,5;73;24,5'), 'ligne de la synthèse');
    attend(appels.length === 0, 'nouvel appel au serveur');
  }],
  X6: ['Retour à Admin ; fermé pendant l\'attente : rien n\'apparaît ; rouvert au départ ; console sans erreur', async () => {
    await ouvrir();
    let finir;
    await preparer(() => new Promise((r) => { finir = r; }));
    const ancien = racine();
    croix().click();
    await attendre(400);
    attend(!racine() && entree(), 'la croix ne ramène pas à Admin');
    finir(reponse(QUATRE_GROUPES));
    await attendre();
    attend(!racine() && !ancien.querySelector('.export-groupe'), 'la réponse est affichée');
    entree().click();
    await attendre(400);
    history.back();
    await attendre(600);
    attend(!racine() && entree(), 'le Retour ne ramène pas à Admin');
    await ouvrir();
    attend(boutonDe(T.boutonPreparer) && !racine().querySelector('.export-groupe'), 'état de départ');
    await fermer();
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
async function lancerTout(seulement = null, tailleDonnee = null) {
  resultats.replaceChildren();
  for (const cle of Object.keys(CONTROLES)) {
    if (seulement && cle !== seulement) continue;
    for (const t of tailleDonnee ? [tailleDonnee] : MISE_EN_PAGE.has(cle) ? TAILLES : ['390x844']) await lancerUn(cle, t);
  }
  const ko = resultats.querySelectorAll('li.ko').length;
  $('#resume').textContent = `${resultats.querySelectorAll('li.ok').length} réussis, ${ko} échec(s)`;
  document.title = ko === 0 ? 'OK export' : 'KO export';
}
for (const c of Object.keys(CONTROLES)) $('#choix').append(new Option(c, c));
for (const t of TAILLES) $('#taille').append(new Option(t, t, false, t === '390x844'));
$('#lancer').addEventListener('click', () => lancerTout($('#choix').value, $('#taille').value));
$('#tout').addEventListener('click', () => lancerTout());
if (params.has('seulement') || params.get('auto') === '1') lancerTout(params.get('seulement'), params.get('taille'));
