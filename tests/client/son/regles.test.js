// Tests 1 à 8 du lot 713 : règles pures du son.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BRUITS, THEMES } from '../../../client/son/catalogue.js';
import * as R from '../../../client/son/regles.js';

// Hasard reproductible (générateur congruentiel).
const hasardDe = (graine) => { let x = graine; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };

test('1. numéro du monde : Musique, puis Ordre, puis rang ; recommence après vingt, les boss après douze', () => {
  assert.equal(R.numeroDuMonde({ ligne: { Ordre: '3' }, rang: 1 }), 3);
  assert.equal(R.numeroDuMonde({ ligne: { Ordre: '3', Musique: '7' }, rang: 1 }), 7);
  assert.equal(R.numeroDuMonde({ ligne: { Ordre: '3', Musique: '40' } }), 3);
  assert.equal(R.numeroDuMonde({ ligne: { Ordre: '' }, rang: 2 }), 2);
  assert.equal(R.numeroDuMonde({ ligne: { Ordre: 13 } }), 13);
  assert.equal(R.numeroDuMonde({ ligne: { Ordre: 21 } }), 1);
  assert.equal(R.themeDuBoss(13), 'boss-01');
  assert.equal(R.entreeDuBoss(20), 'boss-entree-08');
  assert.equal(R.numeroDuMonde({}), null);
  assert.equal(R.themeDuMonde(null), 'accueil');
  assert.equal(R.themeDuBoss(null), 'boss-01');
  for (let n = 1; n <= 20; n += 1) for (const cle of [R.themeDuMonde(n), R.themeDuBoss(n)]) assert.ok(cle in THEMES, cle);
  for (let n = 1; n <= 20; n += 1) assert.ok(R.entreeDuBoss(n) in BRUITS);
});

test('2. sections : A d\'abord, jamais une des deux dernières, la mélodie change au retour', () => {
  for (const [cle, { sections }] of Object.entries(THEMES)) {
    const hasard = hasardDe(cle.length * 97 + 5);
    const historique = [];
    for (let i = 0; i < 400; i += 1) {
      const s = R.sectionSuivante({ sections, historique, hasard });
      assert.ok(`fond-${s.lettre}` in sections, `${cle} ${s.lettre}`);
      if (s.couche) assert.ok(`${s.couche}-${s.lettre}` in sections, `${cle} ${s.couche}-${s.lettre}`);
      if (i === 0) assert.deepEqual([s.lettre, s.couche], ['A', 'chant']);
      for (const h of historique.slice(-2)) assert.notEqual(s.lettre, h.lettre, `${cle} à ${i}`);
      const avant = [...historique].reverse().find((h) => h.lettre === s.lettre);
      if (avant && `autre-${s.lettre}` in sections) assert.notEqual(s.couche, avant.couche, `${cle} ${s.lettre}`);
      historique.push(s);
    }
    assert.equal(new Set(historique.map((h) => h.lettre)).size, Object.keys(sections).filter((s) => s.startsWith('fond-')).length, `${cle} : toutes les sections passent`);
  }
});

test('2 bis. forme : le refrain s\'attend, revient souvent, et la musique change de section après lui', () => {
  const { sections } = THEMES['monde-01'];
  const hasard = hasardDe(11);
  const historique = [];
  for (let i = 0; i < 1200; i += 1) historique.push(R.sectionSuivante({ sections, historique, hasard }));
  const part = (l) => historique.filter((h) => h.lettre === l).length / historique.length;
  assert.ok(part('E') > 0.17 && part('E') < 0.34, `refrain ${part('E')}`);
  assert.ok(part('D') < part('E') && part('F') < part('E'), 'la respiration et le pont restent plus rares');
  for (const l of 'ABCDF') assert.ok(part(l) > 0.06, `${l} ${part(l)}`);
});

