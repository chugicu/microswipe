// Tests 1 à 14 du lot 316 (domaine obligatoire : filtre des questions non validées). Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';
import { codeDe, INSTANT, mondeDEcriture } from './aide-ecriture.js';

const S = chargerServeur();
const Q = 'Q-000001';
const FF01 = { onglet: 'Faits_fictifs', identifiant: 'FF-01', champ: 'Colonne A' };
const ids = (paquet) => paquet.questions.map((q) => q.ID);
const correction = (surcharge = {}) => ({ question: Q, fait: 'Faits_fictifs:FF-01', champ: 'Colonne A', avant: 'Valeur A1', apres: 'Valeur A2', nombre: 7, ...surcharge });
const corriger = (m, surcharge) => m.executer('actionCorrigerReponse', correction(surcharge));
const lignesDe = (m, onglet) => m.etat.feuilles[onglet].lignes.map((l, i) => ({ numero: i + 2, valeurs: Object.fromEntries(m.etat.feuilles[onglet].enTete.map((n, c) => [n, l[c]])) }));

// Ce que le téléphone renverrait : les colonnes demandées, telles que la feuille les porte.
function vuDe(m, id, colonnes = ['Libellé', 'Colonne A', 'Source', 'Page']) {
  const question = m.question(id);
  const references = S.couplesDeLaQuestion(question);
  const faits = new Map();
  for (const { onglet, identifiant, champ } of references) {
    const cle = `${onglet}:${identifiant}`;
    if (!faits.has(cle)) faits.set(cle, {});
    const ligne = m.fait(identifiant, onglet);
    for (const colonne of [...colonnes, champ]) if (colonne in ligne && (ligne[colonne] !== '' || colonne === champ)) faits.get(cle)[colonne] = String(ligne[colonne]);
  }
  return {
    question: Object.fromEntries(S.COLONNES_VUES_D_UNE_QUESTION.map((nom) => [nom, String(question[nom] ?? '')])),
    faits: [...faits].map(([fait, c]) => ({ fait, colonnes: c })),
  };
}
const valider = (m, id = Q, vu = vuDe(m, id)) => m.executer('actionValiderQuestion', { question: id, vu });
const historique = (m) => m.historique().map((l) => [l[3], l[4], l[5], l[6], l[7], l[8]]);

test('1. couples d’une question et questions d’un couple', () => {
  assert.deepEqual(S.couplesDeLaQuestion({ Fait: 'O:1;O:2', Champ: 'A' }), [{ onglet: 'O', identifiant: '1', champ: 'A' }, { onglet: 'O', identifiant: '2', champ: 'A' }]);
  assert.deepEqual(S.couplesDeLaQuestion({ Fait: 'O:1;O:2', Champ: 'A;B' })[1].champ, 'B');
  assert.equal(S.couplesDeLaQuestion({ Fait: 'sans deux-points', Champ: 'A' }), null);
  assert.equal(S.couplesDeLaQuestion({ Fait: 'O:1;O:2', Champ: 'A;B;C' }), null);
  const lignes = S.contenuFictifDEssai().questions.lignes;
  assert.deepEqual(S.questionsDuCouple(lignes, FF01).map((l) => l.valeurs.ID),
    ['Q-000001', 'Q-000002', 'Q-000009', 'Q-000010', 'Q-000011', 'Q-000016', 'Q-000017']);
});

