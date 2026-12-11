// Test 14 du lot 212 : « carte-visible » et « carte-cachee » (§ 6.10). Le vrai routeur, sur un document factice ; la règle des onglets, pure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carteVisible, signalDeLaCarte } from '../../../client/navigation/regles.js';
import { lire, retirerCommentairesJs } from '../design/aides-css.js';

// Document factice : juste ce qu'ouvrirEcranEnfant et sa fermeture touchent. Les animations finissent quand le test le décide.
const animationsEnCours = [];
class Element {
  constructor(nom) { this.nom = nom; this.enfants = []; this.dataset = {}; this.style = {}; this.attributs = {}; }
  append(...e) { this.enfants.push(...e); }
  remove() {}
  setAttribute(k, v) { this.attributs[k] = v; }
  focus() {}
  getAnimations() { return []; }
  animate() {
    let finir;
    const a = { finished: new Promise((r) => { finir = r; }), cancel() {} };
    a.finir = () => finir();
    animationsEnCours.push(a);
    return a;
  }
}
globalThis.document = {
  createElement: (nom) => new Element(nom),
  body: new Element('body'),
  activeElement: null,
  documentElement: {},
};
globalThis.getComputedStyle = () => ({ getPropertyValue: (nom) => ({ '--duree-moyenne': '240ms', '--duree-courte': '120ms', '--decalage-ecran-enfant': '24px', '--courbe-sortie': 'ease-out', '--courbe-entree': 'ease-in' }[nom] ?? '1') });
globalThis.window = { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), addEventListener() {} };
globalThis.history = { pushState() {}, back() {} };
globalThis.location = { href: 'http://essai/' };

const { evenements, ouvrirEcranEnfant } = await import('../../../client/navigation/routeur.js');
const recus = [];
for (const nom of ['carte-visible', 'carte-cachee']) evenements.addEventListener(nom, () => recus.push(nom));
const finirLesAnimations = async () => { for (const a of animationsEnCours.splice(0)) a.finir(); await new Promise((r) => setTimeout(r, 0)); };

test('14. écran enfant sur la carte : cachée une fois, visible une fois après la fin de sa fermeture', async () => {
  recus.length = 0;
  const jeu = ouvrirEcranEnfant({ libelle: 'Jeu' });
  assert.deepEqual(recus, ['carte-cachee']);
  await finirLesAnimations();
  jeu.fermer();
  assert.deepEqual(recus, ['carte-cachee'], 'rien avant la fin de la fermeture');
  await finirLesAnimations();
  assert.deepEqual(recus, ['carte-cachee', 'carte-visible']);
});

test('14. écran enfant remplacé par un autre (fin, Rejouer) : rien', async () => {
  recus.length = 0;
  ouvrirEcranEnfant({ libelle: 'Jeu' });
  const fin = ouvrirEcranEnfant({ libelle: 'Fin', sansEntree: true });
  const rejoue = ouvrirEcranEnfant({ libelle: 'Jeu' });
  assert.deepEqual(recus, ['carte-cachee']);
  void fin;
  await finirLesAnimations();
  rejoue.fermer();
  await finirLesAnimations();
  assert.deepEqual(recus, ['carte-cachee', 'carte-visible']);
});

test('14. onglets, feuille, dialogue : la règle pure', () => {
  // Une feuille ou un dialogue ne passent pas par ouvrirEcranEnfant : l'état de la navigation ne change pas, donc rien n'est émis.
  assert.equal(carteVisible({ onglet: 'carte', enfantOuvert: false }), true);
  assert.equal(carteVisible({ onglet: 'carte', enfantOuvert: true }), false);
  assert.equal(carteVisible({ onglet: 'profil', enfantOuvert: false }), false);
  // Profil puis carte
  assert.equal(signalDeLaCarte(true, carteVisible({ onglet: 'profil', enfantOuvert: false })), 'carte-cachee');
  assert.equal(signalDeLaCarte(false, carteVisible({ onglet: 'carte', enfantOuvert: false })), 'carte-visible');
  assert.equal(signalDeLaCarte(true, true), null);
  assert.equal(signalDeLaCarte(false, false), null);
});

test('14. structure : les deux événements partent d’un seul endroit du routeur, appelé par afficher, ouvrirEcranEnfant et la sortie', () => {
  const r = retirerCommentairesJs(lire('client/navigation/routeur.js'));
  assert.equal((r.match(/dispatchEvent\(new Event\(signal\)\)/g) ?? []).length, 1);
  assert.ok(!/['"]carte-(visible|cachee)['"]/.test(r), 'aucun nom écrit en dur dans le routeur');
  assert.equal((r.match(/signalerLaCarte\(/g) ?? []).length, 4, 'définition + afficher + ouvrirEcranEnfant + sortie');
});
