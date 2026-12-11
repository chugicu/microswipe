// Tests du filtre des questions non validées (lot-306.md § 8.2, tests 1 à 21 et 40 à 43 ; S1 et S2 du lot 214), écrits en avance par le lot 214.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const {
  COLONNES_RESERVEES,
  lireListe,
  lireReferences,
  lireChamps,
  estValidee,
  champValide,
  verifierStructure,
  evaluerQuestions,
  construirePaquet,
  construireReglages,
  construireSources,
  construireEspeces,
  verifierSeuilsEtoiles,
  resumerPaquet,
  ongletsDeFaitsCites,
  codeDeLErreur,
  contenuFictifDEssai,
  attenduDuContenuFictif,
} = chargerServeur();

const GENERE_LE = '2027-01-12T14:03:22.000Z';
const internes = (contenu = contenuFictifDEssai()) => construirePaquet(contenu, 'internes', 37, GENERE_LE);
const admin = (contenu = contenuFictifDEssai()) => construirePaquet(contenu, 'admin', 37, GENERE_LE);
const ids = (lignes) => lignes.map((ligne) => ligne.ID);
const leveCode = (fonction, code) => assert.throws(fonction, (erreur) => codeDeLErreur(erreur) === code);
const ligne = (valeurs, numero = 2) => ({ numero, valeurs });

// Retire une colonne d'un onglet du contenu brut (en-tête et valeurs).
function sansColonne(onglet, colonne) {
  return {
    enTete: onglet.enTete.filter((nom) => nom !== colonne),
    lignes: onglet.lignes.map((l) => {
      const valeurs = { ...l.valeurs };
      delete valeurs[colonne];
      return { numero: l.numero, valeurs };
    }),
  };
}

function avecReglages(contenu, modifier) {
  const lignes = contenu.reglages.lignes.map((l) => ({ numero: l.numero, valeurs: { ...l.valeurs } }));
  return { ...contenu, reglages: { enTete: contenu.reglages.enTete, lignes: modifier(lignes) } };
}

test('1. lireListe : vide, un élément, espaces autour, parties vides', () => {
  assert.deepEqual(lireListe(''), []);
  assert.deepEqual(lireListe(null), []);
  assert.deepEqual(lireListe('Colonne A'), ['Colonne A']);
  assert.deepEqual(lireListe('  Colonne A ;  Colonne B '), ['Colonne A', 'Colonne B']);
  assert.deepEqual(lireListe(';Colonne A;;  ;Colonne B;'), ['Colonne A', 'Colonne B']);
});

test('2. lireReferences : une, plusieurs, espaces ; mal formées → null', () => {
  assert.deepEqual(lireReferences('Faits_fictifs:FF-01'), [{ onglet: 'Faits_fictifs', identifiant: 'FF-01' }]);
  assert.deepEqual(lireReferences('Faits_fictifs:FF-01;Autre:AA-02'), [
    { onglet: 'Faits_fictifs', identifiant: 'FF-01' },
    { onglet: 'Autre', identifiant: 'AA-02' },
  ]);
  assert.deepEqual(lireReferences('  Faits_fictifs :  FF-01 ; '), [{ onglet: 'Faits_fictifs', identifiant: 'FF-01' }]);
  assert.equal(lireReferences('texte sans deux-points'), null);
  assert.equal(lireReferences('Faits_fictifs:FF:01'), null);
  assert.equal(lireReferences(':FF-01'), null);
  assert.equal(lireReferences('Faits_fictifs: '), null);
  assert.equal(lireReferences('Faits_fictifs:FF-01;Questions:Q-000001'), null);
  assert.equal(lireReferences('Reglages:x'), null);
  assert.equal(lireReferences(''), null);
});

test('3. lireChamps : un nom pour trois faits, trois pour trois ; deux pour trois et vide → null', () => {
  assert.deepEqual(lireChamps('Colonne A', 3), ['Colonne A', 'Colonne A', 'Colonne A']);
  assert.deepEqual(lireChamps('Colonne A;Colonne B;Libellé', 3), ['Colonne A', 'Colonne B', 'Libellé']);
  assert.equal(lireChamps('Colonne A;Colonne B', 3), null);
  assert.equal(lireChamps('', 3), null);
});

