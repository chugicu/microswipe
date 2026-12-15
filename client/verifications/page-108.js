// Page de vérification du lot 108 (réservée à l'auteur, à retirer à la recette, lot 319) : fait les mesures M1 à M9 dans le contexte où elle est ouverte.
import { ouvrirBase } from '../stockage/base-locale.js';
import { estInstallee, moyenDInstallation } from '../coquille/regles.js';
import { etatDeLInstallation } from '../coquille/installation.js';
import { VERSION_CLIENT } from '../version.js';
import { creerMarqueur, comparerMarqueurs, resumerMesures } from './regles.js';
import { creerDepotIndexedDB } from '../progression/depot-indexeddb.js';
import { compteCourant } from '../compte/session.js';

const NOM_ESSAI = 'microbio-essai-108'; // jamais « microbio »
const MIGRATIONS_ESSAI = [
  { version: 1, lot: '108', description: 'Essai : marqueurs', etapes: [{ etape: 'creerMagasin', magasin: 'marqueurs', cle: 'cle' }] },
];
const mesures = {};
const CSS = `
.v108{font-family:var(--police-texte);color:var(--texte);background:var(--fond);padding:16px;max-width:520px;margin:0 auto;height:100%;overflow-y:auto;box-sizing:border-box}
.v108 h1{font-family:var(--police-titre);font-size:var(--texte-titre-2)}
.v108 section{background:var(--surface);border:1px solid var(--bordure);border-radius:var(--rayon-2);padding:12px;margin:12px 0}
.v108 h2{font-size:var(--texte-corps);margin:0 0 8px}
.v108 p,.v108 pre,.v108 label{font-size:var(--texte-petit);margin:6px 0;white-space:pre-wrap;word-break:break-word}
.v108 button{margin:4px 4px 4px 0;min-height:44px}
.v108 input,.v108 textarea{font:inherit;width:100%;box-sizing:border-box}
`;

function el(nom, texte, classe) {
  const e = document.createElement(nom);
  if (texte !== undefined) e.textContent = texte;
  if (classe) e.className = classe;
  return e;
}
const absente = 'fonction absente';
const erreurDe = (e) => e?.code || e?.name || 'erreur';

