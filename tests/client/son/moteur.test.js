// Tests 9 à 12 du lot 713 : moteur et écoute, avec une horloge et un audio fictifs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../../../client/son/catalogue.js';
import { creerChargeur } from '../../../client/son/chargeur.js';
import { creerEcoute } from '../../../client/son/ecoute.js';
import { creerMoteur, debutAudible } from '../../../client/son/moteur.js';
import { creerReglagesDuSon } from '../../../client/son/reglages.js';

const DUREE = THEMES['monde-01'].sections['fond-A']; // toutes les sections de ce morceau durent autant
const laisserPasser = async () => { for (let i = 0; i < 12; i += 1) await Promise.resolve(); };

function audioFictif() {
  const departs = [];
  const parametre = (v = 0) => ({ value: v, cibles: [], setTargetAtTime(x, t) { this.cibles.push([x, t]); }, setValueAtTime(x) { this.value = x; }, cancelScheduledValues() {} });
  const noeud = (plus = {}) => ({ connect() {}, disconnect() {}, ...plus });
  const ctx = {
    currentTime: 0, state: 'suspended', destination: noeud(),
    resume: async () => { ctx.state = 'running'; }, suspend: async () => { ctx.state = 'suspended'; },
    createGain: () => noeud({ gain: parametre(1) }),
    createDynamicsCompressor: () => noeud({ threshold: parametre(), knee: parametre(), ratio: parametre(), attack: parametre(), release: parametre() }),
    createBufferSource: () => { const s = noeud({ playbackRate: parametre(1), start(t) { departs.push({ nom: s.buffer.nom, t, vitesse: s.playbackRate.value }); }, stop() {} }); return s; },
    decodeAudioData: async (o) => ({ nom: o.nom, sampleRate: 44100, getChannelData: () => new Float32Array([0, 0, 0.5]) }),
  };
  return { ctx, departs };
}
function installer({ enPanne = false } = {}) {
  const { ctx, departs } = audioFictif();
  let boucle = null;
  const demandes = [];
  const chargeur = { lire: async (chemin) => { demandes.push(chemin); if (enPanne) throw new Error('réseau'); return { nom: chemin }; }, garder: async () => {} };
  let x = 7;
  const hasard = () => { x = (x * 48271) % 2147483647; return x / 2147483647; };
  const moteur = creerMoteur({ creerContexte: () => ctx, chargeur, hasard, repeter: (fn) => { boucle = fn; return () => { boucle = null; }; } });
  const avancer = async (secondes) => { for (let t = 0; t < secondes; t += 0.5) { ctx.currentTime += 0.5; boucle?.(); await laisserPasser(); } };
  return { ctx, departs, moteur, avancer, demandes };
}

test('9. chargeur : seulement des fichiers du dossier sons/, en mp3 ; une panne arrête la mise en réserve sans erreur', async () => {
  const urls = [];
  const bon = creerChargeur({ telecharger: async (u) => { urls.push(u); return { ok: true, arrayBuffer: async () => 1 }; } });
  await bon.garder(['bruits/valider', 'musique/monde-01/fond-A']);
  assert.deepEqual(urls, ['sons/bruits/valider.mp3', 'sons/musique/monde-01/fond-A.mp3']);
  let essais = 0;
  const casse = creerChargeur({ telecharger: async () => { essais += 1; return { ok: false }; } });
  await casse.garder(['a', 'b']);
  assert.equal(essais, 1);
  await assert.rejects(casse.lire('a'), /son_absent/);
});

test('10. musique : rien avant le premier toucher, sections bout à bout, couches ensemble, silence de temps en temps', async () => {
  const { departs, moteur, avancer } = installer();
  moteur.theme('monde-01');
  await laisserPasser();
  assert.equal(departs.length, 0);
  moteur.deverrouiller();
  await laisserPasser();
  await avancer(600);
  const fonds = departs.filter((d) => /\/fond-/.test(d.nom));
  assert.ok(fonds.length > 15);
  let silences = 0;
  for (let i = 1; i < fonds.length; i += 1) {
    const ecart = fonds[i].t - fonds[i - 1].t;
    if (Math.abs(ecart - DUREE) > 0.001) { silences += 1; assert.ok(ecart > DUREE + 13.9 && ecart < DUREE + 26.1, String(ecart)); }
  }
  assert.ok(silences >= 1, 'la musique respire');
  for (const d of departs.filter((e) => /\/(chant|autre)-/.test(e.nom))) assert.ok(fonds.some((f) => f.t === d.t && f.nom.slice(-1) === d.nom.slice(-1)), d.nom);
});