test('2. correction d’une ligne « Validé » : cellules, historique, autres colonnes gardées', () => {
  const m = mondeDEcriture({ questions: { [Q]: { Explication: 'Explication fictive', 'Validé par': 'validateur-fictif', 'Date de validation': '2027-01-01' } } });
  const reponse = corriger(m);
  assert.equal(reponse.dejaFait, false);
  assert.equal(reponse.versionContenu, 2);
  const fait = m.fait('FF-01');
  assert.deepEqual([fait['Colonne A'], fait.Statut, fait['Champs validés'], fait['Validé par'], fait['Modifié par']],
    ['Valeur A2', 'À valider', 'Libellé;Colonne B;Source;Page', 'validateur-fictif', 'compte-A']);
  assert.deepEqual([m.question(Q).Statut, m.question(Q)['Validé par'], m.question(Q)['Date de validation']], ['À valider', 'validateur-fictif', '2027-01-01']);
  assert.deepEqual(historique(m), [
    ['Questions', Q, 'Statut', 'Validé', 'À valider', 'fait corrigé'],
    ['Faits_fictifs', 'FF-01', 'Colonne A', 'Valeur A1', 'Valeur A2', 'réponse corrigée en jeu'],
    ['Faits_fictifs', 'FF-01', 'Statut', 'Validé', 'À valider', 'réponse corrigée en jeu'],
    ['Faits_fictifs', 'FF-01', 'Champs validés', '', 'Libellé;Colonne B;Source;Page', 'réponse corrigée en jeu'],
  ]);
  assert.deepEqual(reponse.questions.map((q) => q.ID), [Q]);
  assert.deepEqual(reponse.faits.map((f) => [f.onglet, f.ligne.ID, f.ligne['Colonne A']]), [['Faits_fictifs', 'FF-01', 'Valeur A2']]);
});

test('3. correction d’une ligne non validée : la colonne sort de la liste, le statut ne change pas', () => {
  for (const [statut, liste, attendu] of [['À valider', 'Libellé;Colonne A', 'Libellé'], ['À corriger', 'Colonne B', 'Colonne B'], ['', '', '']]) {
    const m = mondeDEcriture({ faits: { 'FF-01': { Statut: statut, 'Champs validés': liste } } });
    corriger(m);
    assert.deepEqual([m.fait('FF-01').Statut, m.fait('FF-01')['Champs validés'], m.fait('FF-01')['Colonne A']], [statut, attendu, 'Valeur A2']);
  }
});

test('4. seules les questions validées à texte propre repassent à « À valider »', () => {
  for (const colonne of S.COLONNES_DE_TEXTE_PROPRE) {
    const m = mondeDEcriture({ questions: { [Q]: { [colonne]: 'Texte fictif' } } });
    corriger(m);
    assert.equal(m.question(Q).Statut, 'À valider', colonne);
    assert.equal(m.question('Q-000009').Statut, 'Validé');
  }
  const m = mondeDEcriture({ questions: { 'Q-000002': { Explication: 'E' }, 'Q-000017': { Explication: 'E' } } });
  corriger(m);
  assert.deepEqual([m.question(Q).Statut, m.question('Q-000002').Statut, m.question('Q-000017').Statut], ['Validé', 'À valider', 'À corriger']);
  assert.ok(!m.historique().some((l) => l[3] === 'Questions'));
});

test('5. refus de la correction : rien d’écrit ; renvoi sans effet', () => {
  const refus = (surcharge, monde = {}) => {
    const m = mondeDEcriture(monde);
    const code = codeDe(() => corriger(m, surcharge));
    assert.deepEqual([m.version(), m.historique().length, m.fait('FF-02')['Colonne A']], [1, 0, 'Valeur A2']);
    return code;
  };
  assert.equal(refus({ question: 'Q-999999' }), 'question_introuvable');
  assert.equal(refus({}, { questions: { [Q]: { 'Archivé le': '2027-01-02' } } }), 'question_archivee');
  assert.equal(refus({ champ: 'Colonne B' }), 'question_modifiee');
  assert.equal(refus({}, { questions: { [Q]: { Fait: 'Faits_fictifs:FF-99' } } }), 'question_modifiee');
  assert.equal(refus({ fait: 'Faits_fictifs:FF-99' }, { questions: { [Q]: { Fait: 'Faits_fictifs:FF-99' } } }), 'fait_introuvable');
  assert.equal(refus({ fait: 'Onglet_absent:XX-01' }, { questions: { [Q]: { Fait: 'Onglet_absent:XX-01' } } }), 'fait_introuvable');
  assert.equal(refus({}, { faits: { 'FF-01': { 'Archivé le': '2027-01-02' } } }), 'fait_archive');
  assert.equal(refus({}, { faits: { 'FF-05': { ID: 'FF-01' } } }), 'fait_en_double');
  assert.equal(refus({ champ: 'Statut' }, { questions: { [Q]: { Champ: 'Statut' } } }), 'champ_introuvable');
  assert.equal(refus({ champ: 'Colonne Z' }, { questions: { [Q]: { Champ: 'Colonne Z' } } }), 'champ_introuvable');
  assert.equal(refus({ apres: '  ' }), 'valeur_invalide');
  assert.equal(refus({ apres: 'a'.repeat(1001) }), 'valeur_invalide');
  assert.equal(refus({ avant: 'Autre' }), 'fait_modifie');
  assert.equal(refus({ nombre: 6 }), 'questions_differentes');
  assert.equal(refus({ nombre: '7' }), 'message_invalide');
  assert.equal(refus({ fait: 'sans deux-points' }), 'message_invalide');
  assert.equal(refus({ fait: 'Questions:Q-000001' }), 'message_invalide');
  const sansColonne = { onglets: { Autres: { enTete: ['ID', 'Colonne A'], lignes: [{ ID: 'X-1', 'Colonne A': 'v' }] } }, questions: { [Q]: { Fait: 'Autres:X-1' } } };
  assert.equal(refus({ fait: 'Autres:X-1' }, sansColonne), 'onglet_inattendu');

  const m = mondeDEcriture();
  corriger(m);
  const [version, lignes] = [m.version(), m.historique().length];
  const renvoi = corriger(m);
  assert.equal(renvoi.dejaFait, true);
  assert.deepEqual([m.version(), m.historique().length], [version, lignes]);
  assert.deepEqual([renvoi.questions[0].ID, renvoi.faits[0].ligne['Colonne A']], [Q, 'Valeur A2']);
});