test('4. estValidee : seul « Validé » exact, espaces autour retirés', () => {
  assert.equal(estValidee({ Statut: 'Validé' }), true);
  assert.equal(estValidee({ Statut: ' Validé ' }), true);
  for (const statut of ['validé', 'Valide', 'À valider', 'À corriger', '', 'Validé ?']) {
    assert.equal(estValidee({ Statut: statut }), false, statut);
  }
  assert.equal(estValidee({}), false);
});

test('5. champValide : ligne validée, champ cité, champ non cité, Champs validés vide', () => {
  assert.equal(champValide(ligne({ Statut: 'Validé', 'Champs validés': '' }), 'Colonne B'), true);
  assert.equal(champValide(ligne({ Statut: 'À valider', 'Champs validés': 'Libellé;Colonne A' }), 'Colonne A'), true);
  assert.equal(champValide(ligne({ Statut: 'À valider', 'Champs validés': 'Libellé;Colonne A' }), 'Colonne B'), false);
  assert.equal(champValide(ligne({ Statut: 'À valider', 'Champs validés': '' }), 'Colonne A'), false);
});

test('6. verifierStructure : correct ; colonne manquante ; Statut ; ID en double', () => {
  assert.doesNotThrow(() => verifierStructure(contenuFictifDEssai()));
  const obligatoires = {
    mondes: ['ID', 'Visible', 'Archivé le'],
    niveaux: ['ID', 'Monde', 'Type', 'Archivé le'],
    composition: ['ID', 'Niveau', 'Question', 'Archivé le'],
    questions: ['ID', 'Monde', 'Fait', 'Champ', 'Statut', 'Archivé le'],
    reglages: ['Clé', 'Valeur'],
  };
  for (const [cle, colonnes] of Object.entries(obligatoires)) {
    for (const colonne of colonnes) {
      const contenu = contenuFictifDEssai();
      contenu[cle] = sansColonne(contenu[cle], colonne);
      leveCode(() => verifierStructure(contenu), 'contenu_incomplet');
    }
  }
  const avecStatut = contenuFictifDEssai();
  avecStatut.niveaux.enTete.push('Statut');
  leveCode(() => verifierStructure(avecStatut), 'structure_inattendue');
  for (const cle of ['mondes', 'niveaux', 'composition', 'questions']) {
    const contenu = contenuFictifDEssai();
    const premiere = contenu[cle].lignes[0];
    contenu[cle].lignes.push({ numero: 99, valeurs: { ...premiere.valeurs } });
    leveCode(() => verifierStructure(contenu), 'contenu_incoherent');
  }
});

test('7. evaluerQuestions sur le contenu fictif : servie et motifs attendus', () => {
  const etat = evaluerQuestions(contenuFictifDEssai());
  const { motifs } = attenduDuContenuFictif();
  assert.deepEqual(Object.keys(etat), Object.keys(motifs));
  for (const [id, attendus] of Object.entries(motifs)) {
    assert.deepEqual(etat[id], { servie: attendus.length === 0, motifs: attendus }, id);
  }
});

test('8. paquet « internes » : exactement les ID attendus, dans l\'ordre de la feuille (sources et especes comprises)', () => {
  const paquet = internes();
  const attendu = attenduDuContenuFictif().internes;
  for (const section of ['mondes', 'niveaux', 'questions', 'composition']) {
    assert.deepEqual(ids(paquet[section]), attendu[section], section);
  }
  assert.deepEqual(Object.keys(paquet.faits), Object.keys(attendu.faits));
  assert.deepEqual(
    paquet.faits.Faits_fictifs.map((l) => ({ ID: l.ID, colonnes: Object.keys(l) })),
    attendu.faits.Faits_fictifs,
  );
  assert.deepEqual(paquet.sources, attendu.sources);
  assert.deepEqual(paquet.especes, attendu.especes);
  assert.equal('etatDesQuestions' in paquet, false);
});

test('9. fait validé et question non validée ; question validée et fait non validé', () => {
  const questions = ids(internes().questions);
  assert.ok(!questions.includes('Q-000002'));
  assert.ok(!questions.includes('Q-000017'));
  assert.ok(!questions.includes('Q-000003'));
});

test('10. validation partielle : Q-000004 servie, Q-000005 non ; colonnes de FF-02 et FF-06 ; aucune valeur non validée', () => {
  const paquet = internes();
  const questions = ids(paquet.questions);
  assert.ok(questions.includes('Q-000004'));
  assert.ok(!questions.includes('Q-000005'));
  const ff02 = paquet.faits.Faits_fictifs.find((l) => l.ID === 'FF-02');
  const ff06 = paquet.faits.Faits_fictifs.find((l) => l.ID === 'FF-06');
  assert.deepEqual(Object.keys(ff02), ['ID', 'Libellé', 'Colonne A']);
  assert.deepEqual(Object.keys(ff06), ['ID', 'Colonne B']);
  const json = JSON.stringify(paquet);
  for (const texte of ['Valeur B2', 'Valeur A6', 'Antibiotique X']) assert.ok(!json.includes(texte), texte);
});