test('3. mélange : ni mélodie ni rythme pendant une question ; la fureur attend la fin du combat', () => {
  assert.equal(R.melangeDe('question').chant, 0);
  assert.ok(R.melangeDe('question').fond > 0);
  assert.equal(R.melangeDe('inconnue'), R.MELANGES.carte);
  for (const c of ['fond', 'chant', 'fureur']) assert.ok(R.MELANGES['boss-furieux'][c] >= R.MELANGES.boss[c] - 0.1);
  assert.equal(R.situationDuBoss({ rang: 12, total: 20 }), 'boss');
  assert.equal(R.situationDuBoss({ rang: 13, total: 20 }), 'boss-furieux');
  assert.equal(R.situationDuBoss({ rang: 1, total: 0 }), 'boss');
  assert.deepEqual([3, 7, 19, 20].map(R.ambianceDeLHeure), ['ambiance-nuit', 'ambiance-jour', 'ambiance-jour', 'ambiance-nuit']);
  assert.ok('ambiance-nuit' in BRUITS && 'ambiance-jour' in BRUITS);
});

test('4. transposition : au plus une quinte diminuée, seulement pour un bruit accordé', () => {
  for (let ton = 0; ton < 12; ton += 1) { const d = R.demiTonsVers(ton); assert.ok(d >= -6 && d <= 5); assert.equal(((d % 12) + 12) % 12, ton); }
  assert.equal(R.vitesseDeLecture({ accorde: false, ton: 4 }), 1);
  assert.equal(R.vitesseDeLecture({ accorde: true, ton: null }), 1);
  assert.equal(R.vitesseDeLecture({ accorde: true, ton: 0 }), 1);
  assert.ok(Math.abs(R.vitesseDeLecture({ accorde: true, ton: 9 }) - 2 ** (-3 / 12)) < 1e-9);
});

test('5. variantes : nom exact, famille, jamais deux fois la même, nom inconnu', () => {
  const hasard = hasardDe(3);
  assert.equal(R.varianteDe({ nom: 'valider', bruits: BRUITS, hasard }), 'valider');
  assert.equal(R.varianteDe({ nom: 'juste-3', bruits: BRUITS, hasard }), 'juste-3');
  let derniere = null;
  for (let i = 0; i < 200; i += 1) { const v = R.varianteDe({ nom: 'goutte', bruits: BRUITS, derniere, hasard }); assert.match(v, /^goutte-[1-4]$/); assert.notEqual(v, derniere); derniere = v; }
  assert.equal(R.varianteDe({ nom: 'inconnu', bruits: BRUITS, hasard }), null);
});

test('6. réponses : la gamme monte puis plafonne, une erreur la ramène en bas', () => {
  let s = 0;
  const entendus = [true, true, true, true, true, true, false, true].map((juste) => { s = R.serieApres(s, juste); return R.bruitDeLaCorrection({ juste, serie: s }); });
  assert.deepEqual(entendus, ['juste-1', 'juste-2', 'juste-3', 'juste-4', 'juste-5', 'juste-5', 'faux', 'juste-1']);
});

test('6 bis. la musique se retire derrière une réponse, et davantage pendant un grand moment', () => {
  const niveau = (n) => R.effacementPour(n, BRUITS[n]);
  for (const n of ['juste-1', 'juste-5', 'faux-1', 'boss-coup-1', 'boss-riposte-2']) assert.ok(niveau(n) > 0.3 && niveau(n) < 0.7, n);
  assert.ok(niveau('niveau-reussi') < 0.2);
  for (const n of ['glisse-1', 'toucher-1', 'carte-arrive-1']) assert.equal(niveau(n), null, n);
});

