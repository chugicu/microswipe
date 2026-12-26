// Calculs de l'export (lot-314.md § 8.1, tests 3 à 14), données fictives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { S, code, profil, journal, lire, tables, journalDeTroisInternes, PROFILS, coder } from './aide-export.js';

test('3. comptesAExporter : accord exigé, compte en double écarté et compté', () => {
  const r = S.comptesAExporter([profil('compte-A'), profil('compte-B', ''), profil('compte-C', 'autonome', ''), profil('compte-D'), profil('compte-D')]);
  assert.deepEqual([...r.comptes], [['compte-A', { origine: 'service' }], ['compte-B', { origine: '' }]]);
  assert.equal(r.enDouble, 1);
});

test('4. lecture : doublons entre blocs, lignes illisibles, comptes inconnus, taille des blocs', () => {
  const a = journal('compte-A', 'pinstallax');
  a.jouer('Q-000100');
  a.jouer('Q-000101');
  const b = journal('compte-B', 'pinstallax');
  b.jouer('Q-000100');
  const lignes = [
    ...a.lignes,
    ...b.lignes,
    { ...a.lignes[0] },
    { ...a.lignes[1], ID: 'illisible' },
    { ...a.lignes[1], ID: 'pinstallax-000009', 'Résultat': '' },
    { ...a.lignes[1], 'ID compte': 'compte-inconnu' },
  ];
  const resultat = (taille) => {
    const lecture = S.creerLectureDeLExport(S.comptesAExporter(PROFILS).comptes);
    for (let i = 0; i < lignes.length; i += taille) S.lireLignesPourLExport(lecture, lignes.slice(i, i + taille));
    return { illisibles: lecture.lignesIllisibles, doublons: lecture.doublons, jeu: [...lecture.parCompte].map(([c, x]) => [c, x.jeu.map((l) => l.question)]) };
  };
  const entier = resultat(1000);
  assert.equal(entier.illisibles, 2);
  assert.equal(entier.doublons, 1);
  assert.deepEqual(entier.jeu, [['compte-A', ['Q-000100', 'Q-000101']], ['compte-B', ['Q-000100']], ['compte-C', []]]);
  assert.deepEqual(resultat(1), entier);
  assert.deepEqual(resultat(7), entier);
});

test('5. passagesDuCompte : premier pré-test complet, dernier post-test complet, passages écartés', () => {
  const a = journal('compte-A');
  a.test('post-test', '2027-10-01T12:00:00.000Z', [['Q-000101', 1]]);
  a.test('pré-test', '2027-11-01T12:00:00.000Z', [['Q-000101', 1]], {}, 2);
  a.test('pré-test', '2027-11-02T12:00:00.000Z', [['Q-000101', 1]]);
  a.test('pré-test', '2027-11-03T12:00:00.000Z', [['Q-000102', 1]]);
  a.test('post-test', '2028-04-01T12:00:00.000Z', [['Q-000101', 0]]);
  a.test('post-test', '2028-04-02T12:00:00.000Z', [['Q-000101', 1]]);
  a.test('post-test', '2028-04-03T12:00:00.000Z', [['Q-000101', 1]], {}, 3);
  const p = S.passagesDuCompte(lire(a.lignes).parCompte.get('compte-A'));
  assert.equal(p.pre.recuLe, '2027-11-02T12:00:00.000Z');
  assert.equal(p.posts.length, 2);
  assert.equal(p.retenu.recuLe, '2028-04-02T12:00:00.000Z');
  assert.equal(p.ecartees.length, 4);
  const sans = journal('compte-A');
  sans.jouer('Q-000101');
  assert.equal(S.passagesDuCompte(lire(sans.lignes).parCompte.get('compte-A')), null);
});

test('6. semestre et rang', () => {
  const jours = ['2027-04-30', '2027-05-01', '2027-10-31', '2027-11-01', '2028-01-01'];
  assert.deepEqual(jours.map(S.semestreDuJour), ['Hiver 2026-2027', 'Été 2027', 'Été 2027', 'Hiver 2027-2028', 'Hiver 2027-2028']);
  const rangs = jours.map(S.rangDuSemestre);
  assert.ok(rangs[0] < rangs[1] && rangs[1] === rangs[2] && rangs[2] < rangs[3] && rangs[3] === rangs[4]);
  assert.equal(S.joursEntre('2027-11-03', '2028-04-03'), 152);
});

