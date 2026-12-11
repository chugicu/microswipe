// Page de vérification du lot 106 (contrôles 21 à 26) : la navigation montée avec des doublures de l'installation et un accueil déjà terminé.
import { installerMatieres } from '../../client/design/matieres.js';
import { afficherLaNavigation } from '../../client/navigation/demarrage.js';
import { ouvrirOnglet, ongletCourant, ajouterEntree, retirerEntree, ouvrirEcranEnfant } from '../../client/navigation/routeur.js';
import { barresVisibles, definirTotalEtoiles, evenements as evenementsDesBarres } from '../../client/navigation/barres.js';
import { ajouterLigneProfil, rafraichirProfil } from '../../client/ecrans/profil.js';
import { pileDeRetour } from '../../client/design/retour.js';

installerMatieres();

// --- Doublures de l'installation ---
const etat = { installee: false, moyen: 'bouton' };
const evenementsDInstallation = new EventTarget();
let installations = 0;
const changerEtat = (nom) => {
  if (nom === 'installee') Object.assign(etat, { installee: true, moyen: 'bouton' });
  else Object.assign(etat, { installee: false, moyen: nom });
  evenementsDInstallation.dispatchEvent(new Event('installation-changee'));
};
for (const b of document.querySelectorAll('[data-etat]')) b.addEventListener('click', () => changerEtat(b.dataset.etat));
document.getElementById('replier').addEventListener('click', () => document.getElementById('panneau').classList.toggle('replie'));

// Le moment où les bandeaux se cachent d'eux-mêmes, pour le contrôle 23.
const debut = performance.now();
const visiblesAuDebut = [];
let cacheesA = null;
evenementsDesBarres.addEventListener('barres-change', (e) => { if (!e.detail.visibles && cacheesA === null) cacheesA = performance.now() - debut; });

afficherLaNavigation(document.getElementById('appli'), {
  etatDeLInstallation: () => ({ ...etat }),
  lancerInstallationNative: async () => { installations += 1; return 'refusee'; },
  evenementsDInstallation,
  accueilTermine: Promise.resolve(),
});
queueMicrotask(() => queueMicrotask(() => visiblesAuDebut.push(barresVisibles(), document.querySelector('.barre-haut')?.isConnected)));

// --- Outils ---
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const attendre = (condition, delai = 1500) => new Promise((resolve, reject) => {
  const t = performance.now();
  (function boucle() {
    if (condition()) resolve();
    else if (performance.now() - t > delai) reject(new Error('délai dépassé'));
    else setTimeout(boucle, 20);
  }());
});
const verifier = (c, m) => { if (!c) throw new Error(m); };
const entrees = () => [...document.querySelectorAll('.navigation .onglet')];
const entree = (id) => document.querySelector(`.navigation .onglet[data-onglet="${id}"]`);
const ecran = (id) => document.querySelector(`.ecran-onglet[data-onglet="${id}"]`);
const visible = (el) => el && !el.classList.contains('ecran-cache');
const retour = async () => { history.back(); await pause(150); };
const lames = () => [...document.querySelectorAll('.ecran-onglet[data-onglet="profil"] .colonne-lames > *')];
const versLaCarte = async () => { if (ongletCourant() !== 'carte') entree('carte').click(); await pause(50); };

