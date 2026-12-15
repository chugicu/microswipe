// Page de vérification des lots 303 et 304 (contrôles C1 à C12, I1 à I9) : les écrans du compte réels, une doublure de Carnet Réa, une doublure de navigator.credentials et un localStorage d'essai (jamais les vraies clés cr:). Seul C11 appelle le serveur de test.
import { installerMatieres } from '../../client/design/matieres.js';
import { afficherLaNavigation } from '../../client/navigation/demarrage.js';
import { ouvrirDialogue } from '../../client/design/dialogue.js';
import { annoncer } from '../../client/design/annonce.js';
import { ajouterLigneProfil, rafraichirProfil } from '../../client/ecrans/profil.js';
import { creerEcransDuCompte } from '../../client/compte/ecrans.js';
import { creerSession } from '../../client/compte/session.js';
import { demarrerCompte } from '../../client/compte/demarrage.js';
import { ecouterLaSessionPartagee, lireLaSessionPartagee } from '../../client/compte/session-partagee.js';
import { disableUnlock, touchUnlock } from '../../client/compte/unlock.js';
import { lireSessionPartagee, TEXTES_DU_COMPTE as T } from '../../client/compte/regles.js';
import { appelerServeur, definirFournisseurDeSession } from '../../client/reseau/appel-serveur.js';

const params = new URLSearchParams(location.search);
const TAILLES = ['320x640', '390x844', '768x1024'];
const TAILLES_I2 = [...TAILLES, '600x960'];
const attendre = (ms = 40) => new Promise((r) => setTimeout(r, ms));
const attend = (cond, message) => { if (!cond) throw new Error(message); };
const $ = (s) => document.querySelector(s);
const MOT_DE_PASSE = 'mot-de-passe-fictif';
const JETON = 'jeton-fictif-A'.padEnd(45, 'x');
const UTILISATEUR = { id: 'compte-A', username: 'prenom.fictif', prenom: 'Prénom fictif' };

// Console : toute erreur vue pendant la page compte pour C12 ; rien de secret ne doit y passer.
const erreursVues = [];
const textesEcrits = [];
const erreurNative = console.error.bind(console);
console.error = (...a) => { const t = a.map(String).join(' '); erreursVues.push(t); textesEcrits.push(t); erreurNative(...a); };
const infoNative = console.log.bind(console);
console.log = (...a) => { textesEcrits.push(a.map(String).join(' ')); infoNative(...a); };
window.addEventListener('error', (e) => erreursVues.push(e.message));

installerMatieres();
const vraiStockage = window.localStorage; // seul C11 lit la vraie session, sans jamais l'écrire

// localStorage d'essai : en mémoire, jamais les vraies clés.
function nouveauStockage() {
  const m = new Map();
  const faux = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
  Object.defineProperty(window, 'localStorage', { value: faux, configurable: true });
  return faux;
}

