// Tests 1 à 6 du lot 211 : textes, clé `revelation` des Réglages, nuances d'un niveau, lien de la fiche, action de fin. Jeu fictif seulement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { texteDesSources } from '../../../client/jeu/fin/regles-fin.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import {
  actionDeFin, lienNuanceDisponible, lireReglagesDeRevelation, nuancesDuNiveau, TEXTES_DE_LA_REVELATION, TYPE_REVELATION,
} from '../../../client/revelation/regles.js';

const internes = () => indexerPaquet(gelerEnProfondeur(paquetInternesFictif()));
const admin = () => indexerPaquet(gelerEnProfondeur(paquetAdminFictif()));
const REVELATION = 'NIV-0013';

test('1. TEXTES_DE_LA_REVELATION gelé, clés et textes du § 6.2 ; TYPE_REVELATION', () => {
  assert.ok(Object.isFrozen(TEXTES_DE_LA_REVELATION));
  assert.deepEqual({ ...TEXTES_DE_LA_REVELATION }, { boutonFin: 'Nouvelle nuance', titreFeuille: 'Nouvelle nuance', lienFiche: 'Revoir la nuance' });
  assert.equal(TYPE_REVELATION, 'révélation');
});

test('2. lireReglagesDeRevelation : bloc fictif, absente, illisible, doublon', () => {
  const ligne = internes().niveauxParId.get(REVELATION);
  assert.deepEqual(lireReglagesDeRevelation(ligne['Réglages']), {
    faits: [{ onglet: 'Notions', identifiant: 'NOT-0001' }, { onglet: 'Notions', identifiant: 'NOT-0002' }],
    colonne: 'Énoncé du fait',
  });
  const avec = (revelation) => JSON.stringify({ v: 1, qcu: { choix: 4 }, revelation });
  for (const brut of ['', '   ', '{ pas du JSON', JSON.stringify({ v: 1, qcu: { choix: 4 } }), null, undefined]) {
    assert.deepEqual(lireReglagesDeRevelation(brut), { motif: 'revelation_absente' }, String(brut));
  }
  const illisibles = [
    avec({ faits: [], colonne: 'Colonne' }),
    avec({ faits: ['A:1', 'A:2', 'A:3', 'A:4', 'A:5', 'A:6'], colonne: 'Colonne' }),
    avec({ faits: 'Notions:NOT-0001', colonne: 'Colonne' }),
    avec({ faits: ['Notions'], colonne: 'Colonne' }),
    avec({ faits: ['Notions:'], colonne: 'Colonne' }),
    avec({ faits: ['Notions:NOT:0001'], colonne: 'Colonne' }),
    avec({ faits: ['Questions:Q-000001'], colonne: 'Colonne' }),
    avec({ faits: ['Notions:NOT-0001'], colonne: '' }),
    avec({ faits: ['Notions:NOT-0001'], colonne: '   ' }),
    avec({ faits: ['Notions:NOT-0001'] }),
    avec({ faits: [7], colonne: 'Colonne' }),
    avec('Notions:NOT-0001'),
  ];
  for (const brut of illisibles) assert.deepEqual(lireReglagesDeRevelation(brut), { motif: 'revelation_illisible' }, brut);
  // Cinq références : la borne haute est permise ; un doublon est retiré (le premier gardé) ; une autre clé est ignorée.
  assert.equal(lireReglagesDeRevelation(avec({ faits: ['A:1', 'A:2', 'A:3', 'A:4', 'A:5'], colonne: 'C' })).faits.length, 5);
  assert.deepEqual(lireReglagesDeRevelation(avec({ faits: [' Notions : NOT-0001 ', 'Notions:NOT-0001', 'Autre:X'], colonne: ' Colonne ', autre: 1 })), {
    faits: [{ onglet: 'Notions', identifiant: 'NOT-0001' }, { onglet: 'Autre', identifiant: 'X' }],
    colonne: 'Colonne',
  });
});

test('3. nuancesDuNiveau, paquet « internes » : une seule nuance, sa source, résultat gelé', () => {
  const r = nuancesDuNiveau({ index: internes(), idNiveau: REVELATION });
  assert.equal(r.motif, null);
  assert.deepEqual(r.nuances.map((n) => n.texte), ['Nuance fictive 1']);
  assert.equal(texteDesSources(r.nuances[0].sources), 'Référentiel fictif 1, p. 7');
  assert.ok(Object.isFrozen(r) && Object.isFrozen(r.nuances) && Object.isFrozen(r.nuances[0]) && Object.isFrozen(r.nuances[0].sources));
});

