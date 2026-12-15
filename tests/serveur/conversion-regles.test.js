// Tests des fonctions pures de la conversion (lot-305.md § 8.3, tests 7 à 27), sur le tableur fictif.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const S = chargerServeur();
const {
  classerLesOnglets, lireOngletDuTableur, formaterIdentifiant, prochainNumero, aLaFormeDUnIdentifiant, motsDUneCellule,
  chercherIdEspece, indexerLesEspeces, convertirUnOnglet, preparerConversion, tableurFictifDEssai, attenduDuTableurFictif,
  PLAN_DE_CONVERSION, enTeteCibleDe,
} = S;

const MAINTENANT = '2026-12-01T00:00:00.000Z';
const copie = () => structuredClone(tableurFictifDEssai());
const entree = (nom) => PLAN_DE_CONVERSION.find((e) => e.onglet === nom);
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const preparation = (tableur = tableurFictifDEssai()) => preparerConversion(tableur, MAINTENANT);
const onglet = (prep, nom) => prep.onglets.find((o) => o.onglet === nom);
const lignesEnObjets = (resultat) => resultat.lignes.map((ligne) => Object.fromEntries(resultat.enTete.map((nom, i) => [nom, ligne[i]])));
const parId = (prep, nom) => Object.fromEntries(lignesEnObjets(onglet(prep, nom)).map((l) => [l.ID, l]));
const types = (signalements) => signalements.map((s) => s.id + '|' + s.type).sort();

test('7. classerLesOnglets sur le tableur fictif, puis sans Regles', () => {
  const t = tableurFictifDEssai();
  const c = classerLesOnglets(t.noms);
  assert.equal(c.repris.length, 12);
  assert.deepEqual(c.nonRepris, ['Lisez-moi', 'RN_matrice', 'Antibiogrammes_vue', 'Ecarts_ancien_tableur', 'Controles']);
  assert.deepEqual(c.inconnus, ['Onglet inconnu']);
  assert.deepEqual(c.manquants, []);
  assert.deepEqual(classerLesOnglets(t.noms.filter((n) => n !== 'Regles')).manquants, ['Regles']);
});

test('8. lireOngletDuTableur : en-tête à la ligne 4, numéros dès 5, ligne vide, doublons, matrice courte, cellule d\'en-tête vide', () => {
  const matrice = [['t'], ['d'], [''], ['A', 'B', '', 'A'], ['x', 1, 'y', 'z'], ['', '', '', ''], ['u']];
  const lu = lireOngletDuTableur(matrice);
  assert.deepEqual(lu.enTete, ['A', 'B', '', 'A']);
  assert.deepEqual(lu.enDouble, ['A']);
  assert.deepEqual(lu.lignes.map((l) => l.numero), [5, 6, 7]);
  assert.deepEqual(lu.lignes.map((l) => l.vide), [false, true, false]);
  assert.deepEqual(Object.keys(lu.lignes[0].cellules), ['A', 'B']);
  assert.equal(lu.lignes[0].cellules.B, 1);
  assert.deepEqual(lireOngletDuTableur([['t'], ['d'], ['']]).enTete, []);
});

test('9. formaterIdentifiant', () => {
  assert.equal(formaterIdentifiant('ABL-', 3, 1), 'ABL-001');
  assert.equal(formaterIdentifiant('ABL-', 3, 252), 'ABL-252');
  assert.equal(formaterIdentifiant('ABL-', 3, 1000), 'ABL-1000');
  assert.equal(formaterIdentifiant('VOC-', 2, 7), 'VOC-07');
  for (const numero of [0, -1, 1.5]) assert.equal(code(() => formaterIdentifiant('ABL-', 3, numero)), 'erreur_interne');
});

test('10. prochainNumero', () => {
  assert.equal(prochainNumero([], 'ABL-'), 1);
  assert.equal(prochainNumero(['ABL-001', 'ABL-010', 'VOC-99', 'ABL-x'], 'ABL-'), 11);
});

test('11. aLaFormeDUnIdentifiant', () => {
  for (const bon of ['RNS-001', 'S1', 'ENT-01']) assert.equal(aLaFormeDUnIdentifiant(bon), true, bon);
  for (const mauvais of ['pe-2', 'RNS 001', 'RNS-001:', 'A;B', '']) assert.equal(aLaFormeDUnIdentifiant(mauvais), false, mauvais);
});

test('12. motsDUneCellule', () => {
  assert.deepEqual(motsDUneCellule('S1'), ['S1']);
  assert.deepEqual(motsDUneCellule('S1 p.34'), ['S1', 'p', '34']);
  assert.deepEqual(motsDUneCellule('S1 ; S8'), ['S1', 'S8']);
  assert.deepEqual(motsDUneCellule('—'), []);
  assert.deepEqual(motsDUneCellule('S10'), ['S10']);
});

