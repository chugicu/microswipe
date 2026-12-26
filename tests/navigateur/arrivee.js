// Page de vérification du lot 312 (contrôles A1 à A10) : les vrais écrans de l'arrivée sur le calque du compte, un serveur, des préférences et un Profil en doublure. Pseudos fictifs seulement.
// ?seulement=A6, &taille=390x844, ?auto=1 ; ?etat=notice|changee|refus|classement|erreurPseudo|horsLigne|profil|ficheClassement|ficheNotice : un écran seul, à regarder.
import { installerMatieres } from '../../client/design/matieres.js';
import { afficherLaNavigation } from '../../client/navigation/demarrage.js';
import { ouvrirFiche } from '../../client/design/fiche.js';
import { annoncer } from '../../client/design/annonce.js';
import { ajouterLigneProfil, rafraichirProfil } from '../../client/ecrans/profil.js';
import { creerEcransDuCompte } from '../../client/compte/ecrans.js';
import { creerArrivee } from '../../client/arrivee/arrivee.js';
import { creerEcransDArrivee } from '../../client/arrivee/ecrans.js';
import { ajouterLignesDArrivee } from '../../client/arrivee/profil.js';
import { NOTICE_DU_JEU, VERSION_DE_LA_NOTICE, TEXTES_DE_L_ARRIVEE as T } from '../../client/arrivee/regles.js';

const params = new URLSearchParams(location.search);
const TAILLES = ['320x640', '390x844', '768x1024'];
const attendre = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const attend = (cond, message) => { if (!cond) throw new Error(message); };
const $ = (s) => document.querySelector(s);

const erreursVues = [];
const textesEcrits = [];
for (const nom of ['error', 'warn', 'log']) {
  const native = console[nom].bind(console);
  console[nom] = (...a) => { const t = a.map(String).join(' '); textesEcrits.push(t); if (nom === 'error') erreursVues.push(t); native(...a); };
}
window.addEventListener('error', (e) => erreursVues.push(e.message));
window.addEventListener('unhandledrejection', (e) => erreursVues.push(String(e.reason)));
installerMatieres();

const VIDE = { consentementLe: null, versionNotice: null, classement: '', pseudo: '' };
const ACCORD = { consentementLe: '2026-12-15T10:00:00.000Z', versionNotice: VERSION_DE_LA_NOTICE, classement: '', pseudo: '' };
const FAIT = { ...ACCORD, classement: 'oui', pseudo: 'Pseudo A' };

// Une arrivée neuve : `mode` choisit les réponses du serveur et peut changer en cours de contrôle.
function monter(mode = {}, { copie, sansLancer = false } = {}) {
  $('#boite').replaceChildren(Object.assign(document.createElement('div'), { id: 'appli' }));
  const reglages = { profil: VIDE, consentir: 'ok', classement: 'ok', reseau: true, ...mode };
  const etat = { requetes: [], deconnecte: 0, recharge: 0, prete: false };
  let connu = reglages.profil;
  const serveur = async (action, corps) => {
    etat.requetes.push({ action, ...corps });
    await attendre(20);
    if (!reglages.reseau) throw Object.assign(new Error('reseau'), { code: 'reseau' });
    if (action === 'profil') return { ok: true, idCompte: 'compte-A', droits: {}, arrivee: connu };
    if (action === 'consentir') {
      if (reglages.consentir !== 'ok') return { ok: false, erreur: 'comptes_indisponibles' };
      connu = { ...connu, consentementLe: ACCORD.consentementLe, versionNotice: 1 };
    } else {
      if (reglages.classement === 'pris' && corps.classement === 'oui') return { ok: false, erreur: 'pseudo_pris' };
      connu = { ...connu, classement: corps.classement, pseudo: corps.pseudo ?? connu.pseudo };
    }
    return { ok: true, arrivee: connu };
  };
  const calque = creerEcransDuCompte({ conteneur: $('#boite') });
  const prefs = new Map(copie ? [['arrivee', copie]] : []);
  const arrivee = creerArrivee({
    appelerServeur: serveur,
    compteCourant: () => 'compte-A',
    lirePreference: async (cle) => prefs.get(cle),
    ecrirePreference: async (ligne) => prefs.set(ligne.cle, ligne),
    recharger: () => { etat.recharge += 1; },
    deconnecter: () => { etat.deconnecte += 1; },
    rafraichirProfil,
    ecrans: creerEcransDArrivee({ calque }),
  });
  if (!sansLancer) arrivee.arriveePrete().then(() => { etat.prete = true; });
  return { arrivee, etat, reglages, prefs };
}