test('11. monde invisible : rien de lui dans le paquet « internes »', () => {
  const json = JSON.stringify(internes());
  for (const id of ['MON-02', 'NIV-0002', 'CMP-000004', 'Q-000006', 'FF-05']) assert.ok(!json.includes(`"${id}"`), id);
});

// Lignes d'un paquet, section par section (le paquet « admin » garde Q-000016, dont la colonne Monde cite MON-03).
const identifiantsDesLignes = (paquet) => [
  ...paquet.mondes, ...paquet.niveaux, ...paquet.composition, ...paquet.questions, ...Object.values(paquet.faits).flat(),
].map((l) => l.ID);

test('12. lignes archivées : dans aucun des deux paquets', () => {
  for (const paquet of [internes(), admin()]) {
    const presents = identifiantsDesLignes(paquet);
    for (const id of ['Q-000007', 'NIV-0004', 'CMP-000005', 'MON-03', 'FF-04']) assert.ok(!presents.includes(id), id);
    assert.ok(!JSON.stringify(paquet).includes('"Q-000007"'));
  }
});

test('13. niveau de type test : NIV-0003 et CMP-000006 dans aucun des deux paquets', () => {
  for (const paquet of [internes(), admin()]) {
    const json = JSON.stringify(paquet);
    assert.ok(!json.includes('NIV-0003'));
    assert.ok(!json.includes('CMP-000006'));
  }
});

test('14. paquet « internes » : aucune colonne réservée, aucun nom de validateur', () => {
  const paquet = internes();
  const lignes = [
    ...paquet.mondes, ...paquet.niveaux, ...paquet.composition, ...paquet.questions,
    ...Object.values(paquet.faits).flat(), ...paquet.sources, ...paquet.especes,
  ];
  for (const l of lignes) {
    for (const colonne of Object.keys(l)) assert.ok(!COLONNES_RESERVEES.includes(colonne), colonne);
  }
  assert.ok(!JSON.stringify(paquet).includes('validateur-fictif'));
});

test('15. toutes les valeurs sont des textes ; type, versionContenu, genereLe passés', () => {
  for (const [paquet, type] of [[internes(), 'internes'], [admin(), 'admin']]) {
    assert.equal(paquet.type, type);
    assert.equal(paquet.versionContenu, 37);
    assert.equal(paquet.genereLe, GENERE_LE);
    const lignes = [
      ...paquet.mondes, ...paquet.niveaux, ...paquet.composition, ...paquet.questions,
      ...Object.values(paquet.faits).flat(), ...paquet.sources, ...paquet.especes,
    ];
    for (const l of lignes) for (const valeur of Object.values(l)) assert.equal(typeof valeur, 'string');
    for (const valeur of Object.values(paquet.reglages)) assert.equal(typeof valeur, 'string');
  }
});

test('16. compositionPrevue des deux paquets', () => {
  const attendu = attenduDuContenuFictif();
  assert.deepEqual(internes().compositionPrevue, attendu.internes.compositionPrevue);
  assert.deepEqual(admin().compositionPrevue, attendu.admin.compositionPrevue);
});

test('17. paquet « admin » : sections, etatDesQuestions, MON-02, Q-000002, FF-03, colonne Statut', () => {
  const paquet = admin();
  const attendu = attenduDuContenuFictif();
  for (const section of ['mondes', 'niveaux', 'questions', 'composition']) {
    assert.deepEqual(ids(paquet[section]), attendu.admin[section], section);
  }
  assert.deepEqual(
    paquet.faits.Faits_fictifs.map((l) => ({ ID: l.ID, colonnes: Object.keys(l) })),
    attendu.admin.faits.Faits_fictifs,
  );
  assert.deepEqual(paquet.sources, attendu.admin.sources);
  assert.deepEqual(paquet.especes, attendu.admin.especes);
  assert.deepEqual(Object.keys(paquet.etatDesQuestions), attendu.admin.questions);
  for (const [id, motifs] of Object.entries(attendu.motifs)) {
    assert.deepEqual(paquet.etatDesQuestions[id], { servie: motifs.length === 0, motifs }, id);
  }
  assert.ok(ids(paquet.mondes).includes('MON-02'));
  assert.ok(ids(paquet.questions).includes('Q-000002'));
  assert.ok(paquet.faits.Faits_fictifs.some((l) => l.ID === 'FF-03'));
  assert.ok('Statut' in paquet.questions[0]);
});