test('13. chercherIdEspece', () => {
  const index = indexerLesEspeces([
    { ID: 'ENT-01', 'Taxon (libellé CASFM)': 'Bactérie A' },
    { ID: 'CGP-01', 'Taxon (libellé CASFM)': 'Bactérie C' },
    { ID: 'CGP-02', 'Taxon (libellé CASFM)': 'Bactérie C' },
  ]);
  assert.equal(chercherIdEspece('Bactérie A', index), 'ENT-01');
  assert.equal(chercherIdEspece('Bactérie C', index), null);
  assert.equal(chercherIdEspece('Bactérie Z', index), null);
  assert.equal(chercherIdEspece('bactérie a', index), null);
  assert.equal(chercherIdEspece('constructor', index), null);
  assert.deepEqual(index.identifiants, ['ENT-01', 'CGP-01', 'CGP-02']);
});

test('14. ID espèce : valeurs attendues ; une valeur saisie n\'est jamais remplacée', () => {
  const prep = preparation();
  const attendu = attenduDuTableurFictif(false).idEspece;
  for (const nom of ['RN_communes', 'RN_specifiques', 'Molecules_a_tester']) {
    for (const [id, ligne] of Object.entries(parId(prep, nom))) {
      assert.equal(ligne['ID espèce'], attendu[id] || '', id);
    }
  }
  // RNC-02 cite Groupe fictif et a saisi ENT-99 : la valeur reste, aucun rapprochement.
  assert.equal(parId(prep, 'RN_communes')['RNC-02']['ID espèce'], 'ENT-99');
});

test('15. rubrique inconnue ignorée', () => {
  const prep = preparation();
  const r = onglet(prep, 'RN_specifiques');
  assert.deepEqual(r.colonnesIgnorees, ['Colonne inconnue']);
  assert.deepEqual(r.colonnesEcartees, ['Clé (formule)']);
  assert.deepEqual(r.enTete, enTeteCibleDe(entree('RN_specifiques')));
  assert.equal(r.signalements.some((s) => s.colonne === 'Colonne inconnue' || s.colonne === 'Clé (formule)'), false);
  assert.equal(JSON.stringify({ onglets: prep.onglets, signalements: prep.signalements }).includes('Onglet inconnu'), false);
  assert.deepEqual(onglet(prep, 'Concentrations_critiques').colonnesEcartees, ['Écart CASFM / EUCAST (formule)']);
});

test('16. colonnes du tableur dans un autre ordre : mêmes lignes cibles', () => {
  const t = copie();
  const matrice = t.matrices['Posologies_CASFM'];
  const permuter = (ligne) => { const [a, ...reste] = ligne; return [...reste.reverse(), a]; };
  t.matrices['Posologies_CASFM'] = matrice.map((ligne, i) => (i < 3 ? ligne : permuter(ligne)));
  assert.deepEqual(onglet(preparation(t), 'Posologies_CASFM').lignes, onglet(preparation(), 'Posologies_CASFM').lignes);
});

test('17. ligne S7 : écartée, signalée, absente des identifiants de sources', () => {
  const prep = preparation();
  const sources = onglet(prep, 'Sources');
  assert.deepEqual(lignesEnObjets(sources).map((l) => l.ID), ['S1', 'S2']);
  assert.deepEqual(sources.signalements.map((s) => [s.id, s.type, s.gravite]), [['S7', 'ligne_ecartee_par_le_plan', 'ecart']]);
});

test('18. sources : exactement les signalements attendus', () => {
  const prep = preparation();
  const attendu = [];
  for (const [nom, a] of Object.entries(attenduDuTableurFictif(false).onglets)) {
    a.signalements.filter((s) => s.type.startsWith('source_')).forEach((s) => attendu.push(nom + '|' + s.id + '|' + s.type));
  }
  const obtenu = prep.signalements.filter((s) => s.type.startsWith('source_')).map((s) => s.onglet + '|' + s.id + '|' + s.type);
  assert.deepEqual(obtenu.sort(), attendu.sort());
  const ecartee = prep.signalements.filter((s) => s.type === 'source_ecartee_citee');
  assert.deepEqual(ecartee.map((s) => s.detail), ['S7', 'S7']);
});