// Le 23 passe en premier : il observe les bandeaux avant toute action (après une action, ils ne se cachent plus d'eux-mêmes).
const CONTROLES = [
  [23, 'bandeaux sur la carte : ouverture, toucher, focus, étoiles', async () => {
    verifier(visiblesAuDebut[0] === true && visiblesAuDebut[1] === true, 'visibles à l’ouverture');
    await attendre(() => cacheesA !== null, 4000);
    verifier(cacheesA >= 2450 && cacheesA < 3000, `cachées à ${Math.round(cacheesA)} ms`);
    verifier(!barresVisibles(), 'masquées');
    ecran('carte').click();
    verifier(barresVisibles(), 'un toucher les montre');
    ecran('carte').click();
    verifier(!barresVisibles(), 'un second les cache');
    entree('profil').focus();
    // Page pilotée sans le focus de la fenêtre : le navigateur ne lance pas focusin, on le lance comme lui.
    if (!document.hasFocus()) entree('profil').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    verifier(barresVisibles(), 'le focus les montre');
    entree('profil').blur();
    definirTotalEtoiles(7);
    const pastille = document.querySelector('.pastille-etoiles');
    verifier(!pastille.hidden && pastille.textContent === '7' && pastille.getAttribute('aria-label') === '7 étoiles', 'pastille « 7 » sur la carte');
    entree('profil').click();
    await pause(30);
    verifier(document.querySelector('.pastille-etoiles').hidden, 'absente sur Profil');
    await versLaCarte();
    verifier(barresVisibles(), 'visibles au retour sur la carte');
    definirTotalEtoiles(null);
  }],
  [21, 'quatre entrées, page courante, titre de Profil', async () => {
    verifier(entrees().length === 4, `${entrees().length} entrées`);
    verifier(entree('carte').getAttribute('aria-current') === 'page', 'Carte courante');
    entree('profil').click();
    await pause(50);
    verifier(entree('profil').getAttribute('aria-current') === 'page' && !entree('carte').hasAttribute('aria-current'), 'Profil courant');
    verifier(visible(ecran('profil')) && !visible(ecran('carte')), 'écran Profil visible');
    verifier(document.querySelector('.barre-surtitre').textContent === 'MicroSwipe' && document.querySelector('.barre-titre').textContent === 'Profil', 'titre');
    verifier(document.querySelector('.pastille-etoiles').hidden, 'pas de pastille');
    await versLaCarte();
  }],
  [22, 'Carte → Profil → Modes, puis Retour → Carte', async () => {
    entree('profil').click();
    await pause(30);
    entree('modes').click();
    await pause(30);
    verifier(pileDeRetour().nombre() === 1, `${pileDeRetour().nombre()} entrées dans la pile`);
    await retour();
    verifier(ongletCourant() === 'carte' && visible(ecran('carte')), 'retour à la carte');
    verifier(pileDeRetour().nombre() === 0, 'pile vide');
  }],
  [24, 'Profil : ligne d’installation, invitation, ordre des lignes', async () => {
    changerEtat('bouton');
    entree('profil').click();
    await pause(30);
    let premiere = lames()[0];
    verifier(premiere && premiere.dataset.ligne === 'installation' && premiere.tagName === 'BUTTON', 'ligne d’installation en tête');
    premiere.click();
    const carte = document.querySelector('.carte-invitation');
    verifier(carte && carte.querySelector('.bouton-principal')?.textContent === 'Installer', 'carte avec « Installer »');
    verifier(document.activeElement === carte.querySelector('h2'), 'titre focalisé');
    carte.querySelector('.lien-action').click();
    premiere = lames()[0];
    verifier(premiere.dataset.ligne === 'installation' && document.activeElement === premiere, 'Plus tard : la ligne revient, focalisée');
    changerEtat('consignes');
    lames()[0].click();
    const consignes = document.querySelector('.carte-invitation');
    const etapes = consignes.querySelector('.carte-invitation-etapes');
    verifier(etapes.getAttribute('aria-hidden') === 'true' && etapes.querySelectorAll('.etiquette-encre').length === 2, 'deux étapes décoratives');
    verifier(consignes.querySelector('.carte-invitation-consignes').textContent.length > 0, 'texte des consignes');
    consignes.querySelector('.lien-action').click();
    changerEtat('installee');
    verifier(!lames().some((l) => l.dataset.ligne === 'installation'), 'installée : pas de ligne');
    changerEtat('bouton');
    ajouterLigneProfil({ id: 'essai-30', ordre: 30, lire: () => ({ icone: 'elo', texte: 'Ligne d’essai 30' }) });
    ajouterLigneProfil({ id: 'essai-20', ordre: 20, lire: () => ({ icone: 'envoi', texte: 'Ligne d’essai 20' }) });
    ajouterLigneProfil({ id: 'essai-vide', ordre: 25, lire: () => null });
    rafraichirProfil();
    verifier(lames().map((l) => l.dataset.ligne).join(',') === 'installation,essai-20,essai-30', lames().map((l) => l.dataset.ligne).join(','));
    let doublon = null;
    try { ajouterLigneProfil({ id: 'essai-20', ordre: 40, lire: () => null }); } catch (e) { doublon = e.code; }
    verifier(doublon === 'ligne_en_double', 'ligne_en_double');
    await versLaCarte();
  }],
  [25, 'entrée ajoutée puis retirée', async () => {
    ajouterEntree({ id: 'essai', libelle: 'Essai', icone: 'chevron', fabrique: (c) => { c.textContent = 'Écran d’essai'; } });
    verifier(entrees().length === 5, 'cinq entrées');
    retirerEntree('essai');
    verifier(entrees().length === 4, 'quatre entrées');
    let code = null;
    try { retirerEntree('profil'); } catch (e) { code = e.code; }
    verifier(code === 'onglet_de_base', 'onglet_de_base');
  }],
  [26, 'écran enfant : bandeaux retirés, Retour, « garder »', async () => {
    const ouvreur = entree('modes');
    ouvreur.focus();
    const contenu = document.createElement('p');
    contenu.textContent = 'Écran enfant d’essai';
    const e = ouvrirEcranEnfant({ libelle: 'Écran d’essai', contenu });
    verifier(!document.querySelector('.barre-haut')?.isConnected && !document.querySelector('.navigation')?.isConnected, 'bandeaux retirés');
    verifier(e.element.contains(document.activeElement), 'focus dans l’écran');
    await retour();
    await attendre(() => !e.element.isConnected);
    verifier(document.querySelector('.barre-haut').isConnected && document.querySelector('.navigation').isConnected, 'bandeaux revenus');
    verifier(document.activeElement === entree('modes'), 'focus rendu');
    let appels = 0;
    const g = ouvrirEcranEnfant({ libelle: 'Garde', surRetour: () => { appels += 1; return 'garder'; } });
    await retour();
    verifier(appels === 1 && g.element.isConnected, 'garder : l’écran reste');
    g.fermer();
    await attendre(() => !g.element.isConnected);
    verifier(pileDeRetour().nombre() === 0, 'pile vide');
  }],
];

// ?seulement=26 (lot 212) : ce contrôle seul, lancé à l'ouverture.
const seulement = new URLSearchParams(location.search).get('seulement');
async function lancer() {
  const resultats = document.getElementById('resultats');
  resultats.replaceChildren();
  let reussis = 0;
  const choisis = CONTROLES.filter(([numero]) => !seulement || String(numero) === seulement);
  for (const [numero, titre, executer] of choisis) {
    const li = document.createElement('li');
    resultats.append(li);
    try {
      await executer();
      li.className = 'ok';
      li.textContent = `${numero}. ${titre} : réussi`;
      reussis += 1;
    } catch (erreur) {
      li.className = 'ko';
      li.textContent = `${numero}. ${titre} : échoué (${erreur.message})`;
    }
  }
  document.getElementById('resume').textContent = `${reussis} contrôles réussis sur ${choisis.length}`;
  document.title = `${reussis}/${choisis.length}`;
}
document.getElementById('lancer').addEventListener('click', lancer);
// Lancé à l'ouverture : la navigation se dessine après l'accueil, on attend ses quatre entrées.
if (seulement) attendre(() => entrees().length === 4, 3000).then(lancer, lancer);
