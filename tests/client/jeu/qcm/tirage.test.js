// Test 6 du lot 205 : tirage des choix. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tirerLesChoix } from '../../../../client/jeu/qcm/regles-qcm.js';

const question = (n) => ({ id: 'Q-X', attendu: ['Réponse propre A'], leurres: Array.from({ length: n }, (_, i) => `Leurre ${i + 1}`) });
const suite = (valeurs) => { let i = 0; return () => valeurs[i++ % valeurs.length]; };

test('6. tirerLesChoix : suite fixe, résultat attendu', () => {
  // Leurres 1..3, aleatoire = 0 : le mélange échange chaque indice avec le 0 ; on garde 2 leurres, puis on mélange avec la bonne réponse.
  const choix = tirerLesChoix({ question: question(3), choix: 3, aleatoire: suite([0]) });
  // Étape 2 : [L1,L2,L3] → i=2 : échange(2,0) → [L3,L2,L1] ; i=1 : échange(1,0) → [L2,L3,L1] ; gardés : L2, L3.
  // Étape 4 : [L2,L3,Juste] → i=2 : échange(2,0) → [Juste,L3,L2] ; i=1 : échange(1,0) → [L3,Juste,L2].
  assert.deepEqual(choix.map((c) => c.texte), ['Leurre 3', 'Réponse propre A', 'Leurre 2']);
  assert.deepEqual(choix.map((c) => c.juste), [false, true, false]);
  assert.ok(Object.isFrozen(choix));
});

test('6. tirerLesChoix : forme, question intacte, leurres insuffisants', () => {
  const q = question(5);
  const copie = JSON.stringify(q);
  for (const n of [2, 3, 4, 5]) {
    const choix = tirerLesChoix({ question: q, choix: n, aleatoire: suite([0.3, 0.7, 0.1, 0.9]) });
    assert.equal(choix.length, n);
    assert.equal(choix.filter((c) => c.juste).length, 1);
    assert.equal(choix.find((c) => c.juste).texte, 'Réponse propre A');
    const textes = choix.map((c) => c.texte);
    assert.equal(new Set(textes).size, n);
    for (const c of choix.filter((x) => !x.juste)) assert.ok(q.leurres.includes(c.texte));
  }
  assert.equal(JSON.stringify(q), copie);
  assert.throws(() => tirerLesChoix({ question: question(2), choix: 4, aleatoire: () => 0 }), (e) => e.code === 'leurres_insuffisants');
  // Une valeur de 1 (hors de [0, 1)) reste bornée.
  assert.doesNotThrow(() => tirerLesChoix({ question: q, choix: 5, aleatoire: () => 1 }));
});

test('6. tirerLesChoix : répartition sur 10 000 tirages', () => {
  let graine = 12345;
  const aleatoire = () => { graine = (graine * 1664525 + 1013904223) % 4294967296; return graine / 4294967296; };
  const q = question(5);
  const places = [0, 0, 0, 0];
  const presents = new Map();
  const N = 10000;
  for (let i = 0; i < N; i += 1) {
    const choix = tirerLesChoix({ question: q, choix: 4, aleatoire });
    places[choix.findIndex((c) => c.juste)] += 1;
    for (const c of choix) if (!c.juste) presents.set(c.texte, (presents.get(c.texte) ?? 0) + 1);
  }
  for (const n of places) assert.ok(Math.abs(n / N - 0.25) <= 0.03, `place ${n / N}`);
  for (const l of q.leurres) assert.ok(Math.abs(presents.get(l) / N - 0.6) <= 0.03, `${l} ${presents.get(l) / N}`);
});
