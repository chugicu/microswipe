// Tests 17 à 19 du lot 207 : section `sources` du paquet (forme, index, jeu fictif). Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { CLES_DU_PAQUET, controlerFormeDuPaquet, SECTIONS_DE_LIGNES } from '../../../../client/contenu/forme-du-paquet.js';
import { LIGNES_SOURCES, VERSION_CONTENU } from '../../../../client/donnees-fictives/lignes-fictives.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';

test('17. forme du paquet : sources dans les clés et les sections, défauts attendus', () => {
  assert.equal(CLES_DU_PAQUET.at(-1), 'sources');
  assert.ok(SECTIONS_DE_LIGNES.includes('sources'));
  assert.deepEqual(controlerFormeDuPaquet(paquetInternesFictif()), []);
  assert.deepEqual(controlerFormeDuPaquet(paquetAdminFictif()), []);
  const sans = paquetInternesFictif();
  delete sans.sources;
  assert.deepEqual(controlerFormeDuPaquet(sans), [{ regle: 'cle_manquante', chemin: 'sources' }]);
  const pasUneListe = paquetInternesFictif();
  pasUneListe.sources = { S1: 'x' };
  assert.deepEqual(controlerFormeDuPaquet(pasUneListe), [{ regle: 'section', chemin: 'sources' }]);
  const reservee = paquetInternesFictif();
  reservee.sources[0].Statut = 'Validé';
  assert.deepEqual(controlerFormeDuPaquet(reservee), [{ regle: 'colonne_reservee', chemin: 'sources/S1/Statut' }]);
  const nonTexte = paquetInternesFictif();
  nonTexte.sources[1].Version = 2;
  assert.deepEqual(controlerFormeDuPaquet(nonTexte), [{ regle: 'valeur_non_texte', chemin: 'sources/S2/Version' }]);
});

test('18. indexerPaquet : sourcesParId (S1, S2), première ligne en cas de doublon, Map vide sans section, reste inchangé', () => {
  const paquet = paquetInternesFictif();
  const index = indexerPaquet(paquet);
  assert.deepEqual([...index.sourcesParId.keys()], ['S1', 'S2']);
  assert.equal(index.sourcesParId.get('S2').Source, 'Autre référentiel fictif');
  const doublon = paquetInternesFictif();
  doublon.sources.push({ ID: 'S1', Source: 'Doublon fictif', Version: '9' });
  assert.equal(indexerPaquet(doublon).sourcesParId.get('S1').Source, 'Référentiel fictif');
  const sans = paquetInternesFictif();
  delete sans.sources;
  const indexSans = indexerPaquet(sans);
  assert.equal(indexSans.sourcesParId.size, 0);
  const { sourcesParId: a, ...autresAvec } = index;
  const { sourcesParId: b, ...autresSans } = indexSans;
  void a; void b;
  assert.deepEqual(Object.keys(autresAvec), Object.keys(autresSans));
  assert.deepEqual(autresSans.questionsParId, autresAvec.questionsParId);
  assert.deepEqual(autresSans.faitsParCle, autresAvec.faitsParCle);
  assert.deepEqual(autresSans.niveaux, autresAvec.niveaux);
});

// Empreintes du jeu fictif en version 11, calculées sur le commit précédant le lot : tout sauf `sources`, `versionContenu` et `contenu.version`.
const EMPREINTES_V11 = {
  // Version 13 : seul le seuil du boss MON-01 (90 → 25) change ; empreintes recalculées.
  internes: '8ea012774b421d88633cdd01820af2f037d886078fc4f99793e3fa7b42db48cc',
  admin: '76a96490615a98efe8d3b1b3d8169385c0e8a6c90689eda0cd56cd97b56d1d45',
  reglages: '95a0c9f6a41d7a4c39c1a9c3fd961aaa48bc157c1a03c0397d98464eaf064ed7',
};
const empreinte = (o) => createHash('sha256').update(JSON.stringify(o)).digest('hex');

test('19. jeu fictif : version 12, lignes Sources fictives, aucune autre ligne changée', () => {
  assert.equal(VERSION_CONTENU, 13);
  assert.deepEqual(LIGNES_SOURCES.map((l) => [l.ID, l.Source, l.Version]), [['S1', 'Référentiel fictif', '1'], ['S2', 'Autre référentiel fictif', '2']]);
  for (const ligne of LIGNES_SOURCES) assert.deepEqual(Object.keys(ligne), ['ID', 'Source', 'Version']);
  for (const [nom, fabrique] of [['internes', paquetInternesFictif], ['admin', paquetAdminFictif]]) {
    const { versionContenu, reglages, sources, ...reste } = fabrique();
    const { 'contenu.version': v, ...autresReglages } = reglages;
    assert.equal(versionContenu, 13);
    assert.equal(v, '13');
    assert.equal(empreinte(reste), EMPREINTES_V11[nom], `${nom} : autres sections inchangées`);
    assert.equal(empreinte(autresReglages), EMPREINTES_V11.reglages);
    assert.deepEqual(sources.map((l) => l.ID), ['S1', 'S2']);
    for (const l of sources) assert.match(`${l.Source} ${l.Version}`, /^(Autre )?référentiel fictif \d$/i);
  }
});