const DEUX_ONGLETS = {
  onglets: {
    Autres: {
      enTete: ['ID', 'Libellé', 'Colonne A', 'Statut', 'Champs validés', 'Archivé le', 'Modifié le', 'Modifié par'],
      lignes: [{ ID: 'X-1', 'Libellé': 'Antibiotique Y', 'Colonne A': 'Valeur X', Statut: 'À valider', 'Champs validés': '', 'Archivé le': '' }],
    },
  },
};

test('6. validation : fait validé, partiel, plusieurs faits, ordre des étapes', () => {
  const valide = mondeDEcriture({ questions: { [Q]: { Statut: 'À valider' } } });
  const reponse = valider(valide);
  assert.deepEqual([valide.question(Q).Statut, valide.question(Q)['Validé par'], valide.question(Q)['Date de validation']], ['Validé', 'compte-A', INSTANT]);
  assert.deepEqual(reponse.faits, []);
  assert.deepEqual(historique(valide), [['Questions', Q, 'Statut', 'À valider', 'Validé', 'validation en jeu']]);

  // Question déjà validée, fait partiel : seul le fait est écrit.
  const partiel = mondeDEcriture({ questions: { [Q]: { Fait: 'Faits_fictifs:FF-02' } } });
  const ecrit = valider(partiel);
  assert.equal(partiel.fait('FF-02')['Champs validés'], 'Libellé;Colonne A;Source;Page');
  assert.equal(partiel.fait('FF-02').Statut, 'À valider');
  assert.deepEqual(ecrit.questions, []);
  assert.equal(valider(partiel).dejaFait, true);

  // Plusieurs faits de deux onglets, un même fait cité deux fois.
  const m = mondeDEcriture({
    ...DEUX_ONGLETS,
    questions: { [Q]: { Statut: 'À valider', Fait: 'Faits_fictifs:FF-02;Autres:X-1;Faits_fictifs:FF-03;Faits_fictifs:FF-02', Champ: 'Colonne A;Colonne A;Colonne A;Colonne B' } },
  });
  m.etat.appels.length = 0;
  valider(m, Q, vuDe(m, Q, ['Libellé']));
  assert.equal(m.fait('FF-02')['Champs validés'], 'Libellé;Colonne A;Colonne B');
  assert.equal(m.fait('FF-03')['Champs validés'], 'Libellé;Colonne A');
  assert.equal(m.fait('X-1', 'Autres')['Champs validés'], 'Libellé;Colonne A');
  const autre = mondeDEcriture({ ...DEUX_ONGLETS, questions: { [Q]: { Statut: 'À valider', Fait: 'Faits_fictifs:FF-02;Autres:X-1;Faits_fictifs:FF-03' } } });
  const vraiAutre = autre.contexte.ecrireLignesEntieres;
  const ordre = [];
  autre.contexte.ecrireLignesEntieres = (...a) => { ordre.push([a[1], a[2].length]); vraiAutre(...a); };
  valider(autre, Q, vuDe(autre, Q, ['Libellé', 'Source']));
  assert.deepEqual(ordre, [['Faits_fictifs', 2], ['Autres', 1], ['Questions', 1]]);
});

