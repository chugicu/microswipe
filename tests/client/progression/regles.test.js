// Tests 1 à 30 du lot 208 : chemin, état de la carte, ligne, options du boss. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lireReglesDuBoss as lireReglesImportee } from '../../../client/progression/regles-du-boss.js';
import { appliquerFinDePartie, calculerEtatDeLaCarte, construireChemin, estReussi, lireReglesDuBoss, mondeDuNiveau, optionsDePartie, peutJouer } from '../../../client/progression/regles.js';
import { creerPartie, optionsDuNiveau, questionsARetester, resumerPartie } from '../../../client/jeu/moteur/partie.js';
import { INDEX_FICTIF, QUESTIONS_FICTIVES, cheminFictif, fin, ligne, lignes, noeud, preparerFictif } from './chemin-fictif.js';

const etat = (...liste) => calculerEtatDeLaCarte(cheminFictif(), lignes(...liste));
const etatsDe = (e, ...ids) => ids.map((id) => noeud(e, id).etat);
const reussis = (...ids) => ids.map((id) => ligne(id, { etoiles: 1 }));

test('1. lireReglesDuBoss : celle du lot 203, réexportée', () => {
  assert.equal(lireReglesDuBoss, lireReglesImportee);
  const m = (e, s, q) => ({ 'Étoiles pour le boss': e, 'Seuil du boss': s, 'Questions du boss': q });
  assert.deepEqual(lireReglesDuBoss(m('6', '90', '4')), { etoilesRequises: 6, seuil: 90, questions: 4 });
  assert.deepEqual(lireReglesDuBoss(m('0', '90', '4')), { etoilesRequises: 0, seuil: 90, questions: 4 });
  for (const mauvais of [m('', '90', '4'), m('6', '', '4'), m('6', '90', ''), m('abc', '90', '4'), m('6', '30 (provisoire)', '4'), m('6', '0', '4'), m('6', '101', '4'), m('6', '90', '0')]) assert.equal(lireReglesDuBoss(mauvais), null);
});

test('2. construireChemin : tris, boss à part, jouable et questions', () => {
  const desordre = { mondes: [...INDEX_FICTIF.mondes].reverse(), niveaux: [{ ID: 'NIV-X', Monde: 'MON-A', Ordre: 'x', Type: 'normal' }, { ID: 'NIV-AB', Monde: 'MON-A', Ordre: '0', Type: 'boss' }, { ID: 'NIV-Z', Monde: 'MON-A', Ordre: '2', Type: 'autre' }, ...[...INDEX_FICTIF.niveaux].reverse().filter((n) => n.ID !== 'NIV-AB')] };
  const c = construireChemin(desordre, preparerFictif({ ...QUESTIONS_FICTIVES, 'NIV-X': 1 }));
  assert.deepEqual(c.map((m) => m.monde), ['MON-A', 'MON-B', 'MON-C']);
  assert.deepEqual(c[0].niveaux.map((n) => n.niveau), ['NIV-A1', 'NIV-A2', 'NIV-A3', 'NIV-A4', 'NIV-X']);
  assert.equal(c[0].boss.niveau, 'NIV-AB');
  assert.deepEqual(c[0].niveaux.map((n) => [n.jouable, n.questions]), [[true, 3], [true, 3], [false, 0], [true, 3], [true, 1]]);
  assert.deepEqual(c[0].regles, { etoilesRequises: 6, seuil: 90, questions: 4 });
});

