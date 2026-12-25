// Test 13 du lot 212 : l'animateur, avec des doublures (carte, émetteur, navigation, jouerSequence, annoncer, minuterie manuelle). Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerAnimateurDeLaCarte } from '../../../client/carte/animations.js';
import { creerEmetteur } from '../../../client/jeu/moteur/evenements.js';
import { instantane, jetonsNumeriques, SITUATIONS } from './aides-animations.js';

const J = jetonsNumeriques();
const attendre = () => new Promise((r) => setTimeout(r, 0));

function minuterieManuelle() {
  let maintenant = 0;
  let file = [];
  return {
    apres(ms, fn) {
      const entree = { quand: maintenant + ms, fn, annulee: false };
      file.push(entree);
      return () => { entree.annulee = true; };
    },
    avancer(jusqua) {
      maintenant = jusqua;
      const pretes = file.filter((e) => !e.annulee && e.quand <= jusqua).sort((a, b) => a.quand - b.quand);
      file = file.filter((e) => !pretes.includes(e));
      for (const e of pretes) e.fn();
    },
  };
}

// Une carte doublée : son instantané est celui qu'on lui donne ; elle note ce qu'on lui demande.
function carteDoublee(etat) {
  const element = (nom) => ({ nom, getAnimations: () => [] });
  const c = {
    courant: instantane(etat),
    vueCourante: 'zoom',
    monde: 'MON-01',
    journal: [],
    instantane: () => c.courant,
    vue: () => c.vueCourante,
    mondeAffiche: () => c.monde,
    zoomerSur: (id, options) => { c.journal.push(['zoomerSur', id, options?.transition ?? true, ...(options?.duree ? [options.duree] : [])]); c.monde = id; },
    elementDeLaColonie: (n) => element(`colonie ${n}`),
    elementsDesEtoiles: (n) => [0, 1, 2].map((i) => element(`etoile ${n} ${i}`)),
    elementDeLaStrie: (m) => element(`strie ${m}`),
    poserFantomeDuPoint: (n, p) => { c.journal.push(['fantome', n, p?.dessin]); return element(`fantome ${n}`); },
    poserFantomeDuCouvercle: (m) => { c.journal.push(['couvercle', m]); return { ...element(`couche ${m}`), firstElementChild: element(`couvercle ${m}`) }; },
    poserCalqueDeReflet: (n) => element(`reflet ${n}`),
    retirerAjouts: () => c.journal.push(['retirerAjouts']),
  };
  return c;
}

function sequenceDoublee() {
  const appels = [];
  const fn = (etapes) => {
    let finir;
    const termine = new Promise((r) => { finir = r; });
    const appel = { etapes, passee: false, finir: () => finir(), passer: () => { appel.passee = true; finir(); } };
    appels.push(appel);
    return { termine, passer: appel.passer };
  };
  return { fn, appels };
}

function monter(nom, extra = {}) {
  const [avant, apres, niveau] = SITUATIONS[nom]();
  const carte = carteDoublee(avant);
  const emetteur = creerEmetteur();
  const navigation = new EventTarget();
  const sequence = sequenceDoublee();
  const annonces = [];
  const minuterie = minuterieManuelle();
  const animateur = creerAnimateurDeLaCarte({
    carte, emetteur, evenementsDeNavigation: navigation, jouerSequence: sequence.fn, annoncer: (t) => annonces.push(t),
    lireJetons: () => J, minuterie, mouvementReduit: () => false, composer: (_, images) => images, ...extra,
  });
  const finir = (mode = 'campagne', modeTest = false) => {
    navigation.dispatchEvent(new Event('carte-cachee'));
    carte.courant = instantane(apres);
    emetteur.emettreFinDePartie({ mode, modeTest, niveau, partie: 'P-1' });
  };
  const revenir = () => navigation.dispatchEvent(new Event('carte-visible'));
  return { carte, emetteur, navigation, sequence, annonces, minuterie, animateur, finir, revenir, apres, niveau };
}

