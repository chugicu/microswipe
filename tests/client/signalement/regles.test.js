// Tests 14 à 17 du lot 311 : règles pures du signalement, côté téléphone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerRegistreDesSignales, nettoyerSaisie, peutSignaler, TEXTES_DU_SIGNALEMENT } from '../../../client/signalement/regles.js';
import { lire } from '../design/aides-css.js';

test('14. nettoyerSaisie', () => {
  assert.deepEqual(nettoyerSaisie({ message: ' Message A\r\nsuite\n', reponseProposee: ' Réponse A ' }), { message: 'Message A\nsuite', reponseProposee: 'Réponse A' });
  assert.equal(nettoyerSaisie({ message: ' \n ', reponseProposee: 'Réponse A' }), null);
  assert.equal(nettoyerSaisie({ message: 'a'.repeat(1001), reponseProposee: '' }), null);
  assert.equal(nettoyerSaisie({ message: `${'a'.repeat(1000)} `, reponseProposee: '' }).message.length, 1000);
  assert.equal(nettoyerSaisie({ message: 'Message A', reponseProposee: 'a'.repeat(301) }), null);
  assert.equal(nettoyerSaisie({ message: 'Message A', reponseProposee: '  ' }).reponseProposee, '');
});

test('15. peutSignaler', () => {
  const vrai = { modeTest: false, origine: 'serveur', compte: 'compte-A' };
  assert.equal(peutSignaler(vrai), true);
  for (const faux of [{ modeTest: true }, { origine: 'fictif' }, { origine: null }, { compte: null }]) assert.equal(peutSignaler({ ...vrai, ...faux }), false);
});

test('16. TEXTES_DU_SIGNALEMENT : gelé, ceux du § 6.2', () => {
  const spec = lire('docs/specs/lot-311.md');
  const attendu = {};
  for (const ligne of spec.slice(spec.indexOf('### 6.2 Textes'), spec.indexOf('### 6.3')).split('\n').filter((l) => l.startsWith('| `'))) {
    const [cle, texte] = [...ligne.matchAll(/`([^`]*)`/g)].map((m) => m[1]);
    attendu[cle] = texte;
  }
  assert.deepEqual({ ...TEXTES_DU_SIGNALEMENT }, attendu);
  assert.ok(Object.isFrozen(TEXTES_DU_SIGNALEMENT) && TEXTES_DU_SIGNALEMENT.merci.length <= 32);
});

test('17. registre des signalées', () => {
  const r = creerRegistreDesSignales();
  r.marquer('p1', 'Q-000001');
  assert.deepEqual([r.estSignalee('p1', 'Q-000001'), r.estSignalee('p2', 'Q-000001'), r.estSignalee('p1', 'Q-000002')], [true, false, false]);
  r.oublier('p1');
  assert.equal(r.estSignalee('p1', 'Q-000001'), false);
});