test('4. nuancesDuNiveau, paquet « admin », niveau normal ou inconnu, nuance non servie', () => {
  const a = nuancesDuNiveau({ index: admin(), idNiveau: REVELATION });
  assert.deepEqual(a.nuances.map((n) => n.texte), ['Nuance fictive 1', 'Nuance fictive 2']);
  assert.equal(a.motif, null);
  assert.deepEqual(nuancesDuNiveau({ index: internes(), idNiveau: 'NIV-0001' }), { nuances: [], motif: 'pas_une_revelation' });
  assert.deepEqual(nuancesDuNiveau({ index: internes(), idNiveau: 'NIV-9999' }), { nuances: [], motif: 'pas_une_revelation' });
  assert.deepEqual(nuancesDuNiveau({ index: null, idNiveau: REVELATION }), { nuances: [], motif: 'pas_une_revelation' });
  // Copie sans NOT-0001 (et NOT-0002 sans colonne servie, comme dans « internes »).
  const p = paquetInternesFictif();
  p.faits.Notions = p.faits.Notions.filter((l) => l.ID !== 'NOT-0001');
  assert.deepEqual(nuancesDuNiveau({ index: indexerPaquet(p), idNiveau: REVELATION }), { nuances: [], motif: 'nuance_non_servie' });
  // Clé absente ou illisible : le motif de la lecture.
  const sansCle = paquetInternesFictif();
  const n = sansCle.niveaux.find((l) => l.ID === REVELATION);
  n['Réglages'] = JSON.stringify({ v: 1, qcu: { choix: 4 } });
  assert.equal(nuancesDuNiveau({ index: indexerPaquet(sansCle), idNiveau: REVELATION }).motif, 'revelation_absente');
  n['Réglages'] = JSON.stringify({ v: 1, revelation: { faits: [] } });
  assert.equal(nuancesDuNiveau({ index: indexerPaquet(sansCle), idNiveau: REVELATION }).motif, 'revelation_illisible');
  // Un niveau normal qui porterait la clé : ignorée (seul le Type compte).
  const normal = paquetAdminFictif();
  normal.niveaux.find((l) => l.ID === REVELATION).Type = 'normal';
  assert.equal(nuancesDuNiveau({ index: indexerPaquet(normal), idNiveau: REVELATION }).motif, 'pas_une_revelation');
});

const etatAvec = (meilleurScore) => ({ mondes: [{ monde: 'MON-01', niveaux: [{ niveau: REVELATION, meilleurScore }, { niveau: 'NIV-0001', meilleurScore: 1 }] }] });

test('5. lienNuanceDisponible', () => {
  const index = internes();
  const source = (meilleurScore, apparence = 'normale', idx = index) => ({ index: idx, etat: etatAvec(meilleurScore), apparence });
  assert.equal(lienNuanceDisponible({ source: source(null), idNiveau: REVELATION }), false, 'jamais joué');
  assert.equal(lienNuanceDisponible({ source: source(undefined), idNiveau: REVELATION }), false, 'jamais joué');
  assert.equal(lienNuanceDisponible({ source: source(0), idNiveau: REVELATION }), true, 'partie terminée à 0 %');
  assert.equal(lienNuanceDisponible({ source: source(0.5), idNiveau: REVELATION }), true);
  assert.equal(lienNuanceDisponible({ source: source(null, 'test', admin()), idNiveau: REVELATION }), true, 'apparence test, jamais joué');
  assert.equal(lienNuanceDisponible({ source: source(1), idNiveau: 'NIV-0001' }), false, 'sans nuance');
  assert.equal(lienNuanceDisponible({ source: null, idNiveau: REVELATION }), false);
  assert.equal(lienNuanceDisponible({ source: { index, etat: { mondes: [] }, apparence: 'test' }, idNiveau: REVELATION }), false, 'absent de l’état');
});

test('6. actionDeFin', () => {
  const index = internes();
  assert.deepEqual(actionDeFin({ etat: {}, contexte: { niveau: REVELATION }, index }), { texte: 'Nouvelle nuance', icone: 'loupe' });
  assert.deepEqual(actionDeFin({ etat: { modeTest: true }, contexte: { niveau: REVELATION }, index }), { texte: 'Nouvelle nuance', icone: 'loupe' });
  assert.equal(actionDeFin({ etat: {}, contexte: { niveau: 'NIV-0003' }, index }), null);
  const p = paquetInternesFictif();
  p.faits.Notions = [];
  assert.equal(actionDeFin({ etat: {}, contexte: { niveau: REVELATION }, index: indexerPaquet(p) }), null);
});
