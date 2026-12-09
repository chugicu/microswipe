// Page de vérification du lot 208 (contrôles P1 à P9) : la vraie carte sur une vraie progression, dépôt en mémoire et émetteur d'essai, paquet « internes » fictif. ?seulement=P4 pour un seul contrôle.
import { gelerEnProfondeur } from '../../client/contenu/regles.js';
import { paquetInternesFictif } from '../../client/donnees-fictives/paquets-fictifs.js';
import { creerCarte } from '../../client/carte/carte.js';
import { creerEmetteur } from '../../client/jeu/moteur/evenements.js';
import { indexerPaquet } from '../../client/jeu/moteur/lecture.js';
import { registreDesMecaniques } from '../../client/jeu/ecran/mecaniques.js';
import { creerProgression, preparerPourLeChemin } from '../../client/progression/suivi.js';
import { creerDepotIndexedDB } from '../../client/progression/depot-indexeddb.js';
import '../../client/jeu/swipe/swipe.js';
import '../../client/jeu/qcu/qcu.js';
import '../../client/jeu/qcm/qcm.js';
import '../../client/jeu/tri/tri.js';
import { ouvrirBase } from '../../client/stockage/base-locale.js';
import { MIGRATIONS } from '../../client/stockage/migrations.js';

const cadre = document.getElementById('cadre');
const attendre = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));
const paquet = (modifier = () => {}) => { const p = paquetInternesFictif(); modifier(p); return indexerPaquet(gelerEnProfondeur(p)); };
let partieN = 0;
const fin = (niveau, { score = 1, etoiles = 1, reussi = true, modeTest = false, type = 'normal' } = {}) => {
  partieN += 1;
  return { partie: `p${String(partieN).padStart(9, '0')}`, mode: 'campagne', niveau, type, questionsDeLaPartie: 3, score, etoiles, reussi, modeTest, resultats: [] };
};

async function monter({ index = paquet(), depot = null } = {}) {
  cadre.replaceChildren();
  const emetteur = creerEmetteur();
  const registre = registreDesMecaniques();
  let indexCourant = index;
  const ecouteurs = new Set();
  const lignes = [];
  const depotMemoire = depot ?? {
    lireLignes: async () => lignes.map((l) => ({ ...l })),
    ecrireLigne: async (l) => { const i = lignes.findIndex((x) => x.niveau === l.niveau); if (i >= 0) lignes[i] = { ...l }; else lignes.push({ ...l }); },
  };
  const progression = creerProgression({
    depot: depotMemoire, emetteur, lireIndex: () => indexCourant,
    ecouterIndex: (fn) => { ecouteurs.add(fn); return () => ecouteurs.delete(fn); },
    preparer: (i, id) => preparerPourLeChemin(i, id, registre),
    etatDeLInstallation: () => ({ installee: true, moyen: 'aucun' }),
  });
  await progression.pret;
  const annonces = [];
  const carte = creerCarte(cadre, { source: progression.source, annoncer: (t) => annonces.push(t) });
  carte.redessiner?.();
  await attendre(80);
  const jouer = async (...fins) => { for (const f of fins) emetteur.emettreFinDePartie(f); await attendre(60); };
  const changerIndex = async (nouveau) => { indexCourant = nouveau; ecouteurs.forEach((fn) => fn()); await attendre(60); };
  return { progression, carte, jouer, changerIndex, annonces, lignes, emetteur };
}

const etat = (m) => m.progression.etatDeLaCarte();
const noeud = (m, id) => etat(m).mondes.flatMap((x) => [...x.niveaux, ...(x.boss ? [x.boss] : [])]).find((n) => n.niveau === id);
const affiche = (m) => m.carte.modele().mondes.map((x) => ({ monde: x.monde, ouvert: x.ouvert, points: x.points.map((p) => `${p.niveau}:${p.etat}`) }));
const attend = (cond, message) => { if (!cond) throw new Error(message); };
const trois = ['NIV-0001', 'NIV-0002', 'NIV-0003'];