test('3. construireChemin : anomalies', () => {
  const avec = (modifier, questions) => construireChemin(modifier(structuredClone(INDEX_FICTIF)), preparerFictif(questions));
  const deux = avec((i) => { i.niveaux.push({ ID: 'NIV-A9', Monde: 'MON-A', Ordre: '9', Type: 'boss' }); return i; }, { ...QUESTIONS_FICTIVES, 'NIV-A9': 6 });
  assert.equal(deux[0].boss.niveau, 'NIV-AB');
  assert.deepEqual(deux[0].anomalies, ['boss_en_double']);
  const sans = avec((i) => { i.niveaux = i.niveaux.filter((n) => n.ID !== 'NIV-AB'); return i; });
  assert.equal(sans[0].boss, null);
  assert.deepEqual(sans[0].anomalies, ['sans_boss']);
  const illisible = avec((i) => { i.mondes[0]['Seuil du boss'] = ''; return i; });
  assert.equal(illisible[0].regles, null);
  assert.deepEqual(illisible[0].anomalies, ['regles_du_boss_illisibles']);
  assert.equal(illisible[0].boss.jouable, false);
  const court = avec((i) => i, { ...QUESTIONS_FICTIVES, 'NIV-AB': 3 });
  assert.equal(court[0].boss.jouable, false);
  assert.deepEqual(court[0].anomalies, ['reserve_insuffisante']);
  const nonJouable = avec((i) => i, { ...QUESTIONS_FICTIVES, 'NIV-AB': 0 });
  assert.equal(nonJouable[0].boss.reserve, 0);
});

test('4. aucune ligne : premier lancement', () => {
  const e = etat();
  assert.equal(noeud(e, 'NIV-A1').etat, 'ouvert');
  assert.deepEqual(etatsDe(e, 'NIV-A2', 'NIV-A3', 'NIV-A4', 'NIV-AB', 'NIV-B1', 'NIV-BB', 'NIV-C1'), Array(7).fill('verrouille'));
  assert.deepEqual(e.mondes.map((m) => m.ouvert), [true, false, false]);
  assert.equal(e.niveauCourant, 'NIV-A1');
  assert.equal(e.totalEtoiles, 0);
  assert.equal(noeud(e, 'NIV-A1').meilleurScore, null);
});

test('5. un niveau réussi ouvre le suivant', () => {
  assert.equal(noeud(etat(ligne('NIV-A1', { etoiles: 1 })), 'NIV-A2').etat, 'ouvert');
});

test('6. niveau non jouable sauté', () => {
  const e = etat(...reussis('NIV-A1', 'NIV-A2'));
  assert.equal(noeud(e, 'NIV-A4').etat, 'ouvert');
  assert.equal(noeud(e, 'NIV-A3').jouable, false);
  assert.equal(noeud(e, 'NIV-A3').etat, 'verrouille');
});

test('7. boss : étoiles insuffisantes, puis suffisantes', () => {
  const trois = etat(...['NIV-A1', 'NIV-A2', 'NIV-A4'].map((id) => ligne(id, { etoiles: 1 })));
  assert.equal(noeud(trois, 'NIV-AB').etat, 'verrouille');
  assert.deepEqual(noeud(trois, 'NIV-AB').raisons, ['etoiles']);
  const six = etat(...['NIV-A1', 'NIV-A2', 'NIV-A4'].map((id) => ligne(id, { etoiles: 2 })));
  assert.equal(noeud(six, 'NIV-AB').etat, 'ouvert');
  assert.equal(six.niveauCourant, 'NIV-AB');
});

test('8. boss : un niveau jouable jamais joué', () => {
  const e = etat(ligne('NIV-A1', { etoiles: 3 }), ligne('NIV-A2', { etoiles: 3 }));
  assert.deepEqual(noeud(e, 'NIV-AB').raisons, ['niveaux']);
});

test('9. raisons cumulées, dans l’ordre', () => {
  assert.deepEqual(noeud(etat(), 'NIV-BB').raisons, ['monde_ferme', 'niveaux', 'etoiles']);
});

test('10. réserve insuffisante, règles illisibles', () => {
  const index = structuredClone(INDEX_FICTIF);
  const court = calculerEtatDeLaCarte(construireChemin(index, preparerFictif({ ...QUESTIONS_FICTIVES, 'NIV-AB': 3 })), new Map());
  assert.ok(noeud(court, 'NIV-AB').raisons.includes('reserve'));
  index.mondes[0]['Questions du boss'] = 'abc';
  const e = calculerEtatDeLaCarte(construireChemin(index, preparerFictif()), new Map());
  const raisons = noeud(e, 'NIV-AB').raisons;
  assert.ok(raisons.includes('regles') && !raisons.includes('etoiles') && !raisons.includes('reserve'));
  assert.equal(e.mondes[0].etoilesRequises, null);
});

