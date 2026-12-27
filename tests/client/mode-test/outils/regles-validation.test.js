// Tests 15 à 23 du lot 316 : règles pures de la correction d'un fait et de la validation. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { registreDesMecaniques } from '../../../../client/jeu/ecran/mecaniques.js';
import { indexModifie, TEXTES_DES_OUTILS as T, texteDeLErreur } from '../../../../client/mode-test/outils/regles-outils.js';
import * as V from '../../../../client/mode-test/outils/regles-validation.js';
import { indexDe, serveurDeValidation, serveurFictif } from './aide.js';

const admin = (serveur) => indexDe(serveur.paquet('admin'));
const questionsDe = (index) => [...index.questionsParId.keys()];
const posees = (index, id) => V.niveauxQuiPosent(index, id).map((p) => p.niveau.ID);
const valider = (serveur, id) => serveur.executer('actionValiderQuestion', {
  action: 'validerQuestion', question: id, vu: V.ceQueLaQuestionMontre(admin(serveur), id).vu,
});

test('15. index modifié égal à celui du paquet reconstruit ; l’index de départ ne change pas', () => {
  const serveur = serveurDeValidation();
  const depart = admin(serveur);
  const photo = JSON.stringify([...depart.questionsParId, ...depart.faitsParCle, depart.etatDesQuestions]);
  const questions = new Map();
  const faits = new Map();
  const noter = (reponse) => {
    for (const ligne of reponse.questions) questions.set(ligne.ID, { ligne });
    for (const { onglet, ligne } of reponse.faits) faits.set(`${onglet}:${ligne.ID}`, ligne);
    const attendu = admin(serveur);
    const obtenu = indexModifie(depart, { questions, faits });
    assert.deepEqual(obtenu.etatDesQuestions, attendu.etatDesQuestions);
    for (const cle of faits.keys()) assert.deepEqual(obtenu.faitsParCle.get(cle), attendu.faitsParCle.get(cle));
  };
  noter(valider(serveur, 'Q-000002'));
  noter(serveur.executer('actionCorrigerReponse', {
    action: 'corrigerReponse', question: 'Q-000001', fait: 'Faits_fictifs:FF-01', champ: 'Colonne A',
    avant: 'Valeur A1', apres: 'Valeur A2', nombre: V.questionsTouchees(admin(serveur), { onglet: 'Faits_fictifs', identifiant: 'FF-01', champ: 'Colonne A' }).length,
  }));
  noter(valider(serveur, 'Q-000005'));
  assert.equal(JSON.stringify([...depart.questionsParId, ...depart.faitsParCle, depart.etatDesQuestions]), photo);
});

test('16. questions touchées comme au serveur ; questions qui montrent la valeur, puis écartées', () => {
  const serveur = serveurDeValidation({ questions: { 'Q-000005': { Champ: 'Colonne B' } } });
  const index = admin(serveur);
  const lignes = serveur.contenuActuel().questions.lignes;
  for (const [identifiant, champ] of [['FF-01', 'Colonne A'], ['FF-02', 'Colonne A'], ['FF-02', 'Colonne B'], ['FF-01', 'Libellé']]) {
    const couple = { onglet: 'Faits_fictifs', identifiant, champ };
    const duServeur = serveur.contexte.questionsDuCouple(lignes, couple).map((l) => l.valeurs.ID);
    assert.deepEqual(V.questionsTouchees(index, couple), duServeur.filter((id) => index.questionsParId.has(id)));
  }
  // Le libellé, testé par une question, est montré par le tri.
  const autre = serveurDeValidation({ questions: { 'Q-000005': { Champ: 'Libellé' } } });
  const depart = admin(autre);
  const couple = { onglet: 'Faits_fictifs', identifiant: 'FF-02', champ: 'Libellé' };
  const montrent = V.questionsQuiMontrent(depart, couple);
  assert.ok(montrent.includes('Q-000009'));
  assert.ok(!montrent.includes('Q-000004'), 'le QCU ne montre pas le libellé');
  assert.ok(!montrent.includes('Q-000005'), 'les questions touchées sont à part');
  autre.executer('actionCorrigerReponse', {
    action: 'corrigerReponse', question: 'Q-000005', fait: 'Faits_fictifs:FF-02', champ: 'Libellé',
    avant: 'Bactérie B', apres: 'Bactérie corrigée', nombre: V.questionsTouchees(depart, couple).length,
  });
  assert.equal(V.niveauxQuiPosent(indexDe(autre.paquet('internes')), 'Q-000009').length, 0);
});

