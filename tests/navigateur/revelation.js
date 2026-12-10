// Page de vérification du lot 211 (contrôles R1 à R9) : carte, fiche, écran de jeu et écran de fin montés comme dans l'appli, sur le jeu fictif, avec une progression en mémoire.
// ?etat=jamais|jouee|verrou ; &test=1 (apparence test, paquet « admin ») ; ?seulement=R3&taille=390x844 ; &reduit=1 ; ?auto=1 ; ?cadre=1 (la page seule, pour regarder). Aucun contenu médical.
import { gelerEnProfondeur } from '../../client/contenu/regles.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../client/donnees-fictives/paquets-fictifs.js';
import { installerMatieres } from '../../client/design/matieres.js';
import { afficherLaNavigation } from '../../client/navigation/demarrage.js';
import { ouvrirOnglet } from '../../client/navigation/routeur.js';
import { demarrerOrientation } from '../../client/coquille/orientation.js';
import { demarrerCarte } from '../../client/carte/carte.js';
import { modeleDeLaCarte } from '../../client/carte/regles-carte.js';
import { definirSourceDeLaCarte } from '../../client/carte/source.js';
import { demarrerFiche, fermerLaFiche, ouvrirFicheDuPoint } from '../../client/fiche/fiche-du-niveau.js';
import { definirFinDePartie, evenementsDuJeu } from '../../client/jeu/ecran/ecran-de-jeu.js';
import { definirFournisseurDOptions, demarrerJeu } from '../../client/jeu/ecran/lancement.js';
import { creerFin, demarrerFin, finDePartie } from '../../client/jeu/fin/fin.js';
import { ouvrirEcranDeFin } from '../../client/jeu/fin/ecran-de-fin.js';
import { creerServiceDInvitation } from '../../client/jeu/fin/invitation-fin.js';
import { emetteurDuJeu } from '../../client/jeu/moteur/evenements.js';
import { indexerPaquet } from '../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../client/jeu/moteur/niveau.js';
import { optionsDuNiveau } from '../../client/jeu/moteur/partie.js';
import { calculerEtatDeLaCarte, construireChemin } from '../../client/progression/regles.js';
import { demarrerRevelation } from '../../client/revelation/demarrage.js';

const params = new URLSearchParams(location.search);
const TAILLES = ['320x640', '390x844', '600x960', '768x1024', '1180x820'];
const attendre = (ms = 40) => new Promise((r) => setTimeout(r, ms));
const attend = (cond, message) => { if (!cond) throw new Error(message); };
const jusque = async (cond, message, delai = 10000) => { for (let t = 0; t < delai && !cond(); t += 40) await attendre(40); attend(cond(), message); };
const $ = (s) => document.querySelector(s);
const $$ = (s, racine = document) => [...racine.querySelectorAll(s)];
const REVELATION = 'NIV-0013';
const NORMAL = 'NIV-0003'; // verrouillé comme la révélation dans l'état « verrou »

// Dans un cadre, l'historique de l'iframe est partagé avec l'onglet : un Retour de l'appli pourrait faire reculer la page de contrôle.
// La pile de Retour (lot 106) n'utilise que pushState, back et « popstate » : on lui donne un historique en mémoire, propre au cadre.
if (params.get('cadre') === '1') {
  let profondeur = 0;
  history.pushState = () => { profondeur += 1; };
  history.back = () => {
    if (profondeur === 0) return;
    profondeur -= 1;
    setTimeout(() => window.dispatchEvent(new PopStateEvent('popstate')), 0);
  };
}
if (params.get('reduit') === '1') {
  const natif = window.matchMedia.bind(window);
  window.matchMedia = (q) => (q.includes('prefers-reduced-motion') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : natif(q));
}
// Aucune écriture dans la base : chaque ouverture d'IndexedDB est comptée (le lot n'en fait aucune, et cette page n'en a pas besoin).
let ouverturesDeBase = 0;
const ouvrirNatif = indexedDB.open.bind(indexedDB);
indexedDB.open = (...a) => { ouverturesDeBase += 1; return ouvrirNatif(...a); };