test('11. monde suivant', () => {
  const tout = ['NIV-A1', 'NIV-A2', 'NIV-A4'].map((id) => ligne(id, { etoiles: 2 }));
  const rate = etat(...tout, ligne('NIV-AB', { reussites: 0, tentatives: 1, score: 0.5 }));
  assert.equal(rate.mondes[1].ouvert, false);
  const reussi = etat(...tout, ligne('NIV-AB'));
  assert.equal(reussi.mondes[1].ouvert, true);
  assert.equal(noeud(reussi, 'NIV-B1').etat, 'ouvert');
  assert.equal(reussi.niveauCourant, 'NIV-B1');
});

const toutDeA = [...['NIV-A1', 'NIV-A2', 'NIV-A4'].map((id) => ligne(id, { etoiles: 2 })), ligne('NIV-AB')];
const sansB = (index) => ({ ...index, mondes: index.mondes.filter((m) => m.ID !== 'MON-B') });

test('12. monde invisible sauté', () => {
  const avecB = [...toutDeA, ligne('NIV-B1', { etoiles: 3 })];
  const e = calculerEtatDeLaCarte(construireChemin(sansB(INDEX_FICTIF), preparerFictif()), lignes(...avecB));
  assert.deepEqual(e.mondes.map((m) => m.monde), ['MON-A', 'MON-C']);
  assert.equal(e.mondes[1].ouvert, true);
  assert.equal(e.totalEtoiles, 6);
});

test('13. monde redevenu visible : ses étoiles reviennent', () => {
  const e = etat(...toutDeA, ligne('NIV-B1', { etoiles: 3 }));
  assert.equal(e.mondes[1].etoiles, 3);
  assert.equal(noeud(e, 'NIV-B1').etat, 'reussi');
  assert.equal(e.totalEtoiles, 9);
});

test('14. un niveau réussi ouvre son monde, sans le boss précédent', () => {
  const e = etat(ligne('NIV-C1', { etoiles: 1 }));
  assert.equal(e.mondes[2].ouvert, true);
  assert.equal(noeud(e, 'NIV-C1').etat, 'reussi');
});

test('15. niveau inséré avant des niveaux réussis', () => {
  const index = structuredClone(INDEX_FICTIF);
  index.niveaux.push({ ID: 'NIV-A0', Monde: 'MON-A', Ordre: '1.5', Type: 'normal' });
  index.niveaux.find((n) => n.ID === 'NIV-A2').Ordre = '3';
  index.niveaux.find((n) => n.ID === 'NIV-A4').Ordre = '5';
  index.niveaux.find((n) => n.ID === 'NIV-A3').Ordre = '4';
  index.niveaux.find((n) => n.ID === 'NIV-A0').Ordre = '2';
  const e = calculerEtatDeLaCarte(construireChemin(index, preparerFictif({ ...QUESTIONS_FICTIVES, 'NIV-A0': 3 })), lignes(...toutDeA));
  assert.equal(noeud(e, 'NIV-A0').etat, 'ouvert');
  assert.equal(noeud(e, 'NIV-A2').etat, 'reussi');
  assert.equal(noeud(e, 'NIV-AB').etat, 'reussi');
});

test('16. monde sans boss', () => {
  const index = structuredClone(INDEX_FICTIF);
  index.niveaux = index.niveaux.filter((n) => n.ID !== 'NIV-AB');
  const e = calculerEtatDeLaCarte(construireChemin(index, preparerFictif()), lignes(...reussis('NIV-A1', 'NIV-A2', 'NIV-A4')));
  assert.equal(e.mondes[0].bossReussi, false);
  assert.equal(e.mondes[0].boss, null);
  assert.equal(e.mondes[1].ouvert, false);
});

test('17. zéro étoile requise', () => {
  const e = etat(ligne('NIV-C1', { etoiles: 0 }));
  assert.equal(noeud(e, 'NIV-CB').etat, 'ouvert');
});

test('18. tout réussi : plus de niveau courant', () => {
  const tout = Object.keys(QUESTIONS_FICTIVES).filter((id) => id !== 'NIV-A3').map((id) => ligne(id, { etoiles: 3 }));
  assert.equal(etat(...tout).niveauCourant, null);
});

