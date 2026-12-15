// Tests 1 à 4 du lot 307 : règles pures de la source du contenu (origine, déclencheurs, message, textes).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DELAI_CONTENU_MS,
  INTERVALLE_MIN_CONTENU_MS,
  ORIGINES,
  TEXTES_DU_CONTENU,
  contenuFictifForce,
  doitRedemander,
  estServiLocalement,
  etatDuMessage,
  origineDeLaSource,
} from '../../../client/contenu/regles-source.js';

test('1. estServiLocalement et contenuFictifForce (cas du test 11 du lot 214)', () => {
  for (const hostname of ['localhost', 'LOCALHOST', '127.0.0.1', '::1', '[::1]', 'mon-pc.local', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.20']) {
    assert.equal(estServiLocalement({ hostname }), true, hostname);
  }
  for (const hostname of ['chugicu.github.io', '172.15.0.1', '172.32.0.1', '192.169.1.1', '11.0.0.1', '.local', '', '999.168.1.1', 'localhost.exemple.fr']) {
    assert.equal(estServiLocalement({ hostname }), false, hostname);
  }
  assert.equal(estServiLocalement(), false);
  assert.equal(contenuFictifForce({ search: '?contenu=fictif' }), true);
  assert.equal(contenuFictifForce({ search: '?a=1&contenu=fictif' }), true);
  assert.equal(contenuFictifForce({ search: '?contenu=Fictif' }), false);
  assert.equal(contenuFictifForce({ search: '?contenu=reel' }), false);
  assert.equal(contenuFictifForce({ search: '' }), false);
  assert.equal(contenuFictifForce(), false);
});

test('2. origineDeLaSource', () => {
  assert.deepEqual([...ORIGINES], ['serveur', 'fictif']);
  assert.ok(Object.isFrozen(ORIGINES));
  assert.equal(origineDeLaSource({ hostname: 'localhost', search: '?contenu=fictif' }), 'fictif');
  assert.equal(origineDeLaSource({ hostname: '192.168.1.20', search: '?contenu=fictif' }), 'fictif');
  assert.equal(origineDeLaSource({ hostname: 'localhost', search: '' }), 'serveur');
  assert.equal(origineDeLaSource({ hostname: 'chugicu.github.io', search: '?contenu=fictif' }), 'serveur');
  assert.equal(origineDeLaSource({ hostname: 'localhost', search: '?contenu=Fictif' }), 'serveur');
  assert.equal(origineDeLaSource(undefined), 'serveur');
  assert.equal(DELAI_CONTENU_MS, 60000);
});

test('3. doitRedemander', () => {
  const base = { dernierEssaiMs: null, maintenantMs: 10_000_000, dernierResultat: null };
  for (const raison of ['demarrage', 'demande', 'reessayer']) {
    assert.equal(doitRedemander({ ...base, raison, dernierEssaiMs: base.maintenantMs - 1 }), true, raison);
  }
  assert.equal(doitRedemander({ ...base, raison: 'premier-plan' }), true, 'jamais essayé');
  const essai = base.maintenantMs - (INTERVALLE_MIN_CONTENU_MS - 1000);
  assert.equal(doitRedemander({ ...base, raison: 'premier-plan', dernierEssaiMs: essai }), false, '14 min 59 s');
  assert.equal(doitRedemander({ ...base, raison: 'premier-plan', dernierEssaiMs: base.maintenantMs - INTERVALLE_MIN_CONTENU_MS }), true, '15 min');
  assert.equal(doitRedemander({ ...base, raison: 'en-ligne', dernierResultat: { motif: 'source_indisponible' } }), true);
  assert.equal(doitRedemander({ ...base, raison: 'en-ligne', dernierResultat: { motif: 'a_jour' } }), false);
  assert.equal(doitRedemander({ ...base, raison: 'en-ligne', dernierResultat: { motif: 'refus' } }), false);
  assert.equal(doitRedemander({ ...base, raison: 'en-ligne' }), false);
  assert.equal(doitRedemander({ ...base, raison: 'inconnue' }), false);
});

test('4. etatDuMessage et TEXTES_DU_CONTENU', () => {
  assert.equal(etatDuMessage({ present: true, enCours: true, dernierResultat: null }), null);
  assert.equal(etatDuMessage({ present: false, enCours: true, dernierResultat: { motif: 'refus' } }), 'chargement');
  assert.equal(etatDuMessage({ present: false, enCours: false, dernierResultat: null }), 'chargement');
  assert.equal(etatDuMessage({ present: false, enCours: false, dernierResultat: { motif: 'source_indisponible' } }), 'reseau');
  assert.equal(etatDuMessage({ present: false, enCours: false, dernierResultat: { motif: 'refus' } }), 'indisponible');
  assert.equal(etatDuMessage({ present: false, enCours: false, dernierResultat: { motif: 'paquet_mal_forme' } }), 'indisponible');
  assert.ok(Object.isFrozen(TEXTES_DU_CONTENU));
  assert.deepEqual({ ...TEXTES_DU_CONTENU }, {
    chargement: 'Chargement du contenu…',
    reseau: "Le contenu n'a pas pu être chargé. Vérifie ton réseau, puis réessaie.",
    indisponible: "Le contenu n'est pas disponible pour le moment. Réessaie plus tard.",
    boutonReessayer: 'Réessayer',
  });
  const source = readFileSync(new URL('../../../client/contenu/regles-source.js', import.meta.url), 'utf8');
  for (const interdit of ['document', 'window', 'location', 'navigator', 'Date', 'import(']) {
    assert.ok(!source.replace(/^\/\/.*$/gm, '').includes(interdit), interdit);
  }
});