const calque = () => $('.calque-compte');
const titre = () => calque()?.querySelector('h1')?.textContent;
const message = () => calque()?.querySelector('.compte-message')?.textContent ?? '';
const boutonNomme = (texte, racine = document) => [...racine.querySelectorAll('button')].find((b) => b.textContent === texte);
function saisir(champ, valeur) {
  champ.value = valeur;
  champ.dispatchEvent(new Event('input', { bubbles: true }));
}
const entree = (champ) => champ.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
async function jusquAuClassement(m) {
  await attendre(150);
  boutonNomme(T.boutonAccepter).click();
  await attendre(150);
  attend(titre() === T.titreClassement, `écran : ${titre()}`);
  return m;
}

// Rien ne déborde en largeur ; le calque permet d'atteindre le premier et le dernier élément.
function tient(racine = calque()) {
  // Une fiche s'ouvre sur la page entière, pas dans la boîte : elle se mesure à la fenêtre.
  const zone = racine.classList.contains('fiche') ? { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight } : $('#boite').getBoundingClientRect();
  attend(racine.scrollWidth <= racine.clientWidth + 1, 'débordement horizontal');
  const elements = [...racine.querySelectorAll('h1, h2, p, input, button')];
  for (const e of elements) {
    const r = e.getBoundingClientRect();
    attend(r.left >= zone.left - 1 && r.right <= zone.right + 1, `${e.tagName} « ${e.textContent.slice(0, 20)} » déborde`);
    if (e.tagName === 'INPUT') attend(Math.abs(r.height - 44) < 1 && parseFloat(getComputedStyle(e).fontSize) >= 16, `champ de ${r.height}px`);
    if (e.tagName === 'BUTTON') attend(r.height >= 44 - 1, `bouton de ${r.height}px`);
  }
  const defilant = racine.classList.contains('calque-compte') ? racine : racine.querySelector('.fiche-corps');
  for (const [e, bord] of [[elements[0], 'start'], [elements.at(-1), 'end']]) {
    e.scrollIntoView({ block: bord });
    const r = e.getBoundingClientRect();
    attend(r.top >= zone.top - 1 && r.bottom <= zone.bottom + 1, `${e.tagName} hors d'atteinte`);
  }
  defilant.scrollTop = 0;
}

