// Test 11 du lot 216 : structure (stockage, collection et jeu intacts, règles sans page, carte jamais redessinée, démarrage, coquille, versions).
import test from 'node:test';
import assert from 'node:assert/strict';
import { VERSION_CLIENT } from '../../../client/version.js';
import { fichiersDe, lire, retirerCommentairesJs } from '../design/aides-css.js';

const sans = (f) => retirerCommentairesJs(lire(f));
const DU_LOT = [...fichiersDe('client/style'), 'client/design/objets-cartoon.js', 'client/design/style-des-dessins.js'];

test('11. structure du lot 216', () => {
  assert.equal(DU_LOT.length, 7);
  for (const f of DU_LOT) assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(lire(f)), f);
  for (const f of ['bestiaire', 'fiche', 'jeu'].flatMap((d) => fichiersDe(`client/${d}`))) {
    assert.ok(!/style-des-dessins|objets-cartoon/.test(lire(f)), f);
  }
  for (const f of ['client/style/regles.js', 'client/style/suivi.js']) assert.ok(!/\bdocument\b|\bwindow\b/.test(sans(f)), f);

  const ecouteur = /addEventListener\('style-change', \(\) => \{([\s\S]*?)\n {2}\}\);/.exec(sans('client/carte/carte.js'))[1];
  assert.match(ecouteur, /dessinerLesObjets\(/);
  assert.ok(!/\bdessiner\b/.test(ecouteur), 'la carte entière est redessinée');

  assert.match(lire('client/demarrage.js'), /DEMARRAGES_BRANCHES = \[[^\]]*, demarrerVibration, demarrerStyle(, demarrerSynchronisation(, demarrerEtatDeLInterne(, demarrerSignalement)?)?)?\];/);
  const coquille = lire('client/coquille/sw/regles-sw.js');
  for (const f of DU_LOT) assert.ok(coquille.includes(`'${f}'`), `${f} absent de la coquille`);
  assert.equal(Number(/VERSION_DE_LA_COQUILLE = (\d+)/.exec(lire('sw.js'))[1]), VERSION_CLIENT);
});