test('7. refus de la validation', () => {
  const nouveau = () => mondeDEcriture({ questions: { [Q]: { Statut: 'À valider', 'Énoncé': 'Énoncé fictif' } } });
  const refus = (retoucher) => {
    const m = nouveau();
    const vu = vuDe(m, Q);
    retoucher(vu, m);
    const code = codeDe(() => valider(m, Q, vu));
    assert.deepEqual([m.version(), m.historique().length, m.question(Q).Statut], [1, 0, 'À valider']);
    return code;
  };
  for (const colonne of S.COLONNES_VUES_D_UNE_QUESTION) assert.equal(refus((vu) => { vu.question[colonne] += 'x'; }), 'question_modifiee', colonne);
  for (const colonne of ['Libellé', 'Colonne A', 'Source', 'Page']) assert.equal(refus((vu) => { vu.faits[0].colonnes[colonne] += 'x'; }), 'fait_modifie', colonne);
  assert.equal(refus((vu) => { vu.faits.push({ fait: 'Faits_fictifs:FF-02', colonnes: { 'Libellé': 'Bactérie B' } }); }), 'message_invalide');
  assert.equal(refus((vu) => { vu.faits.push(vu.faits[0]); }), 'message_invalide');
  assert.equal(refus((vu) => { vu.faits = []; }), 'message_invalide');
  assert.equal(refus((vu) => { delete vu.faits[0].colonnes['Colonne A']; }), 'message_invalide');
  assert.equal(refus((vu) => { delete vu.question.Champ; }), 'message_invalide');
  assert.equal(refus((vu) => { vu.question.Palier = ''; }), 'message_invalide');
  assert.equal(refus((vu) => { vu.faits[0].colonnes['Validé par'] = 'validateur-fictif'; }), 'champ_introuvable');
  assert.equal(refus((vu) => { vu.faits[0].colonnes = Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`C${i}`, ''])); }), 'message_invalide');
});

test('8. déroulé : ordre des appels, relecture, renvoi, journal sans valeur', () => {
  const m = mondeDEcriture({ questions: { [Q]: { Explication: 'Explication fictive' } } });
  m.etat.appels.length = 0;
  corriger(m);
  assert.deepEqual(m.etat.appels.filter((n) => n !== 'lireOnglet'), ['exigerDroit', 'sousVerrou', 'exigerDroit', 'creerOnglet', 'trouverLigne', 'ecrireLigne',
    'ajouterLignes', 'ecrireLignesEntieres', 'forcerEcriture', 'ecrireLignesEntieres', 'forcerEcriture']);

  const casse = mondeDEcriture();
  casse.contexte.ecrireLignesEntieres = () => {};
  assert.equal(codeDe(() => corriger(casse)), 'relecture_differente');
  assert.ok(casse.etat.erreurs[0].includes('FF-01') && casse.etat.erreurs[0].includes('Colonne A'));
  assert.ok(!/Valeur|Bactérie/.test(casse.etat.erreurs[0]));

  for (const preparer of [(x) => { x.etat.droit = false; }, (x) => { x.etat.proprietes.IMPORT_ETAT = 'en_application'; }]) {
    const x = mondeDEcriture();
    preparer(x);
    assert.ok(codeDe(() => corriger(x)));
    assert.deepEqual([x.version(), x.historique().length], [1, 0]);
  }
});

const sansDefaut = (m) => {
  const paquet = m.paquet('internes');
  assert.deepEqual(S.controlerPaquetInternes(paquet, m.contenuActuel()), []);
  return paquet;
};