let profil = null;
async function monterLeProfil() {
  if (profil) return profil;
  profil = monter({ profil: FAIT }, { sansLancer: true });
  await profil.arrivee.arriveePrete();
  ajouterLignesDArrivee({ arrivee: profil.arrivee, ajouterLigneProfil, rafraichirProfil, ouvrirFiche, annoncer });
  afficherLaNavigation($('#appli'), { etatDeLInstallation: () => ({ installee: false, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });
  await attendre(200);
  $('.navigation .onglet[data-onglet="profil"]').click();
  await attendre(100);
  return profil;
}
const lame = (id) => $(`[data-ligne="${id}"]`);
const fiche = () => $('.fiche');
async function fermerLaFiche() {
  if (!fiche()) return;
  $('.fiche-voile').click();
  await attendre(600);
}

const CONTROLES = {
  A1: ['Notice entière : titre, intro, cinq paragraphes, bouton, lien ; défilement ; rien ne déborde', async () => {
    monter();
    await attendre(150);
    attend(titre() === T.titreNotice, `titre : ${titre()}`);
    const paragraphes = [...calque().querySelectorAll('.arrivee-paragraphe')].map((p) => p.textContent);
    attend(JSON.stringify(paragraphes) === JSON.stringify(NOTICE_DU_JEU), 'les cinq paragraphes');
    attend(calque().querySelector('.arrivee-intro').textContent === T.introNotice && boutonNomme(T.boutonAccepter) && boutonNomme(T.lienRefuser), 'intro, bouton, lien');
    const c = calque();
    if (window.innerHeight <= 640) attend(c.scrollHeight > c.clientHeight, 'le calque ne défile pas');
    tient();
  }],
  A2: ['Classement : texte, champ, aide, message d\'erreur', async () => {
    await jusquAuClassement(monter());
    const champ = $('#arrivee-pseudo');
    saisir(champ, 'ab');
    entree(champ);
    attend(message() === T.pseudoInvalide, `message : ${message()}`);
    attend(calque().querySelector('.compte-aide').textContent === T.aidePseudo, 'aide');
    tient();
  }],
  A3: ['Écrans de refus et « horsLigne »', async () => {
    monter();
    await attendre(150);
    boutonNomme(T.lienRefuser).click();
    attend(titre() === T.titreRefus && boutonNomme(T.boutonRelire) && boutonNomme(T.lienDeconnexion), 'refus');
    tient();
    monter({ reseau: false });
    await attendre(150);
    attend(calque().textContent.includes(T.horsLigne) && boutonNomme(T.boutonReessayer) && boutonNomme(T.lienDeconnexion), 'hors ligne');
    tient();
  }],
  A4: ['« J\'accepte » : consentir une seule fois (double toucher), puis classement ; focus sur le titre', async () => {
    const m = monter();
    await attendre(150);
    attend(document.activeElement === calque().querySelector('h1'), 'focus sur le titre de la notice');
    const b = boutonNomme(T.boutonAccepter);
    b.click();
    attend(b.disabled, 'bouton actif pendant l\'appel');
    b.click();
    await attendre(150);
    attend(m.etat.requetes.filter((q) => q.action === 'consentir').length === 1, 'un seul consentir');
    attend(titre() === T.titreClassement && document.activeElement === calque().querySelector('h1'), 'classement, focus sur le titre');
    const n = monter({ consentir: 'erreur' });
    await attendre(150);
    boutonNomme(T.boutonAccepter).click();
    await attendre(150);
    attend(message() === T.erreurServeur && titre() === T.titreNotice && !n.etat.prete, `échec : ${message()}`);
  }],
  A5: ['« Je refuse » → refus ; « Relire la notice » → notice ; « Me déconnecter » → deconnecter puis rechargement', async () => {
    const m = monter();
    await attendre(150);
    boutonNomme(T.lienRefuser).click();
    attend(titre() === T.titreRefus, 'refus');
    boutonNomme(T.boutonRelire).click();
    attend(titre() === T.titreNotice, 'notice');
    boutonNomme(T.lienRefuser).click();
    boutonNomme(T.lienDeconnexion).click();
    attend(m.etat.deconnecte === 1 && !m.etat.prete && m.etat.requetes.every((q) => q.action === 'profil'), 'déconnexion sans accord');
  }],
  A6: ['Pseudo invalide, pris, puis valide ; « Ne pas apparaître »', async () => {
    const m = await jusquAuClassement(monter({ classement: 'pris' }));
    const champ = $('#arrivee-pseudo');
    const principal = boutonNomme(T.boutonApparaitre);
    for (const p of ['', 'ab', '-abc', 'abc.', 'a=b']) {
      saisir(champ, p);
      attend(principal.disabled, `bouton actif pour « ${p} »`);
    }
    saisir(champ, '  Pseudo   A ');
    attend(!principal.disabled, 'bouton inactif pour un pseudo valide');
    principal.click();
    await attendre(120);
    attend(message() === T.pseudoPris && document.activeElement === champ && champ.value === '  Pseudo   A ', `pris : ${message()}`);
    m.reglages.classement = 'ok';
    entree(champ);
    await attendre(120);
    const dernier = m.etat.requetes.at(-1);
    attend(dernier.action === 'reglerClassement' && dernier.classement === 'oui' && dernier.pseudo === 'Pseudo A', 'pseudo nettoyé envoyé');
    attend(!calque() && m.etat.prete && !$('#appli').hasAttribute('inert'), 'calque retiré, arrivée faite');
    const n = await jusquAuClassement(monter());
    boutonNomme(T.lienNePasApparaitre).click();
    await attendre(120);
    attend(n.etat.requetes.at(-1).classement === 'non' && !('pseudo' in n.etat.requetes.at(-1)) && n.etat.prete, 'ne pas apparaître');
  }],
  A7: ['Notice plus récente : « La notice a changé », notice seule', async () => {
    const m = monter({ profil: { ...FAIT, versionNotice: 0 } });
    await attendre(150);
    attend(titre() === T.titreNoticeChangee, `titre : ${titre()}`);
    boutonNomme(T.boutonAccepter).click();
    await attendre(150);
    attend(!calque() && m.etat.prete && !m.etat.requetes.some((q) => q.action === 'reglerClassement'), 'classement redemandé');
  }],
  A8: ['Réseau coupé → « horsLigne » ; « Réessayer » après rétablissement → suite normale', async () => {
    const m = monter({ reseau: false });
    await attendre(150);
    attend(calque().textContent.includes(T.horsLigne) && !m.etat.prete, 'hors ligne');
    m.reglages.reseau = true;
    boutonNomme(T.boutonReessayer).click();
    await attendre(150);
    attend(titre() === T.titreNotice, 'notice après Réessayer');
  }],
  A9: ['Profil : deux lignes, fiche du classement, fiche de la notice', async () => {
    await monterLeProfil();
    await fermerLaFiche();
    attend(lame('classement')?.textContent === 'Classement : Pseudo A' && lame('notice')?.textContent === T.ligneNotice, 'lignes');
    for (const id of ['classement', 'notice']) {
      const t = lame(id).querySelector('.lame-texte');
      attend(t.scrollWidth <= t.clientWidth + 1, 'texte coupé');
    }
    lame('classement').click();
    await attendre(700);
    attend($('#profil-pseudo').value === 'Pseudo A' && boutonNomme(T.boutonEnregistrerPseudo, fiche()) && boutonNomme(T.lienNePlusApparaitre, fiche()), 'fiche du classement');
    tient(fiche());
    boutonNomme(T.lienNePlusApparaitre, fiche()).click();
    await attendre(700);
    attend(!fiche() && lame('classement').textContent === T.ligneClassementNon && $('.annonce')?.textContent === T.cestNote, 'ne plus apparaître');
    lame('classement').click();
    await attendre(700);
    attend(boutonNomme(T.boutonApparaitre, fiche()) && !boutonNomme(T.lienNePlusApparaitre, fiche()), 'bouton « apparaître »');
    boutonNomme(T.boutonApparaitre, fiche()).click();
    await attendre(700);
    attend(!fiche() && lame('classement').textContent === 'Classement : Pseudo A', 'de nouveau au classement');
    lame('notice').click();
    await attendre(700);
    attend(fiche().querySelector('.compte-aide').textContent === `Acceptée le 15/12/2026 (version ${VERSION_DE_LA_NOTICE}).`, 'date d\'accord');
    attend(fiche().querySelectorAll('.arrivee-paragraphe').length === 5 && !fiche().querySelector('input, button'), 'lecture seule');
    tient(fiche());
    await fermerLaFiche();
  }],
  A10: ['Clavier : ordre des éléments, Entrée vaut le bouton, rien derrière le calque ; console sans erreur ni pseudo', async () => {
    const ordre = () => [...calque().querySelectorAll('input, button, a')].filter((e) => !e.disabled).map((e) => e.id || e.textContent);
    const m = monter();
    const derriere = () => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: 'derrière' });
      $('#appli').append(b);
      attend($('#appli').hasAttribute('inert'), '#appli n\'est pas inerte');
      b.focus();
      attend(document.activeElement !== b, 'un bouton derrière le calque prend le focus');
      b.remove();
    };
    await attendre(150);
    attend(ordre().join() === [T.boutonAccepter, T.lienRefuser].join(), `notice : ${ordre()}`);
    derriere();
    await jusquAuClassement(m);
    saisir($('#arrivee-pseudo'), 'Pseudo A');
    attend(ordre().join() === ['arrivee-pseudo', T.boutonApparaitre, T.lienNePasApparaitre].join(), `classement : ${ordre()}`);
    derriere();
    entree($('#arrivee-pseudo'));
    await attendre(150);
    attend(m.etat.prete, 'Entrée ne vaut pas le bouton');
    attend(erreursVues.length === 0, `erreurs : ${erreursVues.join(' | ')}`);
    attend(!textesEcrits.some((t) => t.includes('Pseudo A')), 'pseudo écrit dans la console');
  }],
};