test('17. valeurs connues : tables de tous les niveaux, puis valeurs présentes, sans doublon ni vide', () => {
  const serveur = serveurDeValidation({ faits: { 'FF-05': { 'Colonne A': 'Valeur A10' }, 'FF-06': { 'Colonne A': '' } } });
  serveur.contenu.niveaux.lignes[1].valeurs['Réglages'] = JSON.stringify({ v: 1, correspondances: { 'Faits_fictifs:Colonne A': { 'Valeur Z': 'Réponse 1', 'Valeur A1': 'Réponse 2' } } });
  const { lues, autres } = V.valeursConnues(admin(serveur), 'Faits_fictifs', 'Colonne A');
  assert.deepEqual(lues, ['Valeur A1', 'Valeur A2', 'Valeur A3', 'Valeur Z']);
  assert.ok(autres.includes('Valeur A10') && !autres.includes('') && !autres.includes('Valeur A1'));
  assert.equal(new Set(autres).size, autres.length);
});

test('18. ce que la question montre : swipe avec et sans énoncé, QCU, tri, source, réponses par niveau, posée nulle part', () => {
  const serveur = serveurDeValidation({ questions: { 'Q-000005': { 'Énoncé': 'Énoncé fictif' } }, faits: { 'FF-02': { Page: '', Source: 'S1' } } });
  const index = admin(serveur);
  const de = (id) => V.ceQueLaQuestionMontre(index, id);

  const sansEnonce = de('Q-000001');
  assert.deepEqual(Object.keys(sansEnonce.vu.faits[0].colonnes).sort(), ['Colonne A', 'Libellé', 'Page', 'Source']);
  assert.deepEqual(sansEnonce.reponses, [{ titre: '', lignes: ['Premier'] }]);
  assert.deepEqual(Object.keys(sansEnonce.vu.question), [...V.COLONNES_VUES_D_UNE_QUESTION]);
  assert.ok(!('Libellé' in de('Q-000005').vu.faits[0].colonnes), 'avec énoncé, la carte ne montre pas le fait');
  assert.deepEqual(Object.keys(de('Q-000004').vu.faits[0].colonnes).sort(), ['Colonne A', 'Source']);
  assert.deepEqual(de('Q-000004').reponses[0].lignes, ['Réponse 1']);

  const tri = de('Q-000009');
  assert.deepEqual(tri.vu.faits.map((f) => f.fait), ['Faits_fictifs:FF-01', 'Faits_fictifs:FF-02']);
  assert.deepEqual(tri.reponses[0].lignes, ['Bactérie A → Réponse 1', 'Bactérie B → Réponse 2']);

  const deuxNiveaux = serveurDeValidation();
  const niveaux = deuxNiveaux.contenu.niveaux.lignes;
  const autres = JSON.parse(niveaux[0].valeurs['Réglages']);
  autres.swipe.directions[0].libelle = 'Autre libellé';
  autres.swipe.carte = ['Faits_fictifs:Colonne B'];
  niveaux[1].valeurs['Réglages'] = JSON.stringify(autres);
  const composition = deuxNiveaux.contenu.composition.lignes;
  composition.push({ numero: composition.length + 2, valeurs: { ...composition[0].valeurs, ID: 'CMP-000009', Niveau: 'NIV-0002' } });
  const fusion = V.ceQueLaQuestionMontre(admin(deuxNiveaux), 'Q-000001');
  assert.deepEqual(Object.keys(fusion.vu.faits[0].colonnes).sort(), ['Colonne A', 'Colonne B', 'Libellé', 'Page', 'Source']);
  assert.deepEqual(fusion.reponses.map((r) => r.lignes[0]), ['Premier', 'Autre libellé']);

  const casfm = V.ceQueLaQuestionMontre(admin(serveurDeValidation({ faits: { 'FF-01': { Page: '' } } })), 'Q-000001');
  assert.ok(!('Page' in casfm.vu.faits[0].colonnes) && !('Pages CASFM' in casfm.vu.faits[0].colonnes), 'colonne absente : jamais');
  const sansSource = serveurDeValidation({ faits: { 'FF-01': { Source: '', Page: '' } } });
  const ecran = V.ecranDeValidation(admin(sansSource), 'Q-000001');
  assert.equal(ecran.faits[0].lignes.at(-1).valeur, T.sansSource);
  assert.equal(ecran.libelleBouton, T.valider);
  assert.equal(de('Q-000017'), null);
});