// Contenu minimal du test 18 : un monde, un fait, une question.
function contenuMinimal({ statutQuestion, questionArchivee, mondeVisible, mondeArchive, statutFait, champCite, faitArchive }) {
  const date = '2027-01-02';
  return {
    mondes: {
      enTete: ['ID', 'Visible', 'Archivé le'],
      lignes: [ligne({ ID: 'MON-01', Visible: mondeVisible ? 'oui' : 'non', 'Archivé le': mondeArchive ? date : '' })],
    },
    niveaux: { enTete: ['ID', 'Monde', 'Type', 'Archivé le'], lignes: [ligne({ ID: 'NIV-0001', Monde: 'MON-01', Type: 'normal', 'Archivé le': '' })] },
    composition: {
      enTete: ['ID', 'Niveau', 'Question', 'Archivé le'],
      lignes: [ligne({ ID: 'CMP-000001', Niveau: 'NIV-0001', Question: 'Q-000001', 'Archivé le': '' })],
    },
    questions: {
      enTete: ['ID', 'Monde', 'Fait', 'Champ', 'Statut', 'Archivé le'],
      lignes: [ligne({
        ID: 'Q-000001', Monde: 'MON-01', Fait: 'Faits_min:FM-01', Champ: 'Colonne A',
        Statut: statutQuestion, 'Archivé le': questionArchivee ? date : '',
      })],
    },
    reglages: {
      enTete: ['Clé', 'Valeur'],
      lignes: [
        ligne({ 'Clé': 'etoiles.seuil_1', Valeur: '60' }, 2),
        ligne({ 'Clé': 'etoiles.seuil_2', Valeur: '80' }, 3),
        ligne({ 'Clé': 'etoiles.seuil_3', Valeur: '100' }, 4),
      ],
    },
    faits: {
      Faits_min: {
        enTete: ['ID', 'Colonne A', 'Statut', 'Champs validés', 'Archivé le'],
        lignes: [ligne({
          ID: 'FM-01', 'Colonne A': 'Valeur unique A1', Statut: statutFait,
          'Champs validés': champCite ? 'Colonne A' : '', 'Archivé le': faitArchive ? date : '',
        })],
      },
    },
  };
}

test('18. toutes les combinaisons : servie si et seulement si toutes les conditions tiennent', () => {
  const statuts = ['Validé', 'À valider', 'À corriger'];
  const booleens = [true, false];
  let cas = 0;
  for (const statutQuestion of statuts) for (const questionArchivee of booleens) for (const mondeVisible of booleens)
    for (const mondeArchive of booleens) for (const statutFait of statuts) for (const champCite of booleens) for (const faitArchive of booleens) {
      cas += 1;
      const parametres = { statutQuestion, questionArchivee, mondeVisible, mondeArchive, statutFait, champCite, faitArchive };
      const paquet = internes(contenuMinimal(parametres));
      const attendue = statutQuestion === 'Validé' && !questionArchivee && mondeVisible && !mondeArchive && !faitArchive
        && (statutFait === 'Validé' || champCite);
      const json = JSON.stringify(paquet);
      assert.equal(ids(paquet.questions).includes('Q-000001'), attendue, JSON.stringify(parametres));
      if (!attendue) {
        assert.ok(!json.includes('Q-000001'), JSON.stringify(parametres));
        assert.ok(!json.includes('Valeur unique A1'), JSON.stringify(parametres));
      }
    }
  assert.equal(cas, 288);
});

test('19. aucune question validée → paquet « internes » valide, sections vides', () => {
  const contenu = contenuFictifDEssai();
  for (const l of contenu.questions.lignes) l.valeurs.Statut = 'À valider';
  const paquet = internes(contenu);
  assert.deepEqual(paquet.questions, []);
  assert.deepEqual(paquet.composition, []);
  assert.deepEqual(paquet.faits, {});
  assert.deepEqual(ids(paquet.niveaux), ['NIV-0001', 'NIV-0005']);
  assert.deepEqual(paquet.compositionPrevue, { 'NIV-0001': 3, 'NIV-0005': 1 });
});