test('13. animateur : fin de campagne puis carte-visible → une séquence, annonces aux débuts prévus', async () => {
  const m = monter('premier');
  m.finir();
  assert.equal(m.animateur.niveauEnAttente(), 'NIV-0001');
  m.revenir();
  assert.equal(m.sequence.appels.length, 1);
  const roles = m.sequence.appels[0].etapes.map((e) => e.element.nom);
  assert.deepEqual(roles, ['colonie NIV-0001', 'etoile NIV-0001 0', 'strie MON-01', 'fantome NIV-0002', 'colonie NIV-0002']);
  assert.equal(m.sequence.appels[0].etapes.find((e) => e.trace)?.element.nom, 'strie MON-01');
  assert.deepEqual(m.carte.journal.filter((x) => x[0] === 'fantome'), [['fantome', 'NIV-0002', 'verrou']]);
  m.minuterie.avancer(524);
  assert.deepEqual(m.annonces, []);
  m.minuterie.avancer(525);
  assert.deepEqual(m.annonces, ['Niveau réussi · 1 étoile']);
  m.sequence.appels[0].finir();
  await attendre();
  assert.deepEqual(m.annonces, ['Niveau réussi · 1 étoile'], 'pas de seconde annonce');
  assert.ok(m.carte.journal.some((x) => x[0] === 'retirerAjouts'));
  assert.equal(m.animateur.niveauEnAttente(), null);
});

test('13. animateur : mode test, autre mode, carte-visible sans fin → rien', () => {
  for (const [mode, modeTest] of [['campagne', true], ['revision', false]]) {
    const m = monter('premier');
    m.finir(mode, modeTest);
    m.revenir();
    assert.equal(m.sequence.appels.length, 0, `${mode} ${modeTest}`);
    assert.deepEqual(m.annonces, []);
  }
  const m = monter('premier');
  m.navigation.dispatchEvent(new Event('carte-cachee'));
  m.carte.courant = instantane(m.apres);
  m.revenir();
  assert.equal(m.sequence.appels.length, 0);
});

test('13. animateur : deux fins (Rejouer) → une séquence pour la dernière, depuis l’instantané de carte-cachee', () => {
  const m = monter('rejoue');
  m.navigation.dispatchEvent(new Event('carte-cachee'));
  m.emetteur.emettreFinDePartie({ mode: 'campagne', modeTest: false, niveau: 'NIV-0002', partie: 'P-1' });
  m.carte.courant = instantane(m.apres);
  m.emetteur.emettreFinDePartie({ mode: 'campagne', modeTest: false, niveau: 'NIV-0001', partie: 'P-2' });
  m.revenir();
  assert.equal(m.sequence.appels.length, 1);
  assert.deepEqual(m.sequence.appels[0].etapes.map((e) => e.element.nom), ['etoile NIV-0001 1', 'etoile NIV-0001 2']);
});

test('13. animateur : carte-cachee pendant une séquence → passer(), puis nouvel instantané', () => {
  const m = monter('premier');
  m.finir();
  m.revenir();
  m.navigation.dispatchEvent(new Event('carte-cachee'));
  assert.equal(m.sequence.appels[0].passee, true);
  assert.equal(m.animateur.instantaneMontre(), m.carte.courant);
});

test('13. animateur : séquence passée à 100 ms → minuteries annulées, caméra d’un coup, dernière annonce seule, ajouts retirés', async () => {
  const m = monter('maitriseBoss');
  m.finir();
  m.revenir();
  m.minuterie.avancer(100);
  assert.deepEqual(m.annonces, ['Monde 1 maîtrisé'], 'annonce à 0 : tout de suite');
  assert.deepEqual(m.carte.journal.filter((x) => x[0] === 'couvercle'), [['couvercle', 'MON-02']]);
  m.sequence.appels[0].passer();
  await attendre();
  assert.deepEqual(m.carte.journal.filter((x) => x[0] === 'zoomerSur'), [['zoomerSur', 'MON-02', false]]);
  assert.deepEqual(m.annonces, ['Monde 1 maîtrisé', "Boss réussi · le monde 2 s'ouvre"]);
  m.minuterie.avancer(5000);
  assert.equal(m.annonces.length, 2, 'minuteries annulées');
  assert.ok(m.carte.journal.some((x) => x[0] === 'retirerAjouts'));
});