test('7. comparerLesPassages, comme le bilan montré à l\'interne', () => {
  const lignes = (paires) => ({ lignes: paires.map(([question, resultat]) => ({ question, resultat })) });
  const pre = lignes([['a', 0], ['b', 1], ['c', 0.5]]);
  const post = lignes([['c', 1], ['a', 1]]);
  const r = S.comparerLesPassages(pre, post);
  assert.deepEqual(r, { questions: ['a', 'c'], avant: 0.25, apres: 1 });
  const bilan = S.bilanDuPostTest({ questions: ['a', 'b', 'c'], resultats: [0, 1, 0.5] }, ['c', 'a'], [1, 1]);
  assert.deepEqual({ avant: r.avant, apres: r.apres }, bilan);
  assert.deepEqual(S.comparerLesPassages(pre, lignes([['z', 1]])), { questions: [], avant: null, apres: null });
});

test('8. resumerLeJeu : une question reposée ne compte que dans les jours et le temps', () => {
  const l = (question, resultat, jour, reTest = false) => ({ question, resultat, jour, temps: 1000, reTest });
  assert.deepEqual(S.resumerLeJeu([l('a', 1, 'j1'), l('a', 0, 'j1'), l('b', 1, 'j2'), l('c', 0, 'j3', true)]),
    { reponses: 3, questions: 2, jours: 3, tempsMs: 4000, reussite: 2 / 3 });
  assert.deepEqual(S.resumerLeJeu([]), { reponses: 0, questions: 0, jours: 0, tempsMs: 0, reussite: null });
  assert.equal(S.arrondiDeLExport(null, 1), null);
  assert.equal(S.arrondiDeLExport(66.6666, 1), 66.7);
});

test('9. construireLesTables : trois internes, toutes les colonnes', () => {
  const { t, ecartees } = tables();
  assert.equal(ecartees, 0);
  const synthese = (semestre, origine, internes, avec, avant, apres, progres) => ({
    'Semestre du pré-test': semestre, 'Origine': origine, 'Internes': internes, 'Avec post-test': avec,
    'Score avant (%)': avant, 'Score après (%)': apres, 'Progrès (points)': progres,
  });
  assert.deepEqual(t['1-synthese'], [
    synthese('Hiver 2027-2028', 'service', 2, 1, 50, 100, 50),
    synthese('Été 2027', 'autonome', 1, 1, 33.3, 88.9, 55.6),
  ]);
  const colonnes = Object.keys(t['2-internes'][0]);
  assert.deepEqual(t['2-internes'].map((l) => colonnes.map((c) => l[c])), [
    ['P-AAAAAAAAAA', 'Hiver 2027-2028', 'service', 3, 33.3, 1, 152, 2, 50, 100, 50, 1, 2, 2, 2, 1.1, 50, 1],
    ['P-BBBBBBBBBB', 'Hiver 2027-2028', 'service', 2, 100, 0, null, null, null, null, null, 0, 1, 1, 1, 0.1, 50, null],
    ['P-CCCCCCCCCC', 'Été 2027', 'autonome', 3, 33.3, 2, 92, 3, 33.3, 88.9, 55.6, 0, 1, 1, 1, 0, 100, 1],
  ]);
  const reponses = t['3-reponses'];
  assert.equal(reponses.length, 5 + 2 + 8);
  assert.deepEqual(reponses[3], {
    'Code': 'P-AAAAAAAAAA', 'Passage': 'post-test 1', 'Retenu': 'oui', 'Rang': 1, 'Question': 'Q-000101', 'Résultat': 1,
    'Réponse donnée': 'Réponse fictive', 'Temps (s)': 4.5, 'Réponses proposées': 4, 'Fois vue avant': 2, 'Version du contenu': 7,
  });
  assert.equal(reponses.at(-2)['Résultat'], 0.667);
  assert.equal(reponses.at(-2)['Réponse donnée'], "'=a;b");
  assert.deepEqual(t['4-questions'].map((l) => Object.values(l)), [
    ['Q-000101', 'Monde fictif', 'qcu', '2', 'Énoncé fictif 101', 'Faits_fictifs:FF-01', 'Colonne A', 3, 33.3, 2, 0, 100],
    ['Q-000102', 'Monde fictif', 'qcu', '2', 'Énoncé fictif 102', 'Faits_fictifs:FF-01', 'Colonne A', 3, 66.7, 2, 50, 83.3],
    ['Q-000103', 'Monde fictif', 'qcu', '2', 'Énoncé fictif 103', 'Faits_fictifs:FF-01', 'Colonne A', 2, 50, 1, 100, 100],
  ]);
  for (const l of t['2-internes']) {
    if (l['Progrès (points)'] !== null) assert.equal(l['Progrès (points)'], S.arrondiDeLExport(l['Score après (%)'] - l['Score avant (%)'], 1));
  }
  // Question inconnue du contenu : cellules vides.
  const sansContenu = S.construireLesTables(lire(journalDeTroisInternes()), coder, new Map()).fichiers[3];
  assert.deepEqual(sansContenu.lignes[0].slice(1, 7), [null, null, null, null, null, null]);
});