test('20. construirePaquet ne modifie pas le contenu brut', () => {
  const contenu = contenuFictifDEssai();
  const avant = JSON.stringify(contenu);
  internes(contenu);
  admin(contenu);
  assert.equal(JSON.stringify(contenu), avant);
});

test('21. resumerPaquet : les nombres du contenu fictif', () => {
  assert.deepEqual(resumerPaquet(internes()), {
    mondes: 1, niveaux: 2, composition: 2, questions: 4, faits: 3, reglages: 6, sources: 1, especes: 0,
  });
  assert.deepEqual(resumerPaquet(admin()), {
    mondes: 2, niveaux: 3, composition: 5, questions: 17, faits: 5, reglages: 6, sources: 1, especes: 0,
  });
});

test('40. construireReglages : ordre, espaces, clé vide, valeur vide, nombre, onglet vide, doublon', () => {
  const attendu = attenduDuContenuFictif().internes.reglages;
  const reglages = construireReglages(contenuFictifDEssai());
  assert.deepEqual(reglages, attendu);
  assert.deepEqual(Object.keys(reglages), Object.keys(attendu));
  const espaces = avecReglages(contenuFictifDEssai(), (lignes) => [
    ...lignes,
    ligne({ 'Clé': '  cle.espacee  ', Valeur: '  valeur fictive  ' }, 20),
    ligne({ 'Clé': '', Valeur: 'ignoree' }, 21),
    ligne({ 'Clé': 'cle.nombre', Valeur: 42 }, 22),
  ]);
  const lu = construireReglages(espaces);
  assert.equal(lu['cle.espacee'], 'valeur fictive');
  assert.equal(lu['reglage.vide'], '');
  assert.equal(lu['cle.nombre'], '42');
  assert.ok(!Object.values(lu).includes('ignoree'));
  assert.deepEqual(construireReglages(avecReglages(contenuFictifDEssai(), () => [])), {});
  const double = avecReglages(contenuFictifDEssai(), (lignes) => [...lignes, ligne({ 'Clé': 'reglage.fictif', Valeur: 'x' }, 30)]);
  leveCode(() => construireReglages(double), 'reglage_en_double');
});

test('41. verifierStructure : Clé puis Valeur absente de Reglages → contenu_incomplet', () => {
  for (const colonne of ['Clé', 'Valeur']) {
    const contenu = contenuFictifDEssai();
    contenu.reglages = sansColonne(contenu.reglages, colonne);
    leveCode(() => verifierStructure(contenu), 'contenu_incomplet');
  }
});

test('42. section reglages des deux paquets ; ni description ni auteur ; resumerPaquet = 6', () => {
  const attendu = attenduDuContenuFictif().internes.reglages;
  for (const paquet of [internes(), admin()]) {
    assert.deepEqual(paquet.reglages, attendu);
    const json = JSON.stringify(paquet);
    assert.ok(!json.includes('Description fictive'));
    assert.ok(!json.includes('auteur-fictif'));
    assert.equal(resumerPaquet(paquet).reglages, 6);
  }
});

test('43. verifierSeuilsEtoiles : accepte, refuse, et construirePaquet refuse sans seuil', () => {
  assert.deepEqual(verifierSeuilsEtoiles(construireReglages(contenuFictifDEssai())), [60, 80, 100]);
  const seuils = (s1, s2, s3) => ({ 'etoiles.seuil_1': s1, 'etoiles.seuil_2': s2, 'etoiles.seuil_3': s3 });
  assert.deepEqual(verifierSeuilsEtoiles(seuils('70', '70', '70')), [70, 70, 70]);
  for (const cle of ['etoiles.seuil_1', 'etoiles.seuil_2', 'etoiles.seuil_3']) {
    const reglages = seuils('60', '80', '100');
    delete reglages[cle];
    leveCode(() => verifierSeuilsEtoiles(reglages), 'reglage_invalide');
  }
  for (const valeur of ['', 'abc', '60.5', '-1', '0', '101']) {
    leveCode(() => verifierSeuilsEtoiles(seuils(valeur, '80', '100')), 'reglage_invalide');
  }
  leveCode(() => verifierSeuilsEtoiles(seuils('80', '60', '100')), 'reglage_invalide');
  const sansSeuil = avecReglages(contenuFictifDEssai(), (lignes) => lignes.filter((l) => l.valeurs['Clé'] !== 'etoiles.seuil_2'));
  leveCode(() => internes(sansSeuil), 'reglage_invalide');
  leveCode(() => admin(sansSeuil), 'reglage_invalide');
});