test('7. écran de fin et carte : chaque bruit existe et tombe à son heure', () => {
  const durees = { colonie: 200, etoiles: [600, 1200, 1800] };
  assert.deepEqual(R.bruitsDeLaFin({ reussi: true, etoiles: 2, durees }), [
    { nom: 'colonie', debut: 0.2 }, { nom: 'etoile-1', debut: 0.6 }, { nom: 'etoile-2', debut: 1.2 }, { nom: 'niveau-reussi', debut: 1.62 }]);
  assert.equal(R.bruitsDeLaFin({ reussi: true, etoiles: 3, durees }).at(-1).nom, 'niveau-parfait');
  assert.deepEqual(R.bruitsDeLaFin({ reussi: false, etoiles: 0, durees }).map((b) => b.nom), ['niveau-rate']);
  assert.deepEqual(R.bruitsDeLaFin({ boss: true, reussi: true, durees }).map((b) => b.nom), ['boss-vaincu']);
  assert.deepEqual(R.bruitsDeLaFin({ boss: true, reussi: false, durees }).map((b) => b.nom), ['boss-perdu']);
  assert.deepEqual(R.bruitsDeLaFin({ reussi: true, etoiles: 3, durees, reduit: true }), [{ nom: 'niveau-parfait', debut: 0 }]);
  const carte = R.bruitsDeLaCarte([{ role: 'colonie', debut: 0 }, { role: 'reflet', debut: 900 }, { role: 'reflet', debut: 900 }, { role: 'strie', debut: 500 }]);
  assert.deepEqual(carte, [{ nom: 'monde-maitrise', debut: 0.9 }, { nom: 'strie', debut: 0.5 }]);
  assert.deepEqual(R.bruitsDeLaCarte([{ role: 'reflet', debut: 0 }, { role: 'couvercle-levee', debut: 1500 }]).map((b) => b.nom), ['monde-ouvert']);
  assert.deepEqual(R.bruitsDeLaCarte(), []);
  const noms = ['colonie', 'etoile-1', 'etoile-3', 'niveau-reussi', 'niveau-parfait', 'niveau-rate', 'boss-vaincu', 'boss-perdu', 'strie', 'niveau-ouvert', 'monde-ouvert', 'monde-maitrise', 'boss-coup', 'boss-riposte', 'carte-arrive', 'question-suivante', 'glisse', 'fiche-ouvre', 'fiche-ferme', 'dialogue', 'revelation', 'choix-coche', 'choix-decoche', 'indisponible', 'toucher', 'valider', 'retour', 'onglet', 'faux', 'collection-ouvre'];
  for (const n of noms) assert.ok(R.varianteDe({ nom: n, bruits: BRUITS, hasard: () => 0 }), n);
});

test('8. touchers, préférences, textes', () => {
  assert.equal(R.bruitDuToucher({ classes: ['bouton-principal', 'fiche-jouer'] }), 'valider');
  assert.equal(R.bruitDuToucher({ classes: ['bouton-icone', 'barre-de-partie-quitter'] }), 'retour');
  assert.equal(R.bruitDuToucher({ classes: ['onglet'] }), 'onglet');
  assert.equal(R.bruitDuToucher({ classes: ['bouton-principal'], inactif: true }), 'indisponible');
  assert.equal(R.bruitDuToucher({ classes: ['lame'], reglageDuSon: true }), null);
  for (const c of ['carte-point', 'fiche-fermer', 'direction']) assert.equal(R.bruitDuToucher({ classes: [c] }), null, 'la fiche ou la réponse sonne déjà');
  assert.equal(R.bruitDuToucher({ classes: ['direction'], inactif: true }), null, 'toucher pour passer la correction ne gronde pas');
  assert.equal(R.bruitDuToucher({}), 'toucher');
  assert.equal(R.lirePreference(undefined), true);
  assert.equal(R.lirePreference({ active: false }), false);
  assert.deepEqual(R.ligneDePreference('musique', false, 'x'), { cle: 'son.musique', active: false, modifieeLe: 'x' });
  assert.deepEqual(R.ligneDeProfil('bruitages', false), { icone: 'son-coupe', texte: 'Bruitages : coupés' });
  assert.ok(Object.isFrozen(R.TEXTES_DU_SON));
});