test('9. filtre : après correction, aucune question du couple ; les autres colonnes restent', () => {
  const m = mondeDEcriture();
  corriger(m);
  const paquet = sansDefaut(m);
  assert.deepEqual(ids(paquet), ['Q-000004']);
  const autre = mondeDEcriture({ questions: { 'Q-000004': { Fait: 'Faits_fictifs:FF-01', Champ: 'Colonne B' } } });
  corriger(autre, { nombre: 7 });
  const apres = sansDefaut(autre);
  assert.ok(ids(apres).includes('Q-000004'));
  const ligne = apres.faits.Faits_fictifs.find((f) => f.ID === 'FF-01');
  assert.ok(!('Colonne A' in ligne));
  assert.equal(ligne['Colonne B'], 'Valeur B1');
});

// Chaque écriture, une à une, puis coupure : une exception après la n-ième.
function couperApres(m, n) {
  const noms = ['creerOnglet', 'ecrireLigne', 'ajouterLignes', 'ecrireLignesEntieres'];
  const vrais = noms.map((nom) => m.contexte[nom]);
  let faites = 0;
  noms.forEach((nom, i) => {
    m.contexte[nom] = (...a) => {
      if (faites === n) throw new Error('coupure');
      faites += 1;
      return vrais[i](...a);
    };
  });
  return () => noms.forEach((nom, i) => { m.contexte[nom] = vrais[i]; });
}

test('10. filtre : coupure après chaque étape, rien de non validé ; le renvoi termine', () => {
  const depart = () => mondeDEcriture({ questions: { [Q]: { Statut: 'À valider', Explication: 'Explication fictive' } } });
  for (let n = 0; n < 6; n += 1) {
    const m = depart();
    const retablir = couperApres(m, n);
    const vu = vuDe(m, Q);
    try { valider(m, Q, vu); } catch { /* coupure voulue */ }
    const paquet = sansDefaut(m);
    if (ids(paquet).includes(Q)) assert.equal(m.question(Q).Statut, 'Validé');
    retablir();
    valider(m, Q, vu);
    assert.ok(ids(sansDefaut(m)).includes(Q), `validation coupée après ${n}`);
  }
  for (let n = 0; n < 7; n += 1) {
    const m = mondeDEcriture({ questions: { [Q]: { Explication: 'Explication fictive' } } });
    const retablir = couperApres(m, n);
    try { corriger(m); } catch { /* coupure voulue */ }
    for (const q of sansDefaut(m).questions) {
      const fait = m.paquet('internes').faits.Faits_fictifs.find((f) => f.ID === 'FF-01');
      if (q.ID === Q) assert.equal(fait['Colonne A'], 'Valeur A1');
    }
    retablir();
    corriger(m);
    assert.equal(m.fait('FF-01')['Colonne A'], 'Valeur A2');
    assert.ok(!ids(sansDefaut(m)).includes(Q), `correction coupée après ${n}`);
  }
});

test('11. filtre : un swipe sans texte propre revient avec la valeur, une question expliquée non', () => {
  const m = mondeDEcriture({ questions: { [Q]: { Explication: 'Explication fictive' }, 'Q-000009': { Fait: 'Faits_fictifs:FF-01' } } });
  corriger(m);
  assert.ok(!ids(sansDefaut(m)).includes('Q-000009'));
  valider(m, 'Q-000009', vuDe(m, 'Q-000009'));
  const paquet = sansDefaut(m);
  assert.ok(ids(paquet).includes('Q-000009'));
  assert.ok(!ids(paquet).includes(Q));
});

test('12. filtre : question validée, servie avec toutes les colonnes vues', () => {
  const m = mondeDEcriture({ questions: { [Q]: { Statut: 'À valider', Fait: 'Faits_fictifs:FF-03' } } });
  assert.ok(!ids(sansDefaut(m)).includes(Q));
  const vu = vuDe(m, Q);
  valider(m, Q, vu);
  const paquet = sansDefaut(m);
  assert.ok(ids(paquet).includes(Q));
  const fait = paquet.faits.Faits_fictifs.find((f) => f.ID === 'FF-03');
  for (const [colonne, valeur] of Object.entries(vu.faits[0].colonnes)) assert.equal(fait[colonne], valeur);
});