test('11. bruits : transposés dans le ton du morceau ; coupés, rien ne part ; réseau absent, rien ne casse', async () => {
  const { departs, moteur } = installer();
  moteur.theme('monde-02'); // la
  assert.equal(await moteur.bruit('valider'), null);
  moteur.deverrouiller();
  await laisserPasser();
  assert.equal(await moteur.bruit('valider'), 'valider');
  assert.ok(Math.abs(departs.at(-1).vitesse - 2 ** (-3 / 12)) < 1e-9);
  assert.equal(await moteur.bruit('scotch'), 'scotch');
  assert.equal(departs.at(-1).vitesse, 1);
  moteur.regler({ bruitages: false, musique: false });
  assert.equal(await moteur.bruit('valider'), null);
  assert.equal(moteur.etat().enLecture, false);
  moteur.regler({ musique: true });
  assert.equal(moteur.etat().enLecture, true);
  const panne = installer({ enPanne: true });
  panne.moteur.theme('monde-01');
  panne.moteur.deverrouiller();
  await laisserPasser();
  await panne.avancer(40);
  assert.equal(await panne.moteur.bruit('valider'), null);
  assert.equal(panne.departs.length, 0);
  assert.equal(debutAudible({ sampleRate: 1000, getChannelData: () => [0, 0, 0, 0, 0, 0.2] }).toFixed(3), '0.004');
});

test('12. écoute : une partie, un boss, l\'écran de fin, les mondes traversés, les réglages', async () => {
  const [jeu, navigation, son] = [new EventTarget(), new EventTarget(), new EventTarget()];
  const journal = [];
  let differe = null;
  const moteur = { theme: (t) => journal.push(`theme ${t}`), situation: (s) => journal.push(`situation ${s}`), bruit: (b, o) => journal.push(`bruit ${b}${o?.debut ? ` +${o.debut}` : ''}`) };
  const index = { mondes: [{ ID: 'M-A', Ordre: '2' }], niveauxParId: new Map([['N-1', { Type: 'normal', Monde: 'M-A', 'Mécanique': 'swipe' }], ['N-B', { Type: 'boss', Monde: 'M-A', 'Mécanique': 'qcu' }]]) };
  const ecoute = creerEcoute({ moteur, jeu, navigation, son, lireIndex: () => index, lireDurees: () => ({ colonie: 200, etoiles: [600, 1200, 1800] }), apres: (fn) => { differe = fn; return () => { differe = null; }; } });
  const emettre = (cible, nom, detail) => cible.dispatchEvent(new CustomEvent(nom, { detail }));
  const vider = () => journal.splice(0);

  emettre(son, 'monde', { monde: 'M-A', rang: 1, vue: 'zoom' });
  assert.deepEqual(vider(), [], 'un monde traversé ne lance rien');
  differe();
  assert.deepEqual(vider(), ['theme monde-02']);

  emettre(jeu, 'partie-ouverte', { niveau: 'N-1' });
  emettre(jeu, 'question-affichee', { rang: 1, total: 5 });
  emettre(jeu, 'reponse-appliquee', {});
  emettre(jeu, 'correction', { juste: true });
  emettre(jeu, 'correction', { juste: false });
  assert.deepEqual(vider(), ['theme monde-02', 'situation question', 'situation question', 'bruit carte-arrive', 'bruit glisse', 'bruit juste-1', 'bruit faux']);
  emettre(jeu, 'partie-fermee', { raison: 'terminee' });
  assert.deepEqual(vider(), []);
  emettre(son, 'fin', { boss: false, reussi: true, etoiles: 1 });
  assert.deepEqual(vider(), ['situation fin', 'bruit colonie +0.2', 'bruit etoile-1 +0.6', 'bruit niveau-reussi +1.02']);
  emettre(navigation, 'carte-visible');
  assert.deepEqual(vider(), ['theme monde-02', 'situation carte']);

  emettre(jeu, 'partie-ouverte', { niveau: 'N-B' });
  emettre(jeu, 'question-affichee', { rang: 15, total: 20 });
  emettre(jeu, 'correction', { juste: true });
  emettre(jeu, 'correction', { juste: false });
  emettre(jeu, 'partie-fermee', { raison: 'quittee' });
  assert.deepEqual(vider(), ['bruit boss-entree-02', 'theme boss-02', 'situation boss', 'situation boss-furieux', 'bruit question-suivante', 'bruit juste-1', 'bruit boss-coup +0.06', 'bruit boss-riposte', 'theme monde-02', 'situation carte']);

  emettre(navigation, 'onglet-change', { id: 'collection' });
  emettre(navigation, 'onglet-change', { id: 'profil' });
  assert.deepEqual(vider(), ['bruit collection-ouvre +0.1', 'theme collection', 'situation menu', 'theme accueil', 'situation menu']);
  ecoute.arreter();
  emettre(navigation, 'carte-visible');
  assert.deepEqual(vider(), []);

  const lignes = new Map([['son.musique', { cle: 'son.musique', active: false }]]);
  const vus = [];
  const reglages = creerReglagesDuSon({ depot: { lire: async (c) => lignes.get(c), ecrire: async (l) => { lignes.set(l.cle, l); } }, maintenant: () => 'h', surChangement: (a) => vus.push(a) });
  await reglages.pret;
  assert.deepEqual(vus.at(-1), { musique: false, bruitages: true });
  reglages.basculer('musique');
  reglages.basculer('bruitages');
  await reglages.termine();
  assert.deepEqual(vus.at(-1), { musique: true, bruitages: false });
  assert.deepEqual([...lignes.values()].map((l) => [l.cle, l.active]), [['son.musique', true], ['son.bruitages', false]]);
});