// Une mise en place complète : session, écrans, démarrage du compte, avec les doublures et les compteurs.
function monter({ valeurs = {}, reponses, verification = () => true, plateforme = true, creation = true, avecNavigation = false, avecProfil = false } = {}) {
  const stockage = nouveauStockage();
  for (const [k, v] of Object.entries(valeurs)) stockage.setItem(k, v);
  $('#boite').replaceChildren(Object.assign(document.createElement('div'), { id: 'appli' }));
  const etat = { requetes: [], vus: [], dialogues: 0, tentatives: 0, secondTemps: 0 };
  const carnet = async (requete) => {
    etat.requetes.push(requete);
    const r = (reponses ?? ((q) => (q.a === 'login' ? { ok: true, token: JETON, user: UTILISATEUR, mustChange: false } : { ok: true })))(requete);
    if (r instanceof Error) throw r;
    return r;
  };
  const session = creerSession({
    appelerCarnetRea: carnet,
    lire: () => lireSessionPartagee(stockage.getItem('cr:session')),
    ecrire: (jeton, utilisateur) => stockage.setItem('cr:session', JSON.stringify({ token: jeton, user: utilisateur })),
    effacer: () => { stockage.removeItem('cr:session'); stockage.removeItem('cr:unlockAsked'); },
    ecouter: (fn) => ecouterLaSessionPartagee(fn, window),
    touchUnlock, disableUnlock,
  });
  session.evenements.addEventListener('connexion', () => etat.vus.push('connexion'));
  // navigator.credentials : doublure ; PublicKeyCredential : disponibilité choisie.
  const creds = {
    create: async () => { if (!creation) throw new Error('refus'); return { rawId: new Uint8Array([1, 2, 3]).buffer }; },
    get: async () => { etat.tentatives += 1; if (!verification(etat.tentatives)) throw new Error('refus'); return {}; },
  };
  Object.defineProperty(navigator, 'credentials', { value: creds, configurable: true });
  window.PublicKeyCredential = { isUserVerifyingPlatformAuthenticatorAvailable: async () => plateforme };
  const ecrans = creerEcransDuCompte({ conteneur: $('#boite'), logo: '../../client/images/logo-ios.png' });
  const dialogues = [];
  demarrerCompte({
    secondTemps: () => { etat.secondTemps += 1; },
    session, ecrans,
    accueilTermine: Promise.resolve(),
    appelerCarnetRea: carnet,
    preferences: { lire: async () => undefined, ecrire: async () => {} },
    partieEnCours: () => false, recharger: () => {},
    ouvrirDialogue: (o) => { dialogues.push(o); etat.dialogues += 1; return ouvrirDialogue(o); },
    annoncer,
    // Les lignes de Profil s'accumulent dans le module de Profil : seul C10 les pose.
    ajouterLigneProfil: avecProfil ? ajouterLigneProfil : () => {}, rafraichirProfil: avecProfil ? rafraichirProfil : () => {},
    cible: null, fenetre: null,
  });
  if (avecNavigation) afficherLaNavigation($('#appli'), { etatDeLInstallation: () => ({ installee: false, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });
  return { session, stockage, ecrans, etat, dialogues };
}

const calque = () => $('.calque-compte');
const champ = (id) => $(`#${id}`);
function saisir(id, valeur) { champ(id).value = valeur; }
const formulaire = () => calque().querySelector('form');
const envoyer = async () => { formulaire().requestSubmit(); await attendre(60); };
const message = () => calque()?.querySelector('[role="status"]')?.textContent ?? '';
const SESSION_TEXTE = JSON.stringify({ token: JETON, user: UTILISATEUR });
const CRED_ACTIF = JSON.stringify({ uid: 'compte-A', id: 'AQID' });
const ANCIEN = () => String(Date.now() - 6 * 60 * 1000);

function tient() {
  const zone = $('#boite').getBoundingClientRect();
  const c = calque();
  attend(c.scrollWidth <= c.clientWidth + 1, 'débordement horizontal');
  for (const e of c.querySelectorAll('img, h1, p, input, select, button, a, label, summary')) {
    const r = e.getBoundingClientRect();
    attend(r.left >= zone.left - 1 && r.right <= zone.right + 1, `${e.tagName} déborde`);
    const saisie = (e.tagName === 'INPUT' && e.type !== 'checkbox') || e.tagName === 'SELECT';
    if (saisie) attend(Math.abs(r.height - 44) < 1, `champ de ${r.height}px`);
    if (saisie) attend(parseFloat(getComputedStyle(e).fontSize) >= 16, 'texte du champ sous 16 px');
    if (e.tagName === 'LABEL' && e.classList.contains('compte-case')) attend(r.height >= 44 - 1, `case de ${r.height}px`);
  }
}

let profilMonte = null;
function tient2() {
  for (const l of document.querySelectorAll('.ecran-onglet[data-onglet="profil"] .lame')) {
    const t = l.querySelector('.lame-texte');
    attend(t.scrollWidth <= t.clientWidth + 1, 'texte coupé après bascule');
  }
}

// Doublure de Carnet Réa pour l'inscription : `etatDoublure` se change entre deux étapes d'un même contrôle.
const DES_FICTIFS = ['DES fictif A', 'DES fictif B'];
function reponsesInscription(etatDoublure) {
  return (q) => {
    if (q.a === 'pub') {
      const m = etatDoublure.pub;
      if (m === 'coupee') return Object.assign(new Error('reseau'), { code: 'reseau' });
      if (m === 'attente') return new Promise(() => {});
      return { ok: true, inscription: m !== 'fermee', inscriptionAutonome: m !== 'sansAutonome', specialites: DES_FICTIFS, mdpMin: 8 };
    }
    if (q.a === 'register') {
      const m = etatDoublure.register;
      if (m === 'coupee') return Object.assign(new Error('reseau'), { code: 'reseau' });
      if (m === 'refus') return { ok: false, err: 'Mot de passe trop court.' };
      if (m === 'lent') return new Promise((r) => setTimeout(() => r({ ok: false, err: 'Mot de passe trop court.' }), 120));
      return { ok: true, token: JETON, user: { id: 'compte-N', username: 'prenom.fictif2', prenom: 'Prénom fictif' }, mustChange: false };
    }
    if (q.a === 'login') return { ok: true, token: JETON, user: UTILISATEUR, mustChange: false };
    return { ok: true };
  };
}
const ouvrirLeLien = () => calque().querySelector('.compte-liens button').click();
// Les dialogues d'un contrôle précédent (même page) ne doivent pas se mêler à ceux du suivant.
async function viderLesDialogues() {
  for (let i = 0; i < 6 && document.querySelector('.dialogue'); i += 1) {
    document.querySelector('.dialogue .bouton-secondaire')?.click();
    await attendre(450);
  }
}
async function ouvrirInscription(etatDoublure = { pub: 'ouverte', register: 'succes' }) {
  await viderLesDialogues();
  const m = monter({ reponses: reponsesInscription(etatDoublure) });
  await attendre();
  ouvrirLeLien();
  await attendre(100);
  attend(formulaire() && champ('inscription-prenom'), 'le formulaire d\'inscription ne s\'ouvre pas');
  return m;
}
function remplirInscription() {
  saisir('inscription-prenom', '  Prénom fictif '); saisir('inscription-nom', 'Nom fictif'); saisir('inscription-email', 'prenom.fictif@exemple.invalid');
  saisir('inscription-des', 'DES fictif A'); saisir('inscription-semestre', '3');
  saisir('inscription-mot-de-passe', MOT_DE_PASSE); saisir('inscription-mot-de-passe-2', MOT_DE_PASSE);
  champ('inscription-notice').checked = true;
}

const CONTROLES = {
  C1: ['Connexion : logo, titre, champs, bouton, liens ; rien ne déborde (mise en page)', async () => {
    monter();
    await attendre();
    const c = calque();
    attend(c.querySelector('img') && c.querySelector('h1').textContent === T.titreConnexion, 'logo ou titre');
    attend(champ('compte-identifiant') && champ('compte-mot-de-passe').type === 'password', 'champs');
    attend(c.querySelector('button[type="submit"]').textContent === T.boutonConnexion, 'bouton');
    attend(c.querySelectorAll('.compte-liens .lien-action').length === 2 && c.querySelector('.compte-liens button').textContent === T.lienInscription, 'deux liens, le premier est l\'inscription');
    for (const a of c.querySelectorAll('a')) attend(!a.target, 'lien dans un nouvel onglet');
    tient();
  }],
  C2: ['Mot de passe provisoire (mise en page)', async () => {
    monter({ reponses: (q) => (q.a === 'login' ? { ok: true, token: JETON, user: UTILISATEUR, mustChange: true } : { ok: true }) });
    await attendre();
    saisir('compte-identifiant', 'prenom.fictif'); saisir('compte-mot-de-passe', MOT_DE_PASSE);
    await envoyer();
    attend(calque().querySelector('h1').textContent === T.titreProvisoire, 'écran du provisoire absent');
    attend(calque().querySelectorAll('input[type="password"]').length === 3, 'trois champs');
    tient();
  }],
  C3: ['Verrou « Bonjour Prénom fictif » (mise en page)', async () => {
    monter({ valeurs: { 'cr:session': SESSION_TEXTE, 'cr:unlock': CRED_ACTIF, 'cr:unlockAt': ANCIEN() }, verification: () => false });
    await attendre(400);
    attend(calque()?.querySelector('h1').textContent === 'Bonjour Prénom fictif', `titre : ${calque()?.querySelector('h1').textContent}`);
    attend(calque().querySelector('button.bouton-principal').textContent === T.boutonDeverrouiller, 'bouton');
    tient();
  }],
  C4: ['Champs vides : champsVides, aucun appel ; réussite : l\'écran se retire, connexion émise', async () => {
    const m = monter();
    await attendre();
    await envoyer();
    attend(message() === T.champsVides, `message : ${message()}`);
    attend(m.etat.requetes.length === 0, 'appel avec des champs vides');
    saisir('compte-identifiant', '  Prenom.Fictif '); saisir('compte-mot-de-passe', MOT_DE_PASSE);
    await envoyer();
    attend(!calque(), 'l\'écran est resté');
    attend(m.etat.vus.join() === 'connexion', 'événement connexion');
    attend(m.etat.requetes[0].username === 'prenom.fictif', 'identifiant non normalisé');
    attend(m.etat.secondTemps === 1, 'second temps non lancé');
  }],
  C5: ['Refus : message de Carnet Réa tel quel, mot de passe vidé, focus ; réseau coupé : pasDeReseau', async () => {
    const e = new Error('reseau'); e.code = 'reseau';
    let mode = 'refus';
    monter({ reponses: () => (mode === 'refus' ? { ok: false, err: 'Identifiant ou mot de passe incorrect.' } : e) });
    await attendre();
    saisir('compte-identifiant', 'prenom.fictif'); saisir('compte-mot-de-passe', MOT_DE_PASSE);
    await envoyer();
    attend(message() === 'Identifiant ou mot de passe incorrect.', `message : ${message()}`);
    attend(champ('compte-mot-de-passe').value === '', 'mot de passe non vidé');
    attend(document.activeElement === champ('compte-mot-de-passe'), 'focus absent');
    mode = 'coupe';
    saisir('compte-mot-de-passe', MOT_DE_PASSE);
    await envoyer();
    attend(message() === T.pasDeReseau, `message : ${message()}`);
  }],
  C6: ['mustChange : écran du provisoire ; différents : pasIdentiques ; identiques : l\'écran se retire', async () => {
    const m = monter({ reponses: (q) => (q.a === 'login' ? { ok: true, token: JETON, user: UTILISATEUR, mustChange: true } : { ok: true }) });
    await attendre();
    saisir('compte-identifiant', 'prenom.fictif'); saisir('compte-mot-de-passe', MOT_DE_PASSE);
    await envoyer();
    attend(m.etat.secondTemps === 0, 'le jeu a démarré avant le changement');
    saisir('compte-ancien', 'provisoire'); saisir('compte-nouveau', 'abc'); saisir('compte-nouveau-2', 'abd');
    const avant = m.etat.requetes.length;
    await envoyer();
    attend(message() === T.pasIdentiques && m.etat.requetes.length === avant, `message : ${message()}`);
    saisir('compte-ancien', 'provisoire'); saisir('compte-nouveau', 'abc'); saisir('compte-nouveau-2', 'abc');
    await envoyer();
    attend(!calque(), 'l\'écran est resté');
    attend(m.etat.secondTemps === 1, 'second temps non lancé');
  }],
  C7: ['Clavier : ordre des champs, Entrée valide, rien derrière le calque n\'est atteignable', async () => {
    monter();
    // Un bouton de la page, derrière le calque : le navigateur de Profil ne se monte qu'une fois (C10).
    $('#appli').append(Object.assign(document.createElement('button'), { type: 'button', textContent: 'derrière' }));
    await attendre();
    const ordre = [...calque().querySelectorAll('input, button, a')].map((e) => e.id || e.tagName.toLowerCase());
    attend(ordre.join() === 'compte-identifiant,compte-mot-de-passe,button,button,a', `ordre : ${ordre}`);
    attend(formulaire().querySelector('button[type="submit"]'), 'pas de bouton de validation : Entrée ne validerait pas');
    attend($('#appli').hasAttribute('inert'), '#appli n\'est pas inerte');
    const derriere = $('#appli').querySelector('button');
    if (derriere) { derriere.focus(); attend(document.activeElement !== derriere, 'un bouton derrière le calque prend le focus'); }
  }],
  C8: ['Verrou : tentative silencieuse réussie → retiré sans appui ; refusée → bouton ; appui raté → deverrouillageImpossible', async () => {
    const valeurs = { 'cr:session': SESSION_TEXTE, 'cr:unlock': CRED_ACTIF, 'cr:unlockAt': ANCIEN() };
    const ok = monter({ valeurs, verification: () => true });
    await attendre(120);
    attend(calque(), 'le verrou n\'est pas affiché');
    await attendre(400);
    attend(!calque() && ok.etat.tentatives === 1, 'tentative silencieuse sans effet');
    const ko = monter({ valeurs: { ...valeurs, 'cr:unlockAt': ANCIEN() }, verification: () => false });
    await attendre(450);
    attend(calque() && ko.etat.tentatives === 1, 'la tentative refusée a retiré l\'écran');
    calque().querySelector('button.bouton-principal').click();
    await attendre(80);
    attend(message() === T.deverrouillageImpossible, `message : ${message()}`);
  }],
  C9: ['Proposition : dialogue une fois ; Plus tard : plus jamais ; Activer : annonce verrouActive', async () => {
    const m = monter();
    await attendre();
    saisir('compte-identifiant', 'prenom.fictif'); saisir('compte-mot-de-passe', MOT_DE_PASSE);
    await envoyer();
    await attendre(120);
    attend(m.etat.dialogues === 1, `dialogues : ${m.etat.dialogues}`);
    attend(m.stockage.getItem('cr:unlockAsked') === 'compte-A', 'cr:unlockAsked non écrit');
    const plusTard = [...document.querySelectorAll('.dialogue button')].find((b) => b.textContent === T.boutonPlusTard);
    attend(plusTard, 'bouton Plus tard absent');
    plusTard.click();
    await attendre(500);
    // Autre démarrage, même compte déjà proposé : aucun dialogue.
    const encore = monter({ valeurs: { 'cr:session': SESSION_TEXTE, 'cr:unlockAsked': 'compte-A' } });
    await attendre(100);
    attend(encore.etat.dialogues === 0, 'redemandé');
    // Activer.
    const m2 = monter();
    await attendre();
    saisir('compte-identifiant', 'prenom.fictif'); saisir('compte-mot-de-passe', MOT_DE_PASSE);
    await envoyer();
    await attendre(150);
    const activer = [...document.querySelectorAll('.dialogue button')].find((b) => b.textContent === T.boutonActiver);
    attend(activer, 'bouton Activer absent');
    activer.click();
    await attendre(300);
    attend($('.annonce')?.textContent === T.verrouActive, `annonce : ${$('.annonce')?.textContent}`);
    attend(m2.stockage.getItem('cr:unlock'), 'verrou non enregistré');
  }],
  C10: ['Profil : « Compte : prenom.fictif » en tête, ligne du verrou (deux états) (mise en page)', async () => {
    // La navigation et les lignes de Profil ne se montent qu'une fois par page : les trois cadres reprennent la même mise en place.
    if (!profilMonte) {
      profilMonte = monter({ valeurs: { 'cr:session': SESSION_TEXTE, 'cr:unlockAt': String(Date.now()) }, avecNavigation: true, avecProfil: true });
      await attendre(300);
    }
    document.querySelector('.navigation .onglet[data-onglet="profil"]')?.click();
    await attendre(100);
    const lames = () => [...document.querySelectorAll('.ecran-onglet[data-onglet="profil"] .colonne-lames > *')];
    attend(lames()[0]?.textContent.trim() === 'Compte : prenom.fictif', `première ligne : ${lames()[0]?.textContent}`);
    const verrou = () => document.querySelector('[data-ligne="verrou"]');
    // Les trois cadres reprennent la même mise en place : l'état de départ du premier est « désactivé », la bascule finale laisse l'autre état au suivant.
    attend([T.ligneVerrouInactive, T.ligneVerrouActive].includes(verrou()?.textContent.trim()), `ligne du verrou : ${verrou()?.textContent}`);
    attend(lames().indexOf(verrou()) > 0, 'ordre');
    for (const l of [lames()[0], verrou()]) {
      const t = l.querySelector('.lame-texte');
      attend(t.scrollWidth <= t.clientWidth + 1, 'texte coupé');
    }
    const avant = verrou().textContent.trim();
    verrou().click();
    await attendre(300);
    attend(verrou().textContent.trim() !== avant, 'la ligne n\'a pas changé d\'état');
    tient2();
  }],
  C11: ['Serveur de test, vraie session : profil rend ok ; affiche l\'ID compte (étape 4 de l\'auteur)', async () => {
    const vraie = lireSessionPartagee(vraiStockage.getItem('cr:session'));
    if (!vraie) { $('#idcompte').textContent = 'aucune session : contrôle sauté'; return; }
    definirFournisseurDeSession(() => vraie.jeton);
    const r = await appelerServeur('profil');
    attend(r.ok === true, `profil : ${r.erreur}`);
    $('#idcompte').textContent = `ID compte : ${r.idCompte}`;
  }],
  // ---- Lot 304 : inscription autonome (contrôles I1 à I9). Jamais de requête réelle `register` : une doublure de Carnet Réa. ----
  I1: ['Connexion avec lienInscription (mise en page)', async () => {
    monter();
    await attendre();
    const lien = calque().querySelector('.compte-liens button');
    attend(lien?.textContent === T.lienInscription, 'lienInscription absent');
    attend(!calque().querySelector('a[href*="carnet-rea"]') || calque().querySelectorAll('a').length === 1, 'un lien vers le formulaire de Carnet Réa reste');
    tient();
  }],
  I2: ['Formulaire complet : prénom et nom côte à côte dès 600 px ; listes ; notice ; rien ne déborde (mise en page)', async () => {
    await ouvrirInscription();
    const c = calque();
    const p = champ('inscription-prenom').getBoundingClientRect();
    const n = champ('inscription-nom').getBoundingClientRect();
    if (window.innerWidth >= 600) attend(Math.abs(p.top - n.top) < 1 && n.left > p.left, 'prénom et nom pas côte à côte');
    else attend(n.top > p.top && Math.abs(n.left - p.left) < 1, 'prénom et nom pas empilés');
    for (const id of ['inscription-des', 'inscription-semestre']) {
      const l = champ(id);
      attend(l.tagName === 'SELECT' && l.options[0].value === '' && l.options[0].textContent === T.choixVide, `${id} : première option`);
    }
    attend(champ('inscription-semestre').options.length === 13, 'douze semestres');
    attend(champ('inscription-des').options.length === 3, 'liste des DES');
    attend(c.querySelector('.compte-aide').textContent === T.aideEmail, 'aide de l\'e-mail');
    attend(c.textContent.includes(T.aideMotDePasse.replace('{n}', '8')), 'aide du mot de passe');
    const notice = c.querySelector('details');
    attend(!notice.open, 'notice ouverte au départ');
    tient();
    notice.open = true;
    await attendre();
    attend(notice.textContent.includes(T.texteNotice), 'texte de la notice');
    tient();
    c.scrollTop = c.scrollHeight;
    attend(c.scrollHeight >= c.clientHeight, 'le calque ne défile pas');
  }],
  I3: ['États « Chargement… », « fermées », « pas de réseau » (mise en page)', async () => {
    const doublure = { pub: 'attente' };
    monter({ reponses: reponsesInscription(doublure) });
    await attendre();
    const etat = async (pub, texte) => {
      doublure.pub = pub;
      ouvrirLeLien();
      await attendre(80);
      attend(calque().textContent.includes(texte) && !formulaire(), `état « ${texte} » absent`);
      tient();
      ouvrirLeLien(); // « Retour à la connexion » : même emplacement que le lien d'inscription
      await attendre(40);
      attend(champ('compte-identifiant'), 'retour à la connexion');
    };
    await etat('attente', T.chargementInscription);
    await etat('fermee', T.inscriptionsFermees);
    await etat('coupee', T.pasDeReseau);
  }],
  I4: ['pub sans inscriptionAutonome → fermées, aucun formulaire ; réseau coupé → pasDeReseau, Réessayer relance pub', async () => {
    const doublure = { pub: 'sansAutonome' };
    const m = monter({ reponses: reponsesInscription(doublure) });
    await attendre();
    ouvrirLeLien();
    await attendre(80);
    attend(calque().textContent.includes(T.inscriptionsFermees) && !formulaire(), 'sans correctif : pas fermée');
    attend(!m.etat.requetes.some((q) => q.a === 'register'), 'register envoyé');
    calque().querySelector('.compte-liens button').click(); // retour
    await attendre(60);
    attend(champ('compte-identifiant'), 'retour à la connexion');
    doublure.pub = 'coupee';
    ouvrirLeLien();
    await attendre(80);
    attend(calque().textContent.includes(T.pasDeReseau), 'pasDeReseau');
    const reessayer = [...calque().querySelectorAll('button')].find((b) => b.textContent === 'Réessayer');
    attend(reessayer, 'Réessayer absent');
    const avant = m.etat.requetes.filter((q) => q.a === 'pub').length;
    doublure.pub = 'ouverte';
    reessayer.click();
    await attendre(80);
    attend(m.etat.requetes.filter((q) => q.a === 'pub').length === avant + 1 && formulaire(), 'Réessayer n\'a pas relancé pub');
  }],
  I5: ['Chaque contrôle : son texte, focus sur le champ, aucun appel register', async () => {
    const m = await ouvrirInscription();
    const sans = () => !m.etat.requetes.some((q) => q.a === 'register');
    const essai = async (texte, idFocus) => {
      await envoyer();
      attend(message() === texte, `message : ${message()} (attendu : ${texte})`);
      attend(document.activeElement === champ(idFocus), `focus : ${document.activeElement?.id} (attendu : ${idFocus})`);
      attend(sans(), 'register envoyé');
    };
    await essai(T.prenomNomVides, 'inscription-prenom');
    saisir('inscription-prenom', 'Prénom fictif');
    await essai(T.prenomNomVides, 'inscription-nom');
    saisir('inscription-nom', 'Nom fictif');
    await essai(T.emailVide, 'inscription-email');
    saisir('inscription-email', 'prenom.fictif@exemple.invalid');
    await essai(T.desVide, 'inscription-des');
    saisir('inscription-des', 'DES fictif A');
    await essai(T.semestreVide, 'inscription-semestre');
    saisir('inscription-semestre', '3');
    await essai(T.motDePasseVide, 'inscription-mot-de-passe');
    saisir('inscription-mot-de-passe', MOT_DE_PASSE);
    saisir('inscription-mot-de-passe-2', 'autre');
    await essai(T.pasIdentiques, 'inscription-mot-de-passe-2');
    saisir('inscription-mot-de-passe-2', MOT_DE_PASSE);
    await essai(T.noticeNonAcceptee, 'inscription-notice');
  }],
  I6: ['Refus de Carnet Réa : message tel quel, mots de passe vidés, autres champs gardés ; double toucher : un seul appel', async () => {
    const doublure = { pub: 'ouverte', register: 'refus' };
    const m = await ouvrirInscription(doublure);
    remplirInscription();
    await envoyer();
    attend(message() === 'Mot de passe trop court.', `message : ${message()}`);
    attend(champ('inscription-mot-de-passe').value === '' && champ('inscription-mot-de-passe-2').value === '', 'mots de passe non vidés');
    attend(champ('inscription-prenom').value.trim() === 'Prénom fictif' && champ('inscription-email').value !== '', 'champs perdus');
    doublure.register = 'lent';
    saisir('inscription-mot-de-passe', MOT_DE_PASSE); saisir('inscription-mot-de-passe-2', MOT_DE_PASSE);
    const avant = m.etat.requetes.filter((q) => q.a === 'register').length;
    formulaire().requestSubmit();
    formulaire().requestSubmit();
    attend(formulaire().querySelector('button[type="submit"]').textContent === T.boutonInscriptionEnCours && formulaire().querySelector('button[type="submit"]').disabled, 'bouton Création…');
    await attendre(300);
    attend(m.etat.requetes.filter((q) => q.a === 'register').length === avant + 1, 'double toucher : plus d\'un appel');
    doublure.register = 'coupee';
    const m2 = await ouvrirInscription(doublure);
    remplirInscription();
    await envoyer();
    attend(message() === T.pasDeReseau && champ('inscription-mot-de-passe').value === '' && champ('inscription-prenom').value !== '', `hors ligne : ${message()}`);
    attend(m2.etat.requetes.length > 0, 'doublure');
  }],
  I7: ['Succès : « Compte créé » avec l\'identifiant rendu, puis proposition du verrou ; jamais deux dialogues ; clavier', async () => {
    const m = await ouvrirInscription({ pub: 'ouverte', register: 'succes' });
    const ordre = [...calque().querySelectorAll('input, select, summary, button, a')].map((e) => e.id || e.tagName.toLowerCase());
    attend(ordre.join() === 'inscription-prenom,inscription-nom,inscription-email,inscription-des,inscription-semestre,inscription-mot-de-passe,inscription-mot-de-passe-2,summary,inscription-notice,button,button', `ordre : ${ordre}`);
    attend(formulaire().querySelector('button[type="submit"]'), 'pas de bouton de validation : Entrée ne validerait pas');
    remplirInscription();
    await envoyer();
    await attendre(200);
    attend(!calque(), 'le calque est resté');
    attend(m.etat.vus.join() === 'connexion', 'événement connexion');
    attend(m.etat.secondTemps === 1, 'second temps non lancé');
    const requete = m.etat.requetes.find((q) => q.a === 'register');
    attend(requete && requete.autonome === true && requete.accept === true && !('ktcAvant' in requete) && !('etab' in requete), 'forme de register');
    attend(m.etat.dialogues === 1, `dialogues : ${m.etat.dialogues}`);
    attend(document.querySelector('.dialogue-titre').textContent === T.titreCompteCree, 'titre du dialogue');
    attend(document.querySelector('.dialogue-texte').textContent.includes('prenom.fictif2'), 'identifiant rendu absent');
    attend(!m.stockage.getItem('cr:unlockAsked'), 'proposition faite avant la fermeture du dialogue');
    const continuer = [...document.querySelectorAll('.dialogue button')].find((b) => b.textContent === T.boutonContinuer);
    attend(continuer, 'bouton Continuer');
    continuer.click();
    await attendre(700);
    attend(m.etat.dialogues === 2 && document.querySelector('.dialogue-titre')?.textContent === T.titreProposition, 'la proposition du verrou ne suit pas');
    attend(document.querySelectorAll('.dialogue-voile').length <= 1, 'deux dialogues ouverts ensemble');
  }],
  I8: ['Dialogue « Compte créé » (mise en page)', async () => {
    await ouvrirInscription({ pub: 'ouverte', register: 'succes' });
    remplirInscription();
    await envoyer();
    await attendre(300);
    const d = document.querySelector('.dialogue');
    attend(d, 'dialogue absent');
    const r = d.getBoundingClientRect();
    attend(r.left >= -1 && r.right <= window.innerWidth + 1, 'le dialogue déborde');
    attend(document.querySelector('.dialogue-titre').textContent === T.titreCompteCree, 'titre');
    attend(d.querySelectorAll('.dialogue-boutons button').length === 1, 'un seul bouton attendu');
  }],
  I9: ['Vrai module d\'appel : pub du vrai Carnet Réa, sans jamais envoyer register (à lancer par l\'auteur, réseau et correctif)', async () => {
    const { appelerCarnetRea } = await import('../../client/reseau/appel-carnet-rea.js');
    const { lireReglagesPublics } = await import('../../client/compte/regles.js');
    let reponse;
    try {
      reponse = await appelerCarnetRea({ a: 'pub' }, { delaiMaxMs: 12000 });
    } catch {
      $('#idcompte').textContent = 'I9 : pas de réseau, contrôle sauté';
      return;
    }
    const reglages = lireReglagesPublics(reponse);
    attend(reglages, 'réponse de pub illisible');
    $('#idcompte').textContent = `I9 : inscriptionAutonome ${reponse.inscriptionAutonome === true ? 'présent' : 'absent'}, formulaire ${reglages.ouverte ? 'ouvert' : 'fermé'}, ${reglages.specialites.length} DES, mdpMin ${reglages.mdpMin}`;
  }],
  C12: ['Console : aucune erreur, aucun mot de passe ni jeton écrit', async () => {
    attend(erreursVues.length === 0, `erreurs : ${erreursVues.join(' | ')}`);
    attend(!textesEcrits.some((t) => t.includes(MOT_DE_PASSE) || t.includes(JETON)), 'secret écrit dans la console');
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
const MISE_EN_PAGE = new Set(['C1', 'C2', 'C3', 'C10', 'I1', 'I2', 'I3', 'I8']);
async function lancerTout(seulement = null, tailleDonnee = null) {
  resultats.replaceChildren();
  for (const cle of Object.keys(CONTROLES)) {
    if (seulement && cle !== seulement) continue;
    for (const t of tailleDonnee ? [tailleDonnee] : MISE_EN_PAGE.has(cle) ? (cle === 'I2' ? TAILLES_I2 : TAILLES) : ['390x844']) await lancerUn(cle, t);
  }
  const ko = resultats.querySelectorAll('li.ko').length;
  $('#resume').textContent = `${resultats.querySelectorAll('li.ok').length} réussis, ${ko} échec(s)`;
  document.title = ko === 0 ? 'OK compte' : 'KO compte';
}
for (const c of Object.keys(CONTROLES)) $('#choix').append(new Option(c, c));
for (const t of TAILLES_I2) $('#taille').append(new Option(t, t, false, t === '390x844'));
$('#lancer').addEventListener('click', () => lancerTout($('#choix').value, $('#taille').value));
$('#tout').addEventListener('click', () => lancerTout());
if (params.has('seulement') || params.get('auto') === '1') lancerTout(params.get('seulement'), params.get('taille'));