test('S1. construireSources : S1 seule, ID vide ignoré, Version absente, sans onglet, résumé', () => {
  assert.deepEqual(construireSources(contenuFictifDEssai()), [{ ID: 'S1', Source: 'Référentiel fictif', Version: '1' }]);
  assert.deepEqual(Object.keys(construireSources(contenuFictifDEssai())[0]), ['ID', 'Source', 'Version']);
  const contenu = contenuFictifDEssai();
  contenu.sources.lignes.push(ligne({ ID: '', Source: 'Sans identifiant', Version: '3' }, 10));
  assert.equal(construireSources(contenu).length, 1);
  const sansVersion = contenuFictifDEssai();
  sansVersion.sources = sansColonne(sansVersion.sources, 'Version');
  assert.deepEqual(construireSources(sansVersion), [{ ID: 'S1', Source: 'Référentiel fictif', Version: '' }]);
  const sansOnglet = contenuFictifDEssai();
  delete sansOnglet.sources;
  assert.deepEqual(construireSources(sansOnglet), []);
  assert.deepEqual(internes(sansOnglet).sources, []);
  assert.deepEqual(internes().sources, admin().sources);
  assert.equal(resumerPaquet(internes()).sources, 1);
  for (const paquet of [internes(), admin()]) assert.ok(!JSON.stringify(paquet).includes('Autre référentiel fictif'));
});

test('S2. construireEspeces (contrat lot-210 § 6.11) : onglet de bestiaire.onglet, colonnes servies aux internes, toutes à l\'admin', () => {
  const avecBestiaire = avecReglages(contenuFictifDEssai(), (lignes) => [
    ...lignes,
    ligne({ 'Clé': 'bestiaire.onglet', Valeur: 'Faits_fictifs' }, 20),
  ]);
  const especesInternes = construireEspeces(avecBestiaire, 'internes');
  assert.deepEqual(ids(especesInternes), ['FF-01', 'FF-02', 'FF-03', 'FF-05', 'FF-06']);
  assert.deepEqual(Object.keys(especesInternes[0]), ['ID', 'Libellé', 'Colonne A', 'Colonne B', 'Source', 'Page']);
  assert.deepEqual(Object.keys(especesInternes[1]), ['ID', 'Libellé', 'Colonne A']);
  assert.deepEqual(Object.keys(especesInternes[2]), ['ID']);
  assert.deepEqual(Object.keys(especesInternes[4]), ['ID', 'Colonne B']);
  const especesAdmin = construireEspeces(avecBestiaire, 'admin');
  assert.deepEqual(ids(especesAdmin), ['FF-01', 'FF-02', 'FF-03', 'FF-05', 'FF-06']);
  assert.ok('Statut' in especesAdmin[0]);
  const paquet = internes(avecBestiaire);
  assert.deepEqual(paquet.especes, especesInternes);
  assert.equal(resumerPaquet(paquet).especes, 5);
  const json = JSON.stringify(paquet);
  for (const texte of ['Valeur B2', 'Valeur A6', 'Antibiotique X', 'Bactérie C', 'validateur-fictif', 'Bactérie D']) {
    assert.ok(!json.includes(texte), texte);
  }
  assert.deepEqual(admin(avecBestiaire).especes, especesAdmin);
  // Clé absente, onglet absent, onglet de structure → tableau vide.
  assert.deepEqual(construireEspeces(contenuFictifDEssai(), 'internes'), []);
  const ongletAbsent = avecReglages(contenuFictifDEssai(), (lignes) => [...lignes, ligne({ 'Clé': 'bestiaire.onglet', Valeur: 'Onglet_absent' }, 20)]);
  assert.deepEqual(construireEspeces(ongletAbsent, 'admin'), []);
  const structure = avecReglages(contenuFictifDEssai(), (lignes) => [...lignes, ligne({ 'Clé': 'bestiaire.onglet', Valeur: 'Questions' }, 20)]);
  structure.faits.Questions = structure.questions;
  assert.deepEqual(construireEspeces(structure, 'admin'), []);
});

test('ongletsDeFaitsCites : onglets des questions non archivées à Fait lisible, triés, sans doublon', () => {
  assert.deepEqual(ongletsDeFaitsCites(contenuFictifDEssai().questions), ['Faits_fictifs', 'Onglet_absent']);
});