const resultats = $('#resultats');
function cadrer(taille) {
  const [l, h] = taille.split('x').map(Number);
  $('#boite').style.width = `${l}px`;
  $('#boite').style.height = `${h}px`;
}
async function lancerUn(cle, taille) {
  cadrer(taille);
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
const MISE_EN_PAGE = new Set(['A1', 'A2', 'A3', 'A9']);
async function lancerTout(seulement = null, tailleDonnee = null) {
  resultats.replaceChildren();
  for (const cle of Object.keys(CONTROLES)) {
    if (seulement && cle !== seulement) continue;
    for (const t of tailleDonnee ? [tailleDonnee] : MISE_EN_PAGE.has(cle) ? TAILLES : ['390x844']) await lancerUn(cle, t);
  }
  const ko = resultats.querySelectorAll('li.ko').length;
  $('#resume').textContent = `${resultats.querySelectorAll('li.ok').length} réussis, ${ko} échec(s)`;
  document.title = ko === 0 ? 'OK arrivée' : 'KO arrivée';
}

// Un écran seul, pour le regarder ou en faire une capture.
async function montrerUnEtat(nom) {
  cadrer(params.get('taille') ?? '390x844');
  if (['notice', 'refus', 'classement', 'erreurPseudo', 'horsLigne', 'changee'].includes(nom)) {
    const m = monter(nom === 'horsLigne' ? { reseau: false } : nom === 'changee' ? { profil: { ...FAIT, versionNotice: 0 } } : {});
    if (nom === 'refus') { await attendre(150); boutonNomme(T.lienRefuser).click(); }
    if (nom === 'classement' || nom === 'erreurPseudo') await jusquAuClassement(m);
    if (nom === 'erreurPseudo') { saisir($('#arrivee-pseudo'), 'ab'); entree($('#arrivee-pseudo')); }
  } else {
    await monterLeProfil();
    if (nom === 'ficheClassement') lame('classement').click();
    if (nom === 'ficheNotice') lame('notice').click();
  }
  await attendre(900);
  document.title = 'prêt';
}

for (const c of Object.keys(CONTROLES)) $('#choix').append(new Option(c, c));
for (const t of TAILLES) $('#taille').append(new Option(t, t, false, t === '390x844'));
$('#lancer').addEventListener('click', () => lancerTout($('#choix').value, $('#taille').value));
$('#tout').addEventListener('click', () => lancerTout());
if (params.has('etat')) montrerUnEtat(params.get('etat'));
else if (params.has('seulement') || params.get('auto') === '1') lancerTout(params.get('seulement'), params.get('taille'));