test('13. filtre : monde invisible ou archivé, toujours absente', () => {
  for (const monde of ['MON-02', 'MON-03']) {
    const m = mondeDEcriture({ questions: { [Q]: { Statut: 'À valider', Monde: monde } } });
    valider(m);
    assert.equal(m.question(Q).Statut, 'Validé');
    assert.ok(!ids(sansDefaut(m)).includes(Q), monde);
  }
});

// Générateur à graine fixe (mulberry32).
function hasard(graine) {
  let a = graine;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('14. filtre, tirage : au moins 2 000 écritures, jamais un texte ni une valeur non validés chez les internes', () => {
  const tirer = hasard(316);
  const choisir = (liste) => liste[Math.floor(tirer() * liste.length)];
  const QUESTIONS = ['Q-000001', 'Q-000002', 'Q-000003', 'Q-000004', 'Q-000005', 'Q-000009', 'Q-000010', 'Q-000011'];
  const textes = (paquet) => [
    ...paquet.questions.flatMap((q) => ['Énoncé', 'Explication', 'Réponse propre', 'Leurres'].map((c) => `${q.ID}|${c}|${q[c] ?? ''}`)),
    ...Object.values(paquet.faits).flat().flatMap((f) => Object.entries(f).map(([c, v]) => `${f.ID}|${c}|${v}`)),
  ];
  let faites = 0;
  let coupees = 0;
  for (let serie = 0; faites < 2000; serie += 1) {
    const m = mondeDEcriture({
      questions: Object.fromEntries(QUESTIONS.filter(() => tirer() < 0.4).map((id) => [id, { Explication: `Explication ${id}`, Statut: choisir(['Validé', 'À valider']) }])),
    });
    // Validé au départ : les textes des questions « Validé », les colonnes des faits « Validé » ou citées dans `Champs validés`.
    const contenu = m.contenuActuel();
    const permis = new Set([
      ...textes({ questions: contenu.questions.lignes.map((l) => l.valeurs).filter((q) => q.Statut === 'Validé'), faits: {} }),
      ...contenu.faits.Faits_fictifs.lignes.map((l) => l.valeurs).flatMap((f) => Object.entries(f)
        .filter(([c]) => c === 'ID' || f.Statut === 'Validé' || S.lireListe(f['Champs validés']).includes(c))
        .map(([c, v]) => `${f.ID}|${c}|${v}`)),
    ]);
    for (let pas = 0; pas < 25; pas += 1) {
      const id = choisir(QUESTIONS);
      const coupe = tirer() < 0.2;
      const retablir = coupe ? couperApres(m, Math.floor(tirer() * 6)) : () => {};
      const accepte = [];
      let code = null;
      try {
        if (tirer() < 0.5) {
          const vu = vuDe(m, id);
          // Ce qui est vu est validé dès que la demande est acceptée, même coupée en route.
          for (const c of ['Énoncé', 'Explication', 'Réponse propre', 'Leurres']) accepte.push(`${id}|${c}|${vu.question[c]}`);
          for (const { fait, colonnes } of vu.faits) for (const [c, v] of Object.entries(colonnes)) accepte.push(`${fait.split(':')[1]}|${c}|${v}`, `${fait.split(':')[1]}|ID|${fait.split(':')[1]}`);
          valider(m, id, vu);
        } else {
          const couple = choisir(S.couplesDeLaQuestion(m.question(id)));
          const fait = m.fait(couple.identifiant);
          m.executer('actionCorrigerReponse', {
            question: id, fait: `${couple.onglet}:${couple.identifiant}`, champ: couple.champ, avant: String(fait[couple.champ]),
            apres: `Valeur ${Math.floor(tirer() * 4)}`, nombre: S.questionsDuCouple(lignesDe(m, 'Questions'), couple).length,
          });
        }
      } catch (erreur) {
        code = erreur.code ?? erreur.message;
      }
      retablir();
      if (code !== null && code !== 'coupure') assert.fail(`refus inattendu : ${code}`);
      if (code === 'coupure') coupees += 1;
      faites += 1;
      accepte.forEach((t) => permis.add(t));
      for (const t of textes(sansDefaut(m))) assert.ok(permis.has(t), `série ${serie}, pas ${pas} : ${t}`);
    }
  }
  assert.ok(coupees > 100, `${coupees} coupures`);
});
