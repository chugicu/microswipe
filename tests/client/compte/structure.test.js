// Tests 23 à 27 du lot 303 : structure du dépôt (localStorage, fetch, COMPTE_LOCAL, console, coquille). Recherches dans le texte des fichiers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fichiersDe, lire, retirerCommentairesJs } from '../design/aides-css.js';
import { VERSION_CLIENT } from '../../../client/version.js';

const require = createRequire(import.meta.url);
const { FICHIERS_DE_LA_COQUILLE } = require('../../../client/coquille/sw/regles-sw.js');
const JS = fichiersDe('client').filter((f) => f.endsWith('.js'));
const sans = (f) => retirerCommentairesJs(lire(f));

test('23. localStorage seulement dans session-partagee.js et unlock.js ; sessionStorage nulle part ; seules les quatre clés', () => {
  const avec = JS.filter((f) => /localStorage/.test(sans(f))).sort();
  assert.deepEqual(avec, ['client/compte/session-partagee.js', 'client/compte/unlock.js']);
  for (const f of fichiersDe('client')) assert.ok(!/sessionStorage/.test(lire(f)), `${f} : sessionStorage`);
  const cles = new Set();
  for (const f of avec) for (const m of lire(f).matchAll(/['"`](cr:[A-Za-z]+)['"`]/g)) cles.add(m[1]);
  // session-partagee.js lit la clé par la constante CLE_SESSION (regles.js) : on la compte avec les trois de unlock.js.
  for (const m of lire('client/compte/regles.js').matchAll(/['"`](cr:[A-Za-z]+)['"`]/g)) cles.add(m[1]);
  assert.deepEqual([...cles].sort(), ['cr:session', 'cr:unlock', 'cr:unlockAsked', 'cr:unlockAt']);
});

test('24. unlock.js : clés et délai de grâce, empreinte inchangée depuis la copie', () => {
  const texte = lire('client/compte/unlock.js');
  for (const cle of ["'cr:unlock'", "'cr:unlockAt'", "'cr:unlockAsked'", 'GRACE_MS = 5 * 60 * 1000']) assert.ok(texte.includes(cle), cle);
  const empreinte = createHash('sha256').update(readFileSync(new URL('../../../client/compte/unlock.js', import.meta.url))).digest('hex');
  // Empreinte de la copie de js/unlock.js de Carnet Réa, identique à celle d'EchoLearn (12 décembre 2026 → notée dans PROGRESS.md).
  assert.equal(empreinte, 'b322763beb3b45f21a0b0ecca2d9e1f8e2f7a4b0477466d912ddb20dbe54c2b0');
  assert.ok(lire('PROGRESS.md').includes(empreinte), 'l\'empreinte est notée dans PROGRESS.md');
});

test('25. fetch( seulement dans les deux modules d\'appel ; ADRESSE_CARNET_REA lue par appel-carnet-rea.js seulement', () => {
  const avec = JS.filter((f) => /\bfetch\(/.test(sans(f))).sort();
  // Lot 713 : chargeur.js ne demande que les fichiers de sons de l'appli elle-même (tests 9 et 13 du lot).
  assert.deepEqual(avec, ['client/reseau/appel-carnet-rea.js', 'client/reseau/appel-serveur.js', 'client/son/chargeur.js']);
  const lecteurs = JS.filter((f) => /\bADRESSE_CARNET_REA\b/.test(sans(f))).sort();
  assert.deepEqual(lecteurs, ['client/config.js', 'client/reseau/appel-carnet-rea.js']);
});

test('26. COMPTE_LOCAL et droitProvisoire n\'existent plus ; le compte \'local\' n\'apparaît que dans l\'effacement', () => {
  for (const f of JS) {
    const texte = sans(f);
    assert.ok(!/COMPTE_LOCAL|droitProvisoire/.test(texte), `${f} : COMPTE_LOCAL ou droitProvisoire`);
    if (f !== 'client/compte/demarrage.js') assert.ok(!/['"`]local['"`]/.test(texte), `${f} : compte 'local'`);
  }
});

test('27. aucun jeton, mot de passe ni réponse dans la console ; fichiers dans la coquille ; versions égales', () => {
  for (const f of fichiersDe('client/compte').filter((x) => x.endsWith('.js'))) {
    for (const appel of sans(f).matchAll(/console\.[a-z]+\(([^)]*)\)/g)) {
      assert.ok(!/password|token|jeton|motDePasse|reponse|requete/i.test(appel[1]), `${f} : ${appel[0]}`);
    }
  }
  for (const f of [...fichiersDe('client/compte'), 'client/reseau/appel-carnet-rea.js']) assert.ok(FICHIERS_DE_LA_COQUILLE.includes(f), `absent de la coquille : ${f}`);
  assert.ok(!sans('client/reseau/appel-carnet-rea.js').includes('console.'));
  const sw = lire('sw.js').match(/VERSION_DE_LA_COQUILLE = (\d+);/)[1];
  assert.equal(Number(sw), VERSION_CLIENT);
  assert.ok(existsSync(new URL('../../../client/compte/compte.css', import.meta.url)));
});

test('11 (lot 304). inscription : rien de personnel dans la console ; `autonome` et `register` seulement dans regles.js ; lien d\'inscription sans Carnet Réa Web', () => {
  for (const f of fichiersDe('client/compte').filter((x) => x.endsWith('.js'))) {
    for (const appel of sans(f).matchAll(/console\.[a-z]+\(([^)]*)\)/g)) {
      assert.ok(!/prenom|nom\b|email|password|requeteInscription/i.test(appel[1]), `${f} : ${appel[0]}`);
    }
  }
  const avecAutonome = JS.filter((f) => /autonome/.test(sans(f))).sort();
  assert.deepEqual(avecAutonome, ['client/compte/regles.js']);
  const avecRegister = JS.filter((f) => /['"`]register['"`]/.test(sans(f))).sort();
  assert.deepEqual(avecRegister, ['client/compte/regles.js']);
  // Le lien « Mot de passe oublié » garde l'adresse web ; l'inscription ne s'en sert plus.
  const ecrans = sans('client/compte/ecrans.js');
  assert.equal([...ecrans.matchAll(/ADRESSE_CARNET_REA_WEB/g)].length, 2); // import + lien du mot de passe oublié
  assert.ok(!/lienInscription[^\n]*ADRESSE_CARNET_REA_WEB/.test(ecrans));
  assert.ok(!/lienCompte/.test(JS.map((f) => sans(f)).join('\n')));
  const sw = lire('sw.js').match(/VERSION_DE_LA_COQUILLE = (\d+);/)[1];
  assert.equal(Number(sw), VERSION_CLIENT);
});