test('19. monde maîtrisé', () => {
  const trois = ['NIV-A1', 'NIV-A2', 'NIV-A4'].map((id) => ligne(id, { etoiles: 3 }));
  assert.equal(etat(...trois, ligne('NIV-AB')).mondes[0].maitrise, true);
  assert.equal(etat(ligne('NIV-A1', { etoiles: 3 }), ligne('NIV-A2', { etoiles: 3 }), ligne('NIV-A4', { etoiles: 2 }), ligne('NIV-AB')).mondes[0].maitrise, false);
  assert.equal(etat(...trois).mondes[0].maitrise, false);
  const index = structuredClone(INDEX_FICTIF);
  index.niveaux = index.niveaux.filter((n) => n.ID !== 'NIV-AB');
  assert.equal(calculerEtatDeLaCarte(construireChemin(index, preparerFictif()), lignes(...trois)).mondes[0].maitrise, false);
  const inserts = structuredClone(INDEX_FICTIF);
  inserts.niveaux.push({ ID: 'NIV-A0', Monde: 'MON-A', Ordre: '9', Type: 'normal' });
  const prep = preparerFictif({ ...QUESTIONS_FICTIVES, 'NIV-A0': 3 });
  assert.equal(calculerEtatDeLaCarte(construireChemin(inserts, prep), lignes(...trois, ligne('NIV-AB'))).mondes[0].maitrise, false);
  assert.equal(calculerEtatDeLaCarte(construireChemin(inserts, prep), lignes(...trois, ligne('NIV-A0', { etoiles: 3 }), ligne('NIV-AB'))).mondes[0].maitrise, true);
});

test('20. peutJouer', () => {
  const e = etat(ligne('NIV-A1', { etoiles: 1 }), ligne('NIV-A3', { etoiles: 1 }));
  assert.equal(peutJouer(e, 'NIV-A1'), true);
  assert.equal(peutJouer(e, 'NIV-A2'), true);
  assert.equal(peutJouer(e, 'NIV-A4'), false);
  assert.equal(peutJouer(e, 'NIV-A3'), false);
  assert.equal(peutJouer(e, 'NIV-ZZZ'), false);
  assert.equal(estReussi(null), false);
});

const geler = (o) => Object.freeze(o);

test('21. première partie réussie à 2 étoiles', () => {
  const n = appliquerFinDePartie(null, geler(fin('NIV-A1', { etoiles: 2, score: 0.8 })), 'local', '2026-12-09T10:00:00.000Z');
  assert.deepEqual(n, { compte: 'local', niveau: 'NIV-A1', etoiles: 2, meilleurScore: 0.8, tentatives: 1, reussites: 1, derniereReussite: '2026-12-09T10:00:00.000Z' });
});

test('22. rejoué moins bien : étoiles et score gardés', () => {
  const avant = geler(ligne('NIV-A1', { etoiles: 3, score: 1 }));
  const n = appliquerFinDePartie(avant, geler(fin('NIV-A1', { etoiles: 1, score: 0.6 })), 'local', 'T');
  assert.equal(n.etoiles, 3);
  assert.equal(n.meilleurScore, 1);
  assert.equal(n.tentatives, 2);
  assert.equal(n.reussites, 2);
});

test('23. partie non réussie : réussites et date inchangées', () => {
  const avant = geler(ligne('NIV-A1', { etoiles: 1, score: 0.7 }));
  const n = appliquerFinDePartie(avant, geler(fin('NIV-A1', { etoiles: 0, score: 0.2, reussi: false })), 'local', 'T');
  assert.equal(n.reussites, 1);
  assert.equal(n.derniereReussite, avant.derniereReussite);
  assert.equal(n.tentatives, 2);
});

test('24. boss : aucune étoile', () => {
  const n = appliquerFinDePartie(null, geler(fin('NIV-AB', { etoiles: 0, score: 0.95, type: 'boss' })), 'local', 'T');
  assert.equal(n.etoiles, 0);
  assert.equal(n.reussites, 1);
});