test('19. ce qui est validé est posé : chaque question, dans les mêmes niveaux chez l’interne', () => {
  let validees = 0;
  for (const id of questionsDe(admin(serveurDeValidation()))) {
    const serveur = serveurDeValidation();
    const avant = admin(serveur);
    if (V.ceQueLaQuestionMontre(avant, id) === null) continue;
    valider(serveur, id);
    const internes = indexDe(serveur.paquet('internes'));
    const visibles = posees(admin(serveur), id).filter((n) => n !== 'NIV-0002');
    assert.deepEqual(posees(internes, id), visibles, id);
    assert.equal(V.resteAValider(admin(serveur), id), false, id);
    validees += 1;
  }
  assert.ok(validees >= 6);
});

test('20. chaque mécanique du registre déclare ce qu’elle montre', async () => {
  const { colonnesMontreesDe } = await import('../../../../client/jeu/ecran/mecaniques.js');
  const index = admin(serveurDeValidation());
  const noms = [...registreDesMecaniques().keys()];
  assert.deepEqual(noms.sort(), ['qcm', 'qcu', 'swipe', 'tri']);
  const [{ niveau, question }] = V.niveauxQuiPosent(index, 'Q-000001');
  for (const nom of noms) {
    assert.ok(Array.isArray(colonnesMontreesDe(nom, { question, ligne: index.questionsParId.get('Q-000001'), niveau, index })), nom);
  }
});

test('21. reste à valider, question suivante, questions qui reviennent', () => {
  const index = admin(serveurDeValidation());
  assert.equal(V.resteAValider(index, 'Q-000001'), false);
  for (const id of ['Q-000002', 'Q-000003', 'Q-000005']) assert.equal(V.resteAValider(index, id), true, id);
  const vues = ['Q-000002', 'Q-000001', 'Q-000003', 'Q-000005'];
  const apres = (depuis, passees) => V.prochaineAValider({ vues, index, apres: depuis, passees });
  assert.equal(apres('Q-000002'), 'Q-000003');
  assert.equal(apres('Q-000005'), 'Q-000002');
  assert.equal(apres(null), 'Q-000002');
  assert.equal(apres('Q-000005', new Set(['Q-000002'])), 'Q-000003');
  assert.equal(V.prochaineAValider({ vues: ['Q-000003'], index, apres: 'Q-000003' }), null);
  assert.equal(V.prochaineAValider({ vues: ['Q-000001'], index, apres: null }), null);
  const commun = admin(serveurDeValidation({ questions: { 'Q-000016': { 'Mécanique': 'swipe' } } }));
  assert.ok(V.quiReviennent(commun, 'Q-000003').includes('Q-000011'), 'validé avec le fait FF-03');
  assert.ok(!V.quiReviennent(commun, 'Q-000003').includes('Q-000003'));
});

test('22. résumé d’une correction et phrases du dialogue', () => {
  const index = admin(serveurDeValidation());
  const couple = { onglet: 'Faits_fictifs', identifiant: 'FF-01', champ: 'Colonne A' };
  const resume = V.resumeDeLaCorrection({ index, couple, apres: 'Valeur inconnue' });
  assert.deepEqual(resume.touchees, V.questionsTouchees(index, couple));
  assert.deepEqual(resume.aRelire, ['Q-000002']);
  assert.ok(resume.plusPosees.includes('Q-000001'));
  const phrases = V.phrasesDeLaCorrection(resume, index);
  assert.ok(phrases.startsWith(T.touche.replace('{n}', String(resume.touchees.length))));
  assert.ok(phrases.includes(T.aRelireUne));
  assert.ok(phrases.includes(T.plusPoseesNullePart.split('{n}')[1]) || phrases.includes(T.plusPoseesNullePartUne));
  const vide = { touchees: ['Q-000001'], montrent: [], aRelire: [], plusPosees: [], effet: V.resumeDeLaCorrection({ index, couple: { ...couple, champ: 'Page' }, apres: '9' }).effet };
  assert.ok(V.phrasesDeLaCorrection(vide, index).startsWith(T.toucheUne));
  const boss = V.resumeDeLaCorrection({ index, couple: { onglet: 'Faits_fictifs', identifiant: 'FF-02', champ: 'Libellé' }, apres: 'Bactérie corrigée' });
  assert.ok(boss.effet.niveauxVides.length >= 0 && Array.isArray(boss.effet.bossFermes));
});