test('13. animateur : descente à son heure ; mouvement réduit → caméra comme au lot 202, dernière annonce seule', async () => {
  const m = monter('boss');
  m.finir();
  m.revenir();
  m.minuterie.avancer(525);
  assert.deepEqual(m.carte.journal.filter((x) => x[0] === 'zoomerSur'), [['zoomerSur', 'MON-02', true, J.descenteDuree]]);
  m.sequence.appels[0].finir();
  await attendre();
  assert.equal(m.carte.journal.filter((x) => x[0] === 'zoomerSur').length, 1, 'pas de seconde descente');

  const r = monter('maitriseBoss', { mouvementReduit: () => true });
  r.finir();
  r.revenir();
  assert.deepEqual(r.annonces, [], 'rien de daté');
  r.sequence.appels[0].passer();
  await attendre();
  assert.deepEqual(r.annonces, ["Boss réussi · le monde 2 s'ouvre"]);
  assert.deepEqual(r.carte.journal.filter((x) => x[0] === 'zoomerSur'), [['zoomerSur', 'MON-02', true]]);
});

test('13. animateur : jouerSequence qui lève → console.error, ajouts retirés, rien ne remonte', () => {
  const erreurs = [];
  const natif = console.error;
  console.error = (e) => erreurs.push(e);
  try {
    const m = monter('premier', { jouerSequence: () => { throw Object.assign(new Error('sequence_mal_formee'), { code: 'sequence_mal_formee' }); } });
    m.finir();
    assert.doesNotThrow(() => m.revenir());
    assert.equal(erreurs.length, 1);
    assert.ok(m.carte.journal.some((x) => x[0] === 'retirerAjouts'));
    assert.deepEqual(m.annonces, []);
  } finally {
    console.error = natif;
  }
});

test('13. animateur : vue sur un autre monde → zoomerSur(monde, { transition: false }) avant la séquence', () => {
  const m = monter('premier');
  m.finir();
  m.carte.monde = 'MON-02';
  m.revenir();
  assert.deepEqual(m.carte.journal[0], ['zoomerSur', 'MON-01', false]);
  const p = monter('premier');
  p.finir();
  p.carte.vueCourante = 'pile';
  p.revenir();
  assert.deepEqual(p.carte.journal[0], ['zoomerSur', 'MON-01', false]);
});

test('13. animateur : detruire se désabonne', () => {
  const m = monter('premier');
  m.animateur.detruire();
  m.finir();
  m.revenir();
  assert.equal(m.sequence.appels.length, 0);
});

// Lot 310 : l'état du serveur attend ce signal.
test('310. animateur : au repos seulement une fois l’enchaînement fini, un signal à chaque retour au repos', async () => {
  let signaux = 0;
  const signalerLeRepos = () => { signaux += 1; };
  const m = monter('premier', { signalerLeRepos });
  assert.equal(m.animateur.auRepos(), true);
  m.finir();
  assert.deepEqual([m.animateur.auRepos(), signaux], [false, 0], 'résultat à montrer');
  m.revenir();
  assert.deepEqual([m.animateur.auRepos(), signaux], [false, 0], 'enchaînement en cours');
  m.sequence.appels[0].finir();
  await attendre();
  assert.deepEqual([m.animateur.auRepos(), signaux], [true, 1]);

  const passee = monter('premier', { signalerLeRepos });
  passee.finir();
  passee.revenir();
  passee.navigation.dispatchEvent(new Event('carte-cachee'));
  await attendre();
  assert.deepEqual([passee.animateur.auRepos(), signaux], [true, 2], 'enchaînement interrompu');

  const rien = monter('rien', { signalerLeRepos });
  rien.finir();
  rien.revenir();
  assert.deepEqual([rien.sequence.appels.length, rien.animateur.auRepos(), signaux], [0, true, 3], 'rien à animer');

  const casse = monter('premier', { signalerLeRepos, jouerSequence: () => { throw new Error('boum'); } });
  casse.finir();
  const erreur = console.error;
  console.error = () => {};
  try { casse.revenir(); } finally { console.error = erreur; }
  assert.deepEqual([casse.animateur.auRepos(), signaux], [true, 4], 'erreur');
});
