// Tests du rapport et de la relecture (lot-305.md § 8.4, tests 28 à 31), sur le tableur fictif.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const {
  protegerTexte, comparerOngletEcrit, lignesDuRapport, resumerPourLeJournal, preparerConversion, tableurFictifDEssai,
  EN_TETES_DU_RAPPORT, attenduDuTableurFictif,
} = chargerServeur();

const MAINTENANT = '2026-12-01T00:00:00.000Z';
const prep = () => preparerConversion(tableurFictifDEssai(), MAINTENANT);

test('28. protegerTexte', () => {
  assert.equal(protegerTexte('=Valeur'), '\'=Valeur');
  for (const texte of ['Valeur', '-', '+1', '']) assert.equal(protegerTexte(texte), texte);
});

const attenduDEssai = () => ({ enTete: ['A', 'B', 'C'], lignes: [['a1', 'b1', '=c1'], ['a2', 'b2', 'c2']] });
const luDEssai = (enTete, lignes) => ({
  enTete,
  lignes: lignes.map((ligne, i) => ({ numero: i + 2, valeurs: Object.fromEntries(enTete.map((nom, j) => [nom, ligne[j]])) })),
});

test('29. comparerOngletEcrit', () => {
  const attendu = attenduDEssai();
  assert.deepEqual(comparerOngletEcrit(attendu, luDEssai(['A', 'B', 'C'], attendu.lignes), []), { identique: true, ecarts: [] });
  assert.equal(comparerOngletEcrit(attendu, luDEssai(['B', 'A', 'C'], attendu.lignes), []).identique, false);
  assert.equal(comparerOngletEcrit(attendu, luDEssai(['A', 'B', 'C'], attendu.lignes.slice(0, 1)), []).identique, false);
  const different = comparerOngletEcrit(attendu, luDEssai(['A', 'B', 'C'], [['a1', 'XXX', '=c1'], attendu.lignes[1]]), []);
  assert.equal(different.identique, false);
  assert.deepEqual(different.ecarts, [{ ligne: 2, colonne: 'B' }]);
  assert.equal(JSON.stringify(different).includes('XXX'), false);
  assert.equal(comparerOngletEcrit(attendu, luDEssai(['A', 'B', 'C'], [['a1', 'b1', '=c1'], ['a2', 'b2', 'autre']]), ['C']).identique, true);
  // Une cellule relue « =Valeur » contre l'attendu « =Valeur » est identique.
  assert.equal(comparerOngletEcrit({ enTete: ['A'], lignes: [['=Valeur']] }, luDEssai(['A'], [['=Valeur']]), []).identique, true);
  // Au plus vingt écarts.
  const beaucoup = { enTete: ['A'], lignes: Array.from({ length: 30 }, () => ['x']) };
  assert.equal(comparerOngletEcrit(beaucoup, luDEssai(['A'], beaucoup.lignes.map(() => ['y'])), []).ecarts.length, 20);
});

test('30. lignesDuRapport sur le tableur fictif', () => {
  const p = prep();
  const r = lignesDuRapport(p, 'analyse', MAINTENANT, false);
  assert.deepEqual(r.bilan.map((l) => l[0]), ['mode', 'date', 'convertible', 'ecrit', 'bloquants', 'ecarts', 'anomalies', 'a_faire']);
  assert.deepEqual(r.bilan.slice(0, 7).map((l) => l[1]), ['analyse', MAINTENANT, 'oui', 'non', '0', '2', String(p.signalements.filter((s) => s.gravite === 'anomalie').length)]);
  assert.equal(r.bilan[7][1], 'Saisir etoiles.seuil_1, etoiles.seuil_2 et etoiles.seuil_3 dans l\'onglet Reglages');
  const noms = tableurFictifDEssai().noms;
  assert.deepEqual(r.resume.map((l) => l[0]), noms);
  assert.deepEqual([...new Set(r.resume.map((l) => l[1]))].sort(), ['inconnu', 'non repris', 'repris']);
  const ligneDe = (nom) => r.resume.find((l) => l[0] === nom);
  assert.deepEqual(ligneDe('RN_specifiques').slice(2, 7), ['6', '1', '5', '1', '4']);
  assert.equal(ligneDe('RN_specifiques')[7], 'Colonne inconnue');
  assert.equal(ligneDe('RN_specifiques')[8], 'Clé (formule)');
  assert.deepEqual(ligneDe('Controles').slice(2), ['', '', '', '', '', '', '']);
  assert.equal(r.anomalies.length, p.signalements.length);
  assert.deepEqual(r.anomalies[0], [p.signalements[0].gravite, p.signalements[0].onglet, String(p.signalements[0].ligne), p.signalements[0].id, p.signalements[0].type, p.signalements[0].colonne, p.signalements[0].detail]);
  assert.deepEqual(r.libelles, [
    ['RN_communes', 'Groupe fictif', '1'], ['RN_specifiques', 'Bactérie Z', '1'], ['RN_specifiques', 'Bactérie C', '1'],
    ['RN_specifiques', 'bactérie a', '1'], ['Molecules_a_tester', 'Bactérie Z', '1'],
  ]);
  for (const nom of Object.keys(EN_TETES_DU_RAPPORT)) assert.ok(EN_TETES_DU_RAPPORT[nom].length > 0);
  for (const ligne of [...r.bilan, ...r.resume, ...r.anomalies, ...r.libelles]) for (const c of ligne) assert.equal(typeof c, 'string');
  // Un onglet manquant a sa ligne « manquant ».
  const t = tableurFictifDEssai();
  t.noms = t.noms.filter((n) => n !== 'Regles');
  delete t.matrices['Regles'];
  const sans = lignesDuRapport(preparerConversion(t, MAINTENANT), 'conversion', MAINTENANT, false);
  assert.deepEqual(sans.resume.at(-1).slice(0, 2), ['Regles', 'manquant']);
  assert.equal(sans.bilan[2][1], 'non');
  assert.equal(attenduDuTableurFictif(false).convertible, true);
});

test('31. resumerPourLeJournal : des nombres seulement, aucun texte du tableur', () => {
  const resume = resumerPourLeJournal(prep());
  for (const valeur of Object.values(resume)) assert.equal(typeof valeur, 'number');
  const texte = JSON.stringify(resume);
  for (const interdit of ['Bactérie', 'Valeur', 'Groupe fictif']) assert.equal(texte.includes(interdit), false, interdit);
  assert.equal(resume.ongletsRepris, 12);
  assert.equal(resume.lignesLues, 33);
});