test('19. identifiants créés : VOC-01 à VOC-03 et ABL-001 à ABL-004, sans trou après la ligne vide', () => {
  const prep = preparation();
  assert.deepEqual(lignesEnObjets(onglet(prep, 'Vocabulaire')).map((l) => l.ID), ['VOC-01', 'VOC-02', 'VOC-03']);
  assert.deepEqual(lignesEnObjets(onglet(prep, 'Antibiogrammes_types')).map((l) => l.ID), ['ABL-001', 'ABL-002', 'ABL-003', 'ABL-004']);
  assert.equal(onglet(prep, 'Vocabulaire').enTete[0], 'ID');
  assert.equal(onglet(prep, 'Antibiogrammes_types').enTete[0], 'ID');
});

test('20. identifiants repris tels quels', () => {
  const t = tableurFictifDEssai();
  const prep = preparation(t);
  for (const e of PLAN_DE_CONVERSION.filter((x) => x.identifiant.prefixe === undefined && x.onglet !== 'Sources')) {
    const lus = lireOngletDuTableur(t.matrices[e.onglet]).lignes.filter((l) => !l.vide && l.cellules.ID !== '').map((l) => l.cellules.ID);
    assert.deepEqual(lignesEnObjets(onglet(prep, e.onglet)).map((l) => l.ID), lus, e.onglet);
  }
});

test('21. statuts recopiés tels quels ; colonnes ajoutées', () => {
  const t = copie();
  const regles = t.matrices['Regles'];
  const colonne = (nom) => regles[3].indexOf(nom);
  regles[4][colonne('Statut')] = 'Validé';
  regles[4][colonne('Validé par')] = 'Validateur fictif';
  regles[4][colonne('Date de validation')] = '2026-11-01';
  const prep = preparation(t);
  const lignes = parId(prep, 'Regles');
  assert.equal(lignes['REG-01']['Statut'], 'Validé');
  assert.equal(lignes['REG-01']['Validé par'], 'Validateur fictif');
  assert.equal(lignes['REG-01']['Date de validation'], '2026-11-01');
  assert.equal(parId(prep, 'Especes')['ENT-02']['Statut'], 'Validé ?');
  assert.equal(parId(prep, 'Especes')['ENT-01']['Statut'], 'À valider');
  for (const l of Object.values(lignes)) {
    assert.equal(l['Champs validés'], '');
    assert.equal(l['Archivé le'], '');
    assert.equal(l['Modifié le'], MAINTENANT);
    assert.equal(l['Modifié par'], 'conversion');
  }
  // Un statut vide ou « validé » est gardé et signalé.
  const t2 = copie();
  t2.matrices['Regles'][4][colonne('Statut')] = 'validé';
  t2.matrices['Regles'][5][colonne('Statut')] = '';
  const p2 = preparation(t2);
  assert.deepEqual(parId(p2, 'Regles')['REG-01']['Statut'], 'validé');
  assert.equal(p2.signalements.filter((s) => s.type === 'statut_inconnu' && s.onglet === 'Regles').length, 2);
});

test('22. tout est texte ; nombres sans arrondi ; date et notation scientifique signalées', () => {
  const t = copie();
  const antibio = t.matrices['Antibiogrammes_types'];
  antibio[4][antibio[3].indexOf('CMI (mg/L)')] = 1e-7;
  const prep = preparation(t);
  for (const o of prep.onglets) for (const ligne of o.lignes) for (const cellule of ligne) assert.equal(typeof cellule, 'string');
  const abl = parId(prep, 'Antibiogrammes_types');
  assert.equal(abl['ABL-002']['CMI (mg/L)'], '8');
  assert.equal(abl['ABL-001']['CMI (mg/L)'], '1e-7');
  assert.ok(prep.signalements.some((s) => s.type === 'nombre_en_notation_scientifique' && s.id === 'ABL-001'));
  assert.equal(parId(prep, 'RN_specifiques')['RNS-001']['Page'], '12');
  const cc = parId(prep, 'Concentrations_critiques')['CC-001'];
  assert.equal(cc['Remarque (résumé)'], '2026-11-04T00:00:00.000Z');
  assert.ok(prep.signalements.some((s) => s.type === 'date_convertie' && s.id === 'CC-001'));
  const t3 = copie();
  t3.matrices['Antibiogrammes_types'][4][t3.matrices['Antibiogrammes_types'][3].indexOf('CMI (mg/L)')] = 0.5;
  assert.equal(parId(preparation(t3), 'Antibiogrammes_types')['ABL-001']['CMI (mg/L)'], '0.5');
});

