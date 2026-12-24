// Tests 1 à 5 du lot 303 : règles pures du compte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CLE_MAINTIEN, CLE_SESSION, INTERVALLE_MAINTIEN_MS, TEXTES_DU_COMPTE, ecrireSessionPartagee, estPerteDeSessionCarnetRea, etatDuCompte, ligneDuCompte, ligneDuVerrou,
  lireSessionPartagee, maintienDu, normaliserIdentifiant, texteBonjour,
} from '../../../client/compte/regles.js';
import { JETON_A, UTILISATEUR_A } from './aide.js';

test('1. normaliserIdentifiant ; textes gelés et égaux au § 6.2', () => {
  assert.equal(normaliserIdentifiant('  Prenom.Nom '), 'prenom.nom');
  assert.equal(normaliserIdentifiant('Pre nom .NOM'), 'prenom.nom');
  assert.equal(normaliserIdentifiant(null), '');
  assert.equal(normaliserIdentifiant(undefined), '');
  assert.ok(Object.isFrozen(TEXTES_DU_COMPTE));
  // Test 10 du lot 304 : textes du lot 303 sans `lienCompte` (comportement abandonné), plus ceux du lot 304.
  const lireTextes = (fichier, debut, fin) => {
    const spec = readFileSync(new URL(`../../../docs/specs/${fichier}`, import.meta.url), 'utf8');
    const section = spec.slice(spec.indexOf(debut), spec.indexOf(fin));
    const attendu = {};
    for (const ligne of section.split('\n')) {
      if (!ligne.startsWith('| `')) continue;
      const c = ligne.trim().slice(1, -1).split('|').map((x) => x.trim());
      const cles = [...c[0].matchAll(/`([A-Za-z0-9]+)`/g)].map((m) => m[1]);
      const textes = c[1].split(' / ');
      cles.forEach((cle, i) => { attendu[cle] = textes[i]; });
    }
    return attendu;
  };
  const du303 = lireTextes('lot-303.md', '### 6.2 Textes', "Un message d'erreur rendu");
  assert.ok('lienCompte' in du303);
  delete du303.lienCompte;
  const du304 = lireTextes('lot-304.md', '### 6.2 Textes', '`pasIdentiques` et `pasDeReseau`');
  const du309 = {
    texteReponsesEnAttente: "Des réponses attendent encore d'être envoyées. Elles partiront quand tu te reconnecteras sur ce téléphone.",
  };
  assert.deepEqual({ ...TEXTES_DU_COMPTE }, { ...du303, ...du304, ...du309 });
  assert.ok(!('lienCompte' in TEXTES_DU_COMPTE));
  assert.equal(CLE_SESSION, 'cr:session');
  assert.equal(CLE_MAINTIEN, 'maintien-session');
  assert.equal(INTERVALLE_MAINTIEN_MS, 86400000);
});

test('2. lireSessionPartagee et ecrireSessionPartagee', () => {
  const texte = JSON.stringify({ token: JETON_A, user: UTILISATEUR_A });
  const lue = lireSessionPartagee(texte);
  assert.deepEqual(lue, { jeton: JETON_A, compte: { id: 'compte-A', identifiant: 'prenom.a', prenom: 'Prénom A' }, utilisateur: UTILISATEUR_A });
  for (const mauvais of [null, '', 'pas du json', '{"token":"","user":{"id":"x"}}', '{"token":"t"}', '{"token":"t","user":{"id":""}}', '{"token":"t","user":{}}', '[]', '3']) {
    assert.equal(lireSessionPartagee(mauvais), null, String(mauvais));
  }
  assert.deepEqual(lireSessionPartagee('{"token":"t","user":{"id":"x"}}').compte, { id: 'x', identifiant: '', prenom: '' });
  const ecrit = ecrireSessionPartagee(JETON_A, UTILISATEUR_A);
  assert.equal(ecrit, `{"token":"${JETON_A}","user":${JSON.stringify(UTILISATEUR_A)}}`);
  assert.deepEqual(lireSessionPartagee(ecrit), lue);
});

test('3. etatDuCompte : les quatre états et leur priorité', () => {
  const s = { jeton: 'j' };
  assert.equal(etatDuCompte({ session: null, motDePasseProvisoire: true, verrouRequis: true }), 'deconnecte');
  assert.equal(etatDuCompte({ session: s, motDePasseProvisoire: true, verrouRequis: true }), 'provisoire');
  assert.equal(etatDuCompte({ session: s, motDePasseProvisoire: false, verrouRequis: true }), 'verrouille');
  assert.equal(etatDuCompte({ session: s, motDePasseProvisoire: false, verrouRequis: false }), 'connecte');
});

test('4. maintienDu : absent, illisible, futur, 23 h, 24 h, 25 h', () => {
  const maintenant = Date.parse('2026-12-12T12:00:00.000Z');
  const il = (heures) => new Date(maintenant - heures * 3600000).toISOString();
  assert.equal(maintienDu(undefined, maintenant), true);
  assert.equal(maintienDu('pas une date', maintenant), true);
  assert.equal(maintienDu(il(-1), maintenant), true);
  assert.equal(maintienDu(il(23), maintenant), false);
  assert.equal(maintienDu(il(24), maintenant), true);
  assert.equal(maintienDu(il(25), maintenant), true);
});

test('5. estPerteDeSessionCarnetRea, texteBonjour, ligneDuCompte, ligneDuVerrou', () => {
  assert.equal(estPerteDeSessionCarnetRea({ ok: false, err: 'auth' }), true);
  assert.equal(estPerteDeSessionCarnetRea({ ok: false, err: 'autre' }), false);
  assert.equal(estPerteDeSessionCarnetRea({ ok: true, err: 'auth' }), false);
  assert.equal(estPerteDeSessionCarnetRea(null), false);
  assert.equal(texteBonjour({ prenom: 'Prénom A', identifiant: 'prenom.a' }), 'Bonjour Prénom A');
  assert.equal(texteBonjour({ prenom: '', identifiant: 'prenom.a' }), 'Bonjour prenom.a');
  const appui = () => {};
  assert.deepEqual(ligneDuCompte({ identifiant: 'prenom.a' }, appui), { icone: 'compte', texte: 'Compte : prenom.a', surAppui: appui });
  assert.equal(ligneDuVerrou({ disponible: false, active: true }, appui), null);
  assert.equal(ligneDuVerrou({ disponible: true, active: true }, appui).texte, 'Déverrouillage par Face ID : activé');
  assert.equal(ligneDuVerrou({ disponible: true, active: false }, appui).texte, 'Déverrouillage par Face ID : désactivé');
  assert.equal(ligneDuVerrou({ disponible: true, active: false }, appui).icone, 'cadenas');
});