test('25. mode test ou autre mode : rien', () => {
  const avant = geler(ligne('NIV-A1'));
  assert.equal(appliquerFinDePartie(avant, geler(fin('NIV-A1', { modeTest: true })), 'local', 'T'), null);
  assert.equal(appliquerFinDePartie(avant, geler(fin('NIV-A1', { mode: 'entrainement' })), 'local', 'T'), null);
});

const base = { idPartie: 'pabcdefghi', seuilsEtoiles: [60, 80, 100], seuilDeReussite: 60, tirage: null, reTestAutorise: true, modeTest: false };

test('26. optionsDePartie : niveau normal ou monde nul', () => {
  const c = cheminFictif();
  assert.equal(optionsDePartie(c[0], 'NIV-A1', base, Math.random), base);
  assert.equal(optionsDePartie(null, 'NIV-A1', base, Math.random), base);
});

test('27. optionsDePartie : boss', () => {
  const c = cheminFictif();
  const alea = () => 0.5;
  const o = optionsDePartie(c[0], 'NIV-AB', base, alea);
  assert.equal(o.seuilsEtoiles, null);
  assert.equal(o.seuilDeReussite, 90);
  assert.equal(o.tirage.nombre, 4);
  assert.equal(o.tirage.aleatoire, alea);
  assert.equal(o.reTestAutorise, false);
  assert.equal(o.idPartie, 'pabcdefghi');
  assert.equal(o.modeTest, false);
  const ferme = cheminFictif(INDEX_FICTIF, { ...QUESTIONS_FICTIVES, 'NIV-AB': 3 });
  assert.throws(() => optionsDePartie(ferme[0], 'NIV-AB', base, alea), { code: 'boss_ferme' });
});

function suite(valeurs) {
  let i = 0;
  return () => valeurs[i++ % valeurs.length];
}

const reserve = Array.from({ length: 6 }, (_, k) => ({ id: `Q-${k}`, mecanique: 'swipe', attendu: ['oui'], simplifie: false }));

test('28. chaque tentative tire une nouvelle série', () => {
  const niveauPrepare = { niveau: 'NIV-AB', type: 'boss', jouable: true, questions: reserve, simplifie: false };
  const c = cheminFictif();
  const creer = (alea) => creerPartie(niveauPrepare, optionsDePartie(c[0], 'NIV-AB', base, alea));
  const a = creer(suite([0.1, 0.9, 0.5, 0.3]));
  const b = creer(suite([0.8, 0.2, 0.7, 0.4]));
  for (const p of [a, b]) {
    assert.equal(p.questions.length, 4);
    assert.equal(new Set(p.questions.map((q) => q.id)).size, 4);
    assert.ok(p.questions.every((q) => reserve.some((r) => r.id === q.id)));
  }
  assert.notDeepEqual(a.questions.map((q) => q.id), b.questions.map((q) => q.id));
});

test('29. partie de boss : seuil et re-test', () => {
  const niveauPrepare = { niveau: 'NIV-AB', type: 'boss', jouable: true, questions: reserve, simplifie: false };
  const c = cheminFictif();
  const finir = (justes) => {
    let etatPartie = creerPartie(niveauPrepare, optionsDePartie(c[0], 'NIV-AB', base, suite([0, 0, 0, 0])));
    etatPartie = { ...etatPartie, reponses: etatPartie.questions.map((_, i) => ({ resultat: i < justes ? 1 : 0, reponseDonnee: [], temps: 1 })) };
    return { resume: resumerPartie(etatPartie), retests: questionsARetester(etatPartie) };
  };
  const trois = finir(3);
  assert.equal(trois.resume.reussi, false);
  assert.equal(trois.resume.etoiles, 0);
  assert.deepEqual(trois.retests, []);
  const quatre = finir(4);
  assert.equal(quatre.resume.reussi, true);
  assert.deepEqual(quatre.retests, []);
});

test('30. mondeDuNiveau', () => {
  const c = cheminFictif();
  assert.equal(mondeDuNiveau(c, 'NIV-B2').monde, 'MON-B');
  assert.equal(mondeDuNiveau(c, 'NIV-AB').monde, 'MON-A');
  assert.equal(mondeDuNiveau(c, 'NIV-ZZZ'), null);
});
