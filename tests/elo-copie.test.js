// Test 22 du lot 402 : le moteur ELO du téléphone est la copie exacte de celui du serveur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as client from '../client/elo/moteur.js';
import { E } from './serveur/elo-donnees-de-test.js';

const DEBUT = '// >>> moteur ELO : début du corps commun';
const FIN = '// <<< moteur ELO : fin du corps commun';

function corps(chemin) {
  const texte = readFileSync(new URL(`../${chemin}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  for (const repere of [DEBUT, FIN]) assert.equal(texte.split(repere).length, 2, `${chemin} : ${repere}`);
  return texte.slice(texte.indexOf(DEBUT), texte.indexOf(FIN));
}

test('22. même corps, mêmes noms, même calcul', () => {
  assert.equal(corps('client/elo/moteur.js'), corps('serveur/logique/elo.js'), 'corrige serveur/logique/elo.js, puis recopie');
  assert.deepEqual(Object.keys(client).sort(), Object.keys(E).sort());
  assert.equal(client.probabiliteDeReussite(1000, 1000, 0.5), 0.75);
});