test('23. libellé du bouton ; textes figés ; chaque code a son texte ; annonces courtes', () => {
  const source = (n) => [{ source: 's'.repeat(n), page: '' }];
  const fixe = T.boutonValiderSource.replace('{source}', '').length;
  const longueur = (n) => V.libelleDuBoutonValider(source(n));
  assert.equal(longueur(0 + 40 - fixe).length, 40);
  assert.equal(longueur(40 - fixe + 1), T.valider);
  assert.equal(V.libelleDuBoutonValider([]), T.valider);
  assert.equal(V.libelleDuBoutonValider([...source(1), ...source(2)]), T.valider);
  const figes = {
    corrigerReponse: 'Corriger la réponse', valider: 'Valider', passer: 'Passer', voirLaLigne: 'Voir toute la ligne', sansSource: 'Aucune source notée', vide: '(vide)',
    enCours: 'Enregistrement…', validee: '{id} validée', toutValide: 'Plus rien à valider',
  };
  for (const [cle, texte] of Object.entries(figes)) assert.equal(T[cle], texte, cle);
  for (const code of ['fait_modifie', 'questions_differentes', 'fait_introuvable', 'fait_en_double', 'fait_archive', 'onglet_inattendu', 'champ_introuvable']) {
    assert.notEqual(texteDeLErreur(code), texteDeLErreur('code_inconnu'), code);
  }
  for (const annonce of [T.enregistre, T.toutValide, T.validee.replace('{id}', 'Q-000001')]) assert.ok(annonce.length <= 32, annonce);
  assert.ok(serveurFictif());
});

test('26. règles pures, noms uniques au serveur, « Validé » écrit par planDeValidation seule, fichiers dans la coquille', () => {
  const lire = (chemin) => readFileSync(new URL(`../../../../${chemin}`, import.meta.url), 'utf8');
  assert.doesNotMatch(lire('client/mode-test/outils/regles-validation.js').replace(/^\s*\/\/.*$/gm, ''), /\bdocument\b|\bwindow\b|\bfetch\b|new Date|Date\.now|Math\.random|indexedDB/);
  const dossiers = ['serveur', 'serveur/logique'];
  const noms = dossiers.flatMap((dossier) => readdirSync(new URL(`../../../../${dossier}/`, import.meta.url))
    .filter((f) => f.endsWith('.js'))
    .flatMap((f) => [...lire(`${dossier}/${f}`).matchAll(/^(?:async )?(?:function|const|let|var) ([A-Za-zÀ-ÿ_0-9]+)/gm)].map((m) => m[1])));
  const doubles = noms.filter((n, i) => noms.indexOf(n) !== i);
  assert.deepEqual(doubles, ['journaliserSansLever'], 'seul doublon, antérieur au lot');
  const regles = lire('serveur/logique/faits-et-validation.js');
  assert.equal([...regles.matchAll(/'Statut': STATUT_VALIDE\b/g)].length, 1);
  assert.ok(regles.indexOf("'Statut': STATUT_VALIDE") > regles.indexOf('function planDeValidation('));
  assert.ok(regles.indexOf("'Statut': STATUT_VALIDE") < regles.indexOf('function ligneRelue('));
  const coquille = lire('client/coquille/sw/regles-sw.js');
  for (const fichier of ['regles-validation', 'corriger-reponse', 'valider']) assert.ok(coquille.includes(`'client/mode-test/outils/${fichier}.js'`), fichier);
});