const CONTROLES = {
  P1: ['Premier lancement', async () => {
    const m = await monter();
    attend(etat(m).niveauCourant === 'NIV-0001', 'niveau courant');
    attend(noeud(m, 'NIV-0002').etat === 'verrouille', 'NIV-0002 verrouillé');
    attend(etat(m).mondes[1].ouvert === false, 'monde 2 fermé');
    attend(etat(m).totalEtoiles === 0, 'total');
    const bouton = cadre.querySelector('[data-niveau="NIV-0002"]');
    attend(bouton, 'bouton NIV-0002');
    bouton.click(); await attendre();
    attend(m.annonces.at(-1) === 'Réussis le niveau précédent', `annonce : ${m.annonces.at(-1)}`);
  }],
  P2: ['Un niveau réussi ouvre le suivant', async () => {
    const m = await monter();
    await m.jouer(fin('NIV-0001', { etoiles: 1 }));
    attend(noeud(m, 'NIV-0002').etat === 'ouvert' && etat(m).niveauCourant === 'NIV-0002', 'suivant ouvert');
    attend(etat(m).totalEtoiles === 1, 'total 1');
    attend(cadre.textContent.includes('★ 1 / 9'), 'pastille du monde');
  }],
  P3: ['Boss : étoiles', async () => {
    const m = await monter();
    await m.jouer(...trois.map((id) => fin(id, { etoiles: 1 })));
    attend(noeud(m, 'NIV-0004').etat === 'verrouille' && noeud(m, 'NIV-0004').raisons.join() === 'etoiles', 'boss verrouillé par les étoiles');
    attend(cadre.textContent.includes('★ 3 / 6'), 'pastille du boss');
    await m.jouer(...trois.map((id) => fin(id, { etoiles: 2 })));
    attend(noeud(m, 'NIV-0004').etat === 'ouvert' && etat(m).niveauCourant === 'NIV-0004', 'boss ouvert');
  }],
  P4: ['Boss réussi : monde suivant, carte posée dessus', async () => {
    const m = await monter();
    await m.jouer(...trois.map((id) => fin(id, { etoiles: 2 })));
    await m.jouer(fin('NIV-0004', { reussi: false, score: 0.5, etoiles: 0, type: 'boss' }));
    attend(etat(m).mondes[1].ouvert === false, 'monde 2 toujours fermé');
    attend(m.carte.modele().mondeAOuvrir === 'MON-01', 'carte inchangée');
    await m.jouer(fin('NIV-0004', { etoiles: 0, type: 'boss' }));
    attend(etat(m).mondes[1].ouvert === true && etat(m).niveauCourant === 'NIV-0005', 'monde 2 ouvert');
    attend(m.carte.modele().mondeAOuvrir === 'MON-02', 'la carte vise le monde 2');
    attend(m.progression.deblocageDe(`p${String(partieN).padStart(9, '0')}`) === 'monde', 'déblocage monde');
  }],
  P5: ['Monde maîtrisé', async () => {
    const m = await monter();
    await m.jouer(...trois.map((id) => fin(id, { etoiles: 3 })), fin('NIV-0004', { etoiles: 0, type: 'boss' }));
    attend(etat(m).mondes[0].maitrise === true, 'maîtrisé');
    attend(cadre.textContent.includes('Maîtrisé') && cadre.textContent.includes('maîtrisé'), 'textes de maîtrise');
  }],
  P6: ['Niveau sans question : sauté', async () => {
    const m = await monter({ index: paquet((p) => { p.composition = p.composition.filter((c) => c.Niveau !== 'NIV-0002'); }) });
    attend(noeud(m, 'NIV-0002').jouable === false, 'NIV-0002 non jouable');
    await m.jouer(fin('NIV-0001'));
    attend(noeud(m, 'NIV-0003').etat === 'ouvert', 'NIV-0003 ouvert');
    cadre.querySelector('[data-niveau="NIV-0002"]').click(); await attendre();
    attend(m.annonces.at(-1) === "Ce niveau n'est pas encore prêt.", `annonce : ${m.annonces.at(-1)}`);
  }],
  P7: ['Monde invisible : sauté, puis revenu', async () => {
    const sans = paquet((p) => { p.mondes = p.mondes.filter((x) => x.ID !== 'MON-02'); });
    const m = await monter({ index: sans });
    await m.jouer(...trois.map((id) => fin(id, { etoiles: 2 })), fin('NIV-0004', { etoiles: 0, type: 'boss' }));
    attend(etat(m).mondes.map((x) => x.monde).join() === 'MON-01,MON-04', 'chemin sans MON-02');
    attend(etat(m).mondes[1].ouvert === true, 'MON-04 ouvert');
    await m.changerIndex(paquet());
    attend(etat(m).mondes.map((x) => x.monde).join() === 'MON-01,MON-02,MON-04', 'MON-02 revenu');
  }],
  P8: ['Mode test : rien', async () => {
    const m = await monter();
    await m.jouer(fin('NIV-0001', { modeTest: true }));
    attend(noeud(m, 'NIV-0002').etat === 'verrouille' && m.lignes.length === 0, 'carte et dépôt inchangés');
  }],
  P9: ['Dépôt IndexedDB réel (base d\'essai)', async () => {
    const nom = 'microbio-essai-208';
    globalThis.indexedDB.deleteDatabase(nom);
    const base = await ouvrirBase({ nom, migrations: MIGRATIONS });
    const depot = creerDepotIndexedDB({ obtenirBase: async () => base });
    const m = await monter({ depot });
    await m.jouer(fin('NIV-0001'), fin('NIV-0002'));
    await attendre(100);
    const m2 = await monter({ depot });
    attend(noeud(m2, 'NIV-0003').etat === 'ouvert' && noeud(m2, 'NIV-0001').etat === 'reussi', 'même carte après relecture');
    await base.fermer();
    await new Promise((resolve) => { const r = globalThis.indexedDB.deleteDatabase(nom); r.onsuccess = r.onerror = r.onblocked = resolve; });
  }],
};

const params = new URLSearchParams(location.search);
const choix = document.getElementById('choix');
for (const [id, [titre]] of Object.entries(CONTROLES)) choix.append(new Option(`${id} — ${titre}`, id));
const resultats = document.getElementById('resultats');

async function lancer(id) {
  const li = document.createElement('li');
  try {
    await CONTROLES[id][1]();
    li.className = 'ok';
    li.textContent = `${id} — ${CONTROLES[id][0]}`;
  } catch (erreur) {
    li.className = 'ko';
    li.textContent = `${id} — ${CONTROLES[id][0]} : ${erreur.message}`;
  }
  resultats.append(li);
  return li.className === 'ok';
}

async function tout(ids) {
  resultats.replaceChildren();
  let bons = 0;
  for (const id of ids) if (await lancer(id)) bons += 1;
  document.getElementById('resume').textContent = `${bons} / ${ids.length}`;
}

document.getElementById('lancer').addEventListener('click', () => tout([choix.value]));
document.getElementById('tout').addEventListener('click', () => tout(Object.keys(CONTROLES)));
const taille = /^(\d+)x(\d+)$/.exec(params.get('taille') || '');
if (taille) { cadre.style.width = `${taille[1]}px`; cadre.style.height = `${taille[2]}px`; }
if (params.get('seulement')) tout([params.get('seulement')]);