test('10. « Fois vue avant » : le jeu avant le passage, hors tests', () => {
  const a = journal('compte-A');
  a.jouer('Q-000101');
  a.jouer('Q-000101', 0, { 'Re-test': 'oui' });
  a.test('pré-test', '2027-11-02T12:00:00.000Z', [['Q-000101', 1]]);
  a.jouer('Q-000101');
  a.test('post-test', '2028-04-02T12:00:00.000Z', [['Q-000101', 1]]);
  const { t } = tables(a.lignes);
  assert.deepEqual(t['3-reponses'].map((l) => l['Fois vue avant']), [2, 3]);
});

test('11. ordre des lignes', () => {
  const comptes = [['compte-C', 'autonome', '2027-06-01'], ['compte-A', 'autonome', '2027-12-01'], ['compte-E', '', '2027-12-01'], ['compte-B', 'service', '2027-12-01']];
  const lignes = comptes.flatMap(([compte, , jour]) => {
    const j = journal(compte);
    j.test('pré-test', `${jour}T12:00:00.000Z`, [['Q-000102', 1], ['Q-000101', 1]]);
    j.test('post-test', '2028-04-01T12:00:00.000Z', [['Q-000101', 1]]);
    return j.lignes;
  });
  const { t } = tables(lignes, comptes.map(([compte, origine]) => profil(compte, origine)));
  assert.deepEqual(t['1-synthese'].map((l) => `${l['Semestre du pré-test']}|${l.Origine}`),
    ['Hiver 2027-2028|service', 'Hiver 2027-2028|autonome', 'Hiver 2027-2028|inconnue', 'Été 2027|autonome']);
  assert.deepEqual(t['2-internes'].map((l) => l.Code.at(-1)), ['A', 'B', 'C', 'E']);
  assert.deepEqual(t['3-reponses'].slice(0, 3).map((l) => [l.Passage, l.Rang, l.Question]),
    [['pré-test', 1, 'Q-000102'], ['pré-test', 2, 'Q-000101'], ['post-test 1', 1, 'Q-000101']]);
  assert.deepEqual(t['4-questions'].map((l) => l.Question), ['Q-000101', 'Q-000102']);
});

test('12. aucune fuite : ni compte, ni pseudo, ni partie, ni date de passage', () => {
  const profils = PROFILS.map((p) => ({ valeurs: { ...p.valeurs, Pseudo: 'PseudoFictif' } }));
  const texte = JSON.stringify(tables(journalDeTroisInternes(), profils).fichiers);
  for (const interdit of ['compte-A', 'compte-B', 'compte-C', 'PseudoFictif', 'pinstall', '-test1', '2027-11-03', '2028-04-03', '2027-06-01']) {
    assert.ok(!texte.includes(interdit), interdit);
  }
});

test('13. dictionnaire : une ligne par colonne des quatre fichiers', () => {
  const { fichiers } = tables();
  assert.deepEqual(fichiers.map((f) => f.nom), ['1-synthese', '2-internes', '3-reponses', '4-questions', '5-dictionnaire']);
  const attendu = fichiers.slice(0, 4).flatMap((f) => f.colonnes.map((c) => [f.nom, c]));
  assert.deepEqual(fichiers[4].lignes.map((l) => l.slice(0, 2)), attendu);
  assert.ok(fichiers[4].lignes.every((l) => l[2].length > 0));
});

test('14. code d\'un interne : octets signés, HMAC, codes identiques refusés', () => {
  assert.equal(S.codeDepuisLesOctets([2, 64, -55, 15, -108, 7]), 'P-0240C90F94');
  const octets = createHmac('sha256', 'cle-fictive').update('compte-A').digest();
  const signes = [...octets].map((o) => (o > 127 ? o - 256 : o));
  assert.equal(S.codeDepuisLesOctets(signes), 'P-' + octets.subarray(0, 5).toString('hex').toUpperCase());
  assert.equal(code(() => S.construireLesTables(lire(journalDeTroisInternes()), () => 'P-0000000000', new Map())), 'code_en_double');
});