installerMatieres();
demarrerOrientation({ lireMesures: () => ({ largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'portrait-primary', largeurFenetre: innerWidth, hauteurFenetre: innerHeight }), ecouter: () => {} });
demarrerCarte();
afficherLaNavigation($('#appli'), { etatDeLInstallation: () => ({ installee: false, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });
demarrerFiche();
demarrerJeu();
demarrerFin();
demarrerRevelation();
const erreurs = [];
window.addEventListener('error', (e) => erreurs.push(String(e.message)));

// --- Source d'essai : index, progression en mémoire (comme le lot 208, sans base), apparence ---
const TEST = params.get('test') === '1';
const index = indexerPaquet(gelerEnProfondeur(TEST ? paquetAdminFictif() : paquetInternesFictif()));
const chemin = construireChemin(index, (id) => preparerNiveau(index, id));
const ligne = (niveau, etoiles = 1, score = 0.6) => ({ compte: 'local', niveau, etoiles, meilleurScore: score, tentatives: 1, reussites: 1, derniereReussite: '' });
const ETATS = {
  verrou: () => [ligne('NIV-0001')],
  jamais: () => ['NIV-0001', 'NIV-0002', 'NIV-0003'].map((id) => ligne(id, 2, 0.8)),
  jouee: () => [...['NIV-0001', 'NIV-0002', 'NIV-0003'].map((id) => ligne(id, 2, 0.8)), ligne(REVELATION, 1, 0.6)],
};
let lignes = new Map();
function poserLaSource() {
  const etat = calculerEtatDeLaCarte(chemin, lignes);
  definirSourceDeLaCarte({ lire: () => ({ index, etat, apparence: TEST ? 'test' : 'normale', etoilesVisibles: true }), ecouter: () => () => {} });
}
function preparer(nom) {
  lignes = new Map((ETATS[nom] ?? ETATS.jamais)().map((l) => [l.niveau, l]));
  poserLaSource();
}
emetteurDuJeu.abonnerAuxFinsDePartie((fin) => {
  if (fin.modeTest || fin.mode !== 'campagne') return;
  const avant = lignes.get(fin.niveau);
  lignes.set(fin.niveau, {
    ...ligne(fin.niveau, Math.max(avant?.etoiles ?? 0, fin.etoiles ?? 0), Math.max(avant?.meilleurScore ?? 0, fin.score)),
    reussites: (avant?.reussites ?? 0) + (fin.reussi ? 1 : 0),
  });
  poserLaSource();
});
// Mode test : les parties lancées depuis la fiche sont des parties de test.
if (TEST) definirFournisseurDOptions(({ index: i, idPartie }) => ({ ...optionsDuNiveau(i, idPartie), modeTest: true }));

// --- Aides ---
const ficheOuverte = () => $$('.fiche').at(-1) ?? null;
const feuilleNuance = () => $$('.fiche').find((f) => f.querySelector('.nuance')) ?? null;
const boutonDuTexte = (texte, racine = document) => $$('button', racine).find((b) => b.textContent.trim() === texte);
const chevauche = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
async function toutFermer() {
  for (let i = 0; i < 4 && $('.fiche'); i += 1) {
    fermerLaFiche(null, { immediat: true });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await attendre(450);
  }
  for (let i = 0; i < 4 && $('.ecran-fin'); i += 1) { boutonDuTexte('Continuer')?.click(); await attendre(600); }
}
async function ouvrirLaFiche(niveau) {
  ouvrirFicheDuPoint({ niveau, monde: 'MON-01', type: 'normal', element: null });
  await jusque(() => ficheOuverte()?.querySelector('.fiche-colonne'), `fiche de ${niveau} non ouverte`);
  await attendre(500);
  return ficheOuverte();
}
const lienNuance = () => boutonDuTexte('Revoir la nuance', ficheOuverte() ?? document.body);

// Joue la révélation depuis sa fiche : `plan` dit juste (b) ou faux (f) pour chaque réponse, re-test compris ; « quitter » quitte avant la fin.
async function jouerLaRevelation({ plan = 'bfb', quitter = false, niveau = REVELATION } = {}) {
  const attendus = new Map(preparerNiveau(index, niveau).questions.map((q) => [index.questionsParId.get(q.id)['Énoncé'], q.attendu[0]]));
  const fiche = await ouvrirLaFiche(niveau);
  boutonDuTexte('Jouer', fiche)?.click() ?? boutonDuTexte('Rejouer', fiche)?.click();
  await jusque(() => $('.ecran-jeu'), 'écran de jeu non ouvert');
  let rang = 0;
  for (let t = 0; t < 60000; t += 100) {
    if ($('.ecran-fin')) return;
    if (quitter && rang === 1) {
      $('.barre-de-partie-quitter')?.click();
      await attendre(500);
      $$('button').find((b) => b.textContent.trim() === 'Quitter' && !b.classList.contains('barre-de-partie-quitter'))?.click();
      await jusque(() => !$('.ecran-jeu'), 'la partie ne se ferme pas');
      return;
    }
    const intercalaire = $('.intercalaire-bouton');
    if (intercalaire && intercalaire.offsetParent) { intercalaire.click(); await attendre(600); continue; }
    const suite = $$('.ecran-jeu *').find((e) => e.children.length === 0 && e.textContent.trim() === 'Touche pour continuer');
    if (suite) {
      // L'écran attend un appui (pointerdown puis pointerup sans bouger) ; une touche du clavier vaut aussi.
      await attendre(400);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await attendre(700);
      continue;
    }
    const vue = $('.vue-de-jeu[data-place="active"]');
    const choix = vue ? $$('.choix-qcu:not([disabled])', vue) : [];
    if (choix.length > 0) {
      await attendre(200);
      const enonce = vue.querySelector('.qcu-enonce-texte').textContent.trim();
      const juste = (plan[rang] ?? 'b') === 'b';
      const cible = choix.find((b) => (b.querySelector('.choix-qcu-texte').textContent === attendus.get(enonce)) === juste);
      attend(cible, `choix introuvable pour ${enonce}`);
      cible.click();
      rang += 1;
      await attendre(1300);
      continue;
    }
    await attendre(100);
  }
  throw new Error('écran de fin jamais atteint');
}

// --- Contrôles ---
const CONTROLES = {
  R1: ['Carte : révélation identique à un niveau normal (verrouillée, puis ouverte)', async () => {
    for (const nom of ['verrou', 'jamais']) {
      preparer(nom);
      ouvrirOnglet('carte');
      await jusque(() => $(`.carte [data-niveau="${REVELATION}"]`), `${nom} : point absent`);
      await attendre(300);
      const point = $(`.carte [data-niveau="${REVELATION}"]`);
      attend(!point.querySelector('svg'), `${nom} : une icône (loupe) sur le point`);
      attend(!point.querySelector('.verrou-grand'), `${nom} : verrou agrandi`);
      if (nom === 'verrou') {
        const normal = $(`.carte [data-niveau="${NORMAL}"]`);
        attend(point.dataset.dessin === 'verrou' && normal.dataset.dessin === 'verrou', `dessins ${point.dataset.dessin} / ${normal.dataset.dessin}`);
        attend(point.querySelector('.point-corps').className === normal.querySelector('.point-corps').className, 'corps différents');
      } else {
        attend(point.dataset.dessin === 'courant', `dessin ${point.dataset.dessin}`);
      }
      const modele = modeleDeLaCarte({ etat: calculerEtatDeLaCarte(chemin, lignes), index });
      attend(modele.mondes.flatMap((m) => m.points).every((p) => p.dessin !== 'verrou-loupe'), 'verrou-loupe dans le modèle');
      // Vue en pile : même chose.
      const pile = modeleDeLaCarte({ etat: calculerEtatDeLaCarte(chemin, lignes), index }).mondes[0].points.find((p) => p.niveau === REVELATION);
      attend(pile.etiquette === null, 'étiquette avant la première partie');
    }
  }],
  R2: ['Fiche d’une révélation jamais jouée', async () => {
    preparer('jamais');
    const f = await ouvrirLaFiche(REVELATION);
    attend(f.querySelector('.fiche-titre')?.textContent === index.niveauxParId.get(REVELATION).Titre, 'titre');
    attend(f.querySelector('.trio-etoiles'), 'trio');
    attend(f.querySelector('.fiche-regle')?.textContent.includes('QCU'), 'étiquette de la mécanique');
    attend(f.querySelector('.fiche-regle')?.textContent.includes(index.niveauxParId.get(REVELATION).Consigne), 'consigne');
    attend(f.querySelector('.fiche-reperes')?.textContent.startsWith('2 questions'), `repères : ${f.querySelector('.fiche-reperes')?.textContent}`);
    attend(boutonDuTexte('Jouer', f), 'bouton Jouer');
    attend(!f.querySelector('.fiche-mention'), 'mention');
    attend(!f.querySelector('.medaillon-revelation, [data-cas="revelation"]'), 'médaillon de révélation');
    attend(!$$('.fiche-zone-medaillon svg', f).some((s) => s.innerHTML.includes('M20 20l-4.5-4.5')), 'loupe');
    attend(TEST ? !!lienNuance() : !lienNuance(), TEST ? 'mode test : lien absent' : '« Revoir la nuance » avant la première partie');
    await toutFermer();
  }],
  R3: ['Partie jouée jusqu’au bout : bouton, feuille, Retour', async () => {
    preparer('jamais');
    await jouerLaRevelation({ plan: 'bfb' });
    await jusque(() => $('.fin-action'), 'bouton « Nouvelle nuance » absent');
    const bouton = $('.fin-action');
    attend(bouton.textContent.trim() === 'Nouvelle nuance' && bouton.querySelector('svg'), 'texte ou icône du bouton');
    attend(!bouton.disabled, 'bouton inactif');
    bouton.focus(); // un clic réel donne le focus au bouton ; un .click() de script non
    bouton.click();
    await jusque(() => feuilleNuance(), 'feuille non ouverte');
    await attendre(500);
    const f = feuilleNuance();
    attend(f.querySelector('.nuance-titre').textContent === 'Nouvelle nuance', 'titre de la feuille');
    const textes = $$('.explication-texte', f).map((e) => e.textContent);
    attend(textes.join('|') === (TEST ? 'Nuance fictive 1|Nuance fictive 2' : 'Nuance fictive 1'), `nuances : ${textes.join('|')}`);
    attend($$('.explication-source', f)[0]?.textContent === 'Référentiel fictif 1, p. 7', 'source');
    attend(!$$('.explication-suite', f).length, '« Touche pour continuer » dans la feuille');
    history.back();
    await jusque(() => !feuilleNuance(), 'Retour ne ferme pas la feuille');
    await attendre(200);
    attend(document.activeElement === $('.fin-action'), `focus sur ${document.activeElement?.className}`);
    await toutFermer();
  }],
  R4: ['Partie quittée avant la fin : pas d’écran de fin, pas de lien', async () => {
    preparer('jamais');
    await jouerLaRevelation({ quitter: true });
    attend(!$('.ecran-fin'), 'écran de fin après « Quitter »');
    await attendre(400);
    await ouvrirLaFiche(REVELATION);
    attend(!lienNuance(), '« Revoir la nuance » après une partie quittée');
    await toutFermer();
  }],
  R5: ['Révélation jouée : « Revoir la nuance » sur la fiche', async () => {
    preparer('jouee');
    const f = await ouvrirLaFiche(REVELATION);
    const lien = lienNuance();
    attend(lien && lien.classList.contains('lien-action'), 'lien absent');
    const boutons = $$('button', f).map((b) => b.textContent.trim());
    const especes = boutons.indexOf('Revoir les fiches espèces');
    attend(especes < 0 || boutons.indexOf('Revoir la nuance') < especes, 'nuance après les fiches espèces');
    attend(boutons.indexOf('Rejouer') < boutons.indexOf('Revoir la nuance'), 'lien avant le bouton');
    lien.click();
    await jusque(() => feuilleNuance() && !$('.fiche-colonne'), 'la fiche ne laisse pas place à la feuille');
    await toutFermer();
  }],
  R6: ['Écran de fin : place du bouton ; niveau normal sans bouton', async () => {
    preparer('jamais');
    await jouerLaRevelation({ plan: 'bb' });
    await jusque(() => $('.fin-action'), 'bouton absent');
    await attendre(4800);
    const colonne = $('.fin-colonne');
    const enfants = [...colonne.children];
    const i = (c) => enfants.findIndex((e) => e.classList.contains(c));
    attend(i('fin-resultat') < i('fin-action') && i('fin-action') < i('fin-actions'), 'ordre score, bouton, Continuer');
    const rb = $('.fin-action').getBoundingClientRect();
    const rc = $('.fin-actions').getBoundingClientRect();
    attend(Math.abs(rb.width - rc.width) <= 1, `largeur ${rb.width} pour ${rc.width}`);
    const visibles = enfants.filter((e) => e.getBoundingClientRect().height > 0);
    for (let a = 0; a < visibles.length; a += 1) for (let b = a + 1; b < visibles.length; b += 1) attend(!chevauche(visibles[a].getBoundingClientRect(), visibles[b].getBoundingClientRect()), `${visibles[a].className} chevauche ${visibles[b].className}`);
    // L'écran qui défile est l'écran enfant ; `.ecran-fin` coupe l'objet décoratif qui dépasse (overflow-x: hidden, lot 207).
    const ecran = $('.ecran-enfant.ecran-de-fin');
    attend(ecran.scrollWidth <= ecran.clientWidth + 1, 'débordement horizontal');
    const rd = $('.fin-action').getBoundingClientRect();
    const re = ecran.getBoundingClientRect();
    attend(rd.left >= re.left - 1 && rd.right <= re.right + 1, 'bouton hors de l’écran');
    await toutFermer();
    // Niveau normal (NIV-0003, QCU) : pas de bouton.
    await jouerLaRevelation({ plan: 'bbbbbb', niveau: 'NIV-0003' });
    await jusque(() => $('.ecran-fin'), 'fin de NIV-0003 non atteinte');
    attend(!$('.fin-action'), 'bouton sur la fin d’un niveau normal');
    await toutFermer();
  }],
  R7: ['Invitation demandée : attend la fermeture de la feuille', async () => {
    preparer('jamais');
    const feuilles = [];
    const service = creerServiceDInvitation({
      etatDeLInstallation: () => ({ installee: false, moyen: 'bouton' }),
      lancerInstallationNative: async () => 'refusee',
    }, { ecouter: (nom, fn) => evenementsDuJeu.addEventListener(nom, fn) });
    const f = creerFin({ ouvrirEcranDeFin: (a) => { const e = ouvrirEcranDeFin({ ...a, dependances: { enregistrerEcranDeFin: service.enregistrerEcranDeFin } }); feuilles.push('fin'); return e; } });
    definirFinDePartie(f.finDePartie);
    evenementsDuJeu.addEventListener('partie-ouverte', () => setTimeout(() => service.demander(), 0), { once: true });
    try {
      await jouerLaRevelation({ plan: 'bb' });
      await jusque(() => $('.fin-action'), 'bouton absent');
      $('.fin-action').click();
      await jusque(() => feuilleNuance(), 'feuille non ouverte');
      await attendre(5000); // la séquence est finie
      attend(!$('.fiche[aria-label="Installe MicroSwipe"]'), 'invitation servie par-dessus la feuille');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await jusque(() => $('.fiche[aria-label="Installe MicroSwipe"]'), 'invitation non servie après la fermeture');
      attend($$('.fiche[aria-label="Installe MicroSwipe"]').length === 1, 'deux invitations');
    } finally {
      definirFinDePartie(finDePartie);
      await toutFermer();
    }
  }],
  R8: ['Mode test : lien sans jouer, deux nuances, bouton, rien d’enregistré', async () => {
    attend(TEST, 'à lancer avec &test=1');
    preparer('jamais');
    const avant = JSON.stringify([...lignes]);
    const base = ouverturesDeBase;
    await ouvrirLaFiche(REVELATION);
    attend(lienNuance(), 'lien absent en mode test');
    lienNuance().click();
    await jusque(() => feuilleNuance(), 'feuille non ouverte');
    await attendre(500);
    attend($$('.explication-texte', feuilleNuance()).length === 2, 'deux nuances attendues');
    await toutFermer();
    await jouerLaRevelation({ plan: 'bb' });
    await jusque(() => $('.fin-action'), 'bouton absent en mode test');
    await toutFermer();
    attend(JSON.stringify([...lignes]) === avant, 'progression changée par une partie de test');
    attend(ouverturesDeBase === base, 'base ouverte');
  }],
  R9: ['Feuille de la nuance dans le cadre', async () => {
    preparer('jouee');
    await ouvrirLaFiche(REVELATION);
    lienNuance().click();
    await jusque(() => feuilleNuance(), 'feuille non ouverte');
    await attendre(600);
    const f = feuilleNuance();
    const corps = f.querySelector('.fiche-corps') ?? f;
    attend(corps.scrollWidth <= corps.clientWidth + 1, 'débordement horizontal');
    const b = $('#boite').getBoundingClientRect();
    for (const e of $$('.nuance-titre, .explication-corps', f)) {
      const r = e.getBoundingClientRect();
      attend(r.left >= b.left - 1 && r.right <= b.right + 1, `${e.className} hors du cadre`);
    }
    const corpsDeNuance = $$('.explication-corps', f);
    attend(corpsDeNuance.length === (TEST ? 2 : 1), `${corpsDeNuance.length} nuances`);
    for (const c of corpsDeNuance) attend(c.querySelector('.explication-source'), 'source sous la nuance');
    for (let a = 0; a + 1 < corpsDeNuance.length; a += 1) attend(!chevauche(corpsDeNuance[a].getBoundingClientRect(), corpsDeNuance[a + 1].getBoundingClientRect()), 'nuances qui se chevauchent');
    if (!params.has('garder')) await toutFermer();
  }],
};

// Chaque contrôle tourne dans une iframe à la taille du cadre (les feuilles se posent sur la page entière) ; ?cadre=1 est la page dans l'iframe.
const resultats = $('#resultats');
const DANS_UN_CADRE = params.get('cadre') === '1';
if (DANS_UN_CADRE) document.body.classList.add('cadre');
const PASSES = ['reduit', 'test'].filter((p) => params.has(p)).map((p) => `&${p}=${encodeURIComponent(params.get(p))}`).join('');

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

async function lancerUn(cle, taille, garder, passes = PASSES) {
  const [l, h] = taille.split('x').map(Number);
  const li = document.createElement('li');
  li.textContent = `${cle} — ${CONTROLES[cle][0]} (${taille}${passes})`;
  resultats.append(li);
  const cadre = document.createElement('iframe');
  cadre.style.cssText = `width:${l}px;height:${h}px;border:0;background:#fff`;
  $('#boite').replaceChildren(cadre);
  $('#boite').style.width = `${l}px`;
  $('#boite').style.height = `${h}px`;
  await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.src = `revelation.html?cadre=1&seulement=${cle}&taille=${taille}${passes}`; });
  for (let t = 0; t < 90000 && !cadre.contentWindow.resultatDuControle; t += 100) await attendre(100);
  const resultat = cadre.contentWindow.resultatDuControle ?? { ok: false, message: 'délai dépassé' };
  li.className = resultat.ok ? 'ok' : 'ko';
  if (!resultat.ok) li.textContent += ` : ${resultat.message}`;
  if (!garder) cadre.remove();
}
const LOGIQUE = new Set(['R3', 'R4', 'R5', 'R7', 'R8']);
// R8 se joue toujours en mode test ; R9 aussi avec deux nuances.
const AVEC_TEST = { R8: ['&test=1'], R9: ['', '&test=1'] };
async function lancerTout(seulement = null, tailleDonnee = null) {
  resultats.replaceChildren();
  const liste = [];
  for (const cle of Object.keys(CONTROLES)) {
    if (seulement && cle !== seulement) continue;
    for (const t of tailleDonnee ? [tailleDonnee] : LOGIQUE.has(cle) ? ['390x844'] : TAILLES) {
      for (const p of params.has('test') ? [PASSES] : AVEC_TEST[cle] ?? ['']) liste.push([cle, t, p]);
    }
  }
  for (const [i, [cle, t, p]] of liste.entries()) await lancerUn(cle, t, i === liste.length - 1, p);
  const ko = resultats.querySelectorAll('li.ko').length;
  $('#resume').textContent = `${resultats.querySelectorAll('li.ok').length} réussis, ${ko} échec(s)`;
  document.title = ko === 0 ? 'OK révélation' : 'KO révélation';
}
window.controles = { CONTROLES, preparer };
if (DANS_UN_CADRE && !params.has('seulement')) {
  preparer(params.get('etat') ?? 'jamais');
} else if (DANS_UN_CADRE) {
  jouerDansLeCadre(params.get('seulement')).then((r) => { window.resultatDuControle = r; document.title = r.ok ? 'OK' : `KO ${r.message}`; });
} else {
  for (const c of Object.keys(CONTROLES)) $('#choix').append(new Option(c, c));
  for (const t of TAILLES) $('#taille').append(new Option(t, t, false, t === '390x844'));
  $('#lancer').addEventListener('click', () => lancerTout($('#choix').value, $('#taille').value));
  $('#tout').addEventListener('click', () => lancerTout());
  if (params.has('seulement') || params.get('auto') === '1') lancerTout(params.get('seulement'), params.get('taille'));
  else preparer(params.get('etat') ?? 'jamais');
}
