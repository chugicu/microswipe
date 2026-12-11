// Tests du chargeur du serveur pour Node (lot-301.md § 8, tests 1 et 2 ; écrits en avance par le lot 214).
import test from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerServeur } from './charger-serveur.js';

const ICI = dirname(fileURLToPath(import.meta.url));

test('1. chargerServeur rend les fonctions de serveur/logique/, qui s\'appellent d\'un fichier à l\'autre sans import', () => {
  const serveur = chargerServeur();
  assert.equal(typeof serveur.creerErreur, 'function');
  assert.equal(typeof serveur.texteDeCellule, 'function');
  assert.equal(typeof serveur.construirePaquet, 'function');
  // verifierStructure (paquets-filtre.js) lève par creerErreur (erreurs.js), trouvée dans la portée globale.
  assert.throws(() => serveur.verifierStructure({}), (erreur) => serveur.codeDeLErreur(erreur) === 'contenu_incomplet');
  assert.equal(globalThis.creerErreur, serveur.creerErreur);
  assert.equal(chargerServeur(), serveur, 'un second appel rend le même objet');
});

test('2. deux fichiers qui exportent le même nom → erreur nommant les deux fichiers', () => {
  assert.throws(() => chargerServeur(join(ICI, 'essai-doublons')), (erreur) =>
    /nomEnDouble/.test(erreur.message)
    && /essai-doublons\/premier\.js/.test(erreur.message)
    && /essai-doublons\/deuxieme\.js/.test(erreur.message));
});