export function afficherLaPageDeVerification(conteneur) {
  conteneur.replaceChildren();
  const style = el('style', CSS);
  const racine = el('div', undefined, 'v108');
  const installee = etatDeLInstallation().installee;
  const contexte = `${installee ? 'appli installée' : 'navigateur'} · ${navigator.userAgent}`;
  racine.append(style, el('h1', 'Vérifications du lot 108'), el('p', contexte));

  // Une section : titre, zone de résultat, boutons ; `noter(texte)` enregistre le résultat de la mesure.
  function section(id, titre, consigne) {
    const s = el('section');
    const sortie = el('pre');
    s.append(el('h2', `${id} — ${titre}`));
    if (consigne) s.append(el('p', consigne));
    s.append(sortie);
    racine.append(s);
    const parties = [];
    return {
      s,
      noter(partie, texte) { parties[partie] = texte; mesures[id] = parties.filter(Boolean).join(' ; '); sortie.textContent = mesures[id]; },
      bouton(libelle, action) {
        const b = el('button', libelle, 'bouton-secondaire');
        b.addEventListener('click', () => Promise.resolve().then(action).catch((e) => { sortie.textContent = `erreur : ${erreurDe(e)}`; }));
        s.append(b);
      },
      champ(libelle) {
        const l = el('label', libelle);
        const i = el('input');
        i.setAttribute('autocapitalize', 'off');
        l.append(i);
        s.append(l);
        return i;
      },
    };
  }

  // M1
  const m1 = section('M1', 'Partage du stockage', 'Écris dans un contexte, note le code, puis lis dans l\'autre en le saisissant.');
  const ou = installee ? 'installée' : 'navigateur';
  let marqueurEcrit = null;
  const champCode = m1.champ('Code écrit dans l\'autre contexte (facultatif)');
  const surBase = async (travail) => {
    const base = await ouvrirBase({ nom: NOM_ESSAI, migrations: MIGRATIONS_ESSAI });
    try { return await travail(base); } finally { await base.fermer(); }
  };
  m1.bouton('Écrire un marqueur', async () => {
    const octets = crypto.getRandomValues(new Uint8Array(6));
    marqueurEcrit = creerMarqueur(octets, new Date().toISOString());
    await surBase((b) => b.ecrire('marqueurs', { cle: 'dernier', ...marqueurEcrit }));
    m1.noter(0, `écrit dans ${ou} : ${marqueurEcrit.code}`);
  });
  m1.bouton('Lire le marqueur', async () => {
    const lu = await surBase((b) => b.lire('marqueurs', 'dernier'));
    const attendu = champCode.value.trim() ? { code: champCode.value.trim() } : marqueurEcrit;
    const verdict = attendu ? comparerMarqueurs(attendu, lu) : 'non comparé';
    m1.noter(1, `lu dans ${ou} : ${lu ? lu.code : 'aucun'} → ${verdict}`);
  });

  // M2
  const m2 = section('M2', 'Vibration');
  m2.noter(0, `vibrate dans navigator : ${'vibrate' in navigator ? 'oui' : absente}`);
  m2.bouton('Vibrer', () => m2.noter(1, `valeur rendue : ${'vibrate' in navigator ? navigator.vibrate(200) : absente}`));
  m2.bouton('J\'ai senti la vibration', () => m2.noter(2, 'ressenti : oui'));
  m2.bouton('Rien senti', () => m2.noter(2, 'ressenti : non'));

  // M3
  const m3 = section('M3', 'Stockage persistant');
  const stockage = navigator.storage;
  const persisted = async () => (stockage?.persisted ? String(await stockage.persisted()) : absente);
  m3.bouton('Lire l\'état', async () => m3.noter(0, `avant : ${await persisted()}`));
  m3.bouton('Demander', async () => {
    const reponse = stockage?.persist ? String(await stockage.persist()) : absente;
    m3.noter(1, `demande : ${reponse}`);
    m3.noter(2, `après : ${await persisted()}`);
  });
  m3.bouton('Fenêtre apparue : oui', () => m3.noter(3, 'fenêtre : oui'));
  m3.bouton('Fenêtre apparue : non', () => m3.noter(3, 'fenêtre : non'));

  // M4
  const m4 = section('M4', 'Place');
  const mo = (n) => `${Math.round(n / 1048576)} Mo`;
  m4.bouton('Mesurer', async () => {
    if (!stockage?.estimate) return m4.noter(0, absente);
    const { quota, usage } = await stockage.estimate();
    m4.noter(0, `quota ${mo(quota)}, usage ${mo(usage)}`);
  });

  // M5
  const m5 = section('M5', 'Installation');
  m5.bouton('Lire', () => {
    const etat = etatDeLInstallation();
    const brut = estInstallee({ affichageAutonome: matchMedia('(display-mode: standalone)').matches, standaloneIos: navigator.standalone === true });
    const moyen = moyenDInstallation({ agentUtilisateur: navigator.userAgent, pointsDeContact: navigator.maxTouchPoints, invitationNative: false });
    m5.noter(0, `installée ${etat.installee} (calcul direct ${brut}), moyen ${etat.moyen} (sans invitation native : ${moyen})`);
  });
  m5.bouton('Valeurs justes', () => m5.noter(1, 'auteur : justes'));
  m5.bouton('Valeurs fausses', () => m5.noter(1, 'auteur : fausses'));

  // M6
  const m6 = section('M6', 'Hors ligne', 'Mode avion, ferme l\'appli installée, rouvre-la (sans cette page).');
  m6.bouton('La coquille s\'ouvre', () => m6.noter(0, 'oui'));
  m6.bouton('Elle ne s\'ouvre pas', () => m6.noter(0, 'non'));

  // M7
  const m7 = section('M7', 'Portrait', 'Tourne le téléphone, dans ce contexte.');
  m7.bouton('L\'écran pivote', () => m7.noter(0, `${ou} : pivote`));
  m7.bouton('Il reste en portrait', () => m7.noter(0, `${ou} : reste en portrait`));
  m7.bouton('Colonne centrée', () => m7.noter(1, 'colonne centrée : oui'));
  m7.bouton('Colonne non centrée', () => m7.noter(1, 'colonne centrée : non'));

  // M8
  const m8 = section('M8', 'Authentification par le téléphone');
  m8.bouton('Mesurer', async () => {
    if (!('PublicKeyCredential' in window)) return m8.noter(0, `PublicKeyCredential : ${absente}`);
    const f = PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable;
    m8.noter(0, `PublicKeyCredential : oui ; disponible : ${f ? await f.call(PublicKeyCredential) : absente}`);
  });

  // M9
  const m9 = section('M9', 'Version');
  m9.bouton('Lire', () => {
    const sw = navigator.serviceWorker;
    // Le nom du cache réel n'est pas lisible ici (l'API de cache est réservée à sw.js) : le nom attendu est déduit.
    m9.noter(0, `VERSION_CLIENT ${VERSION_CLIENT} ; cache attendu (déduit) microbio-coquille-v${VERSION_CLIENT} ; service worker : ${sw ? (sw.controller ? `en service (${sw.controller.state})` : 'aucun contrôle') : absente}`);
  });

  // Progression (lot 208 § 6.10) : voir et effacer les lignes de ce téléphone ; ne touche que le magasin `progression`.
  const p208 = section('P208', 'Progression (lot 208)');
  p208.bouton('Voir les lignes', async () => {
    // Sans session (la page s'ouvre aussi sans compte) : aucune ligne à voir.
    const lignes = compteCourant() === null ? [] : await creerDepotIndexedDB().lireLignes(compteCourant());
    if (lignes.length === 0) return p208.noter(0, 'aucune ligne');
    const texte = lignes.map((l) => `${l.niveau} · ${l.etoiles} étoile(s) · ${Math.round(l.meilleurScore * 100)} % · ${l.tentatives} tentative(s) · ${l.reussites} réussite(s)`);
    p208.noter(0, `${texte.join('\n')}\ntotal des tentatives : ${lignes.reduce((n, l) => n + l.tentatives, 0)}`);
  });
  p208.bouton('Effacer la progression', async () => {
    if (!window.confirm('Effacer toute la progression de ce compte sur ce téléphone ?')) return;
    if (compteCourant() !== null) await creerDepotIndexedDB().effacerLignes(compteCourant());
    p208.noter(0, 'Progression effacée. Recharge l\'appli.');
  });

  // Compte rendu et nettoyage
  const fin = el('section');
  const rendu = el('textarea');
  rendu.rows = 12;
  rendu.readOnly = true;
  rendu.hidden = true;
  const compte = () => `${contexte}\n${resumerMesures(mesures)}`;
  const copier = el('button', 'Copier le compte rendu', 'bouton-principal');
  copier.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(compte());
      rendu.hidden = true;
      copier.textContent = 'Copié';
    } catch {
      rendu.value = compte();
      rendu.hidden = false;
      rendu.select();
    }
  });
  const effacer = el('button', 'Effacer la base d\'essai', 'bouton-secondaire');
  const etatEffacer = el('p');
  effacer.addEventListener('click', () => {
    const requete = globalThis.indexedDB.deleteDatabase(NOM_ESSAI);
    requete.onsuccess = () => { etatEffacer.textContent = `${NOM_ESSAI} effacée`; };
    requete.onerror = () => { etatEffacer.textContent = 'échec de la suppression'; };
    requete.onblocked = () => { etatEffacer.textContent = 'suppression bloquée : ferme les autres onglets'; };
  });
  fin.append(copier, effacer, etatEffacer, rendu);
  racine.append(fin);
  conteneur.append(racine);
}