test('23. défauts bloquants', () => {
  const sans = (modifier) => { const t = copie(); modifier(t); return preparation(t); };
  const p1 = sans((t) => { t.noms = t.noms.filter((n) => n !== 'Posologies_CASFM'); delete t.matrices['Posologies_CASFM']; });
  assert.ok(p1.signalements.some((s) => s.type === 'onglet_manquant' && s.onglet === 'Posologies_CASFM'));
  const p2 = sans((t) => {
    const m = t.matrices['RN_specifiques'];
    const i = m[3].indexOf('Valeur');
    m.forEach((ligne) => ligne.splice(i, 1));
  });
  assert.ok(p2.signalements.some((s) => s.type === 'colonne_manquante' && s.colonne === 'Valeur'));
  const p3 = sans((t) => {
    const m = t.matrices['RN_specifiques'];
    m[3][m[3].indexOf('Antibiotique')] = 'Taxon';
  });
  assert.ok(p3.signalements.some((s) => s.type === 'en_tete_en_double' && s.colonne === 'Taxon'));
  const p4 = sans((t) => {
    const m = t.matrices['RN_specifiques'];
    m[5][m[3].indexOf('ID')] = 'RNS-001';
  });
  assert.ok(p4.signalements.some((s) => s.type === 'identifiant_en_double' && s.id === 'RNS-001'));
  for (const p of [p1, p2, p3, p4]) {
    assert.equal(p.convertible, false);
    assert.ok(p.signalements.some((s) => s.gravite === 'bloquant'));
  }
  // Après un défaut de structure, l'onglet n'a aucune ligne.
  assert.equal(onglet(p2, 'RN_specifiques').lignes.length, 0);
});

test('24. colonne facultative absente : aucun défaut, colonne créée vide', () => {
  const prep = preparation();
  const pheno = onglet(prep, 'Phenotypes');
  assert.equal(pheno.signalements.some((s) => s.gravite === 'bloquant'), false);
  assert.ok(pheno.enTete.includes('Source'));
  assert.deepEqual(lignesEnObjets(pheno).map((l) => l.Source), ['', '']);
  const specifiques = onglet(prep, 'RN_specifiques');
  assert.ok(specifiques.enTete.includes('ID espèce'));
  assert.equal(specifiques.signalements.some((s) => s.gravite === 'bloquant'), false);
});

test('25. preparerConversion sur le tableur fictif : comptes et signalements égaux à l\'attendu', () => {
  const prep = preparation();
  const attendu = attenduDuTableurFictif(false);
  assert.equal(prep.convertible, attendu.convertible);
  assert.deepEqual(Object.fromEntries(Object.entries(prep.classement).map(([k, v]) => [k, v.length])), attendu.classement);
  for (const e of PLAN_DE_CONVERSION) {
    const o = onglet(prep, e.onglet);
    assert.deepEqual(o.compte, attendu.onglets[e.onglet].compte, e.onglet);
    assert.deepEqual(types(o.signalements), types(attendu.onglets[e.onglet].signalements), e.onglet);
  }
  assert.deepEqual(prep.libellesSansEspece, [
    { onglet: 'RN_communes', libelle: 'Groupe fictif', lignes: 1 },
    { onglet: 'RN_specifiques', libelle: 'Bactérie Z', lignes: 1 },
    { onglet: 'RN_specifiques', libelle: 'Bactérie C', lignes: 1 },
    { onglet: 'RN_specifiques', libelle: 'bactérie a', lignes: 1 },
    { onglet: 'Molecules_a_tester', libelle: 'Bactérie Z', lignes: 1 },
  ]);
  // Deux lignes du même onglet et du même libellé sont regroupées.
  const t = copie();
  t.matrices['RN_specifiques'][4][t.matrices['RN_specifiques'][3].indexOf('Taxon')] = 'Bactérie Z';
  const regroupe = preparation(t).libellesSansEspece.find((l) => l.onglet === 'RN_specifiques' && l.libelle === 'Bactérie Z');
  assert.equal(regroupe.lignes, 2);
});

test('26. preparerConversion ne modifie pas le tableur reçu', () => {
  const t = tableurFictifDEssai();
  const avant = structuredClone(t);
  preparation(t);
  assert.deepEqual(t, avant);
});

test('27. deux appels avec la même date rendent deux résultats identiques', () => {
  assert.deepEqual(preparation(), preparation());
});

test('convertirUnOnglet : espèces non converties (contexte nul) ne fait pas échouer', () => {
  const lu = lireOngletDuTableur(tableurFictifDEssai().matrices['RN_communes']);
  const r = convertirUnOnglet(entree('RN_communes'), lu, { maintenant: MAINTENANT, idsDesSources: ['S1'], sourcesEcartees: [], especes: null });
  assert.equal(r.compte.converties, 3);
});
