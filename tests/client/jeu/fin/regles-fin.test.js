// Tests 1 à 3, 5 à 8, 10 à 12 et 20 du lot 207 : explication, sources, re-test, modèle de l'écran de fin, séquence, revue, textes. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { appliquerReTest } from '../../../../client/jeu/moteur/conduite.js';
import { texte } from '../../../../client/jeu/moteur/lecture.js';
import { resumerPartie } from '../../../../client/jeu/moteur/partie.js';
import { preparerSequence } from '../../../../client/design/regles-sequence.js';
import { ORDRE_DE_REMPLISSAGE } from '../../../../client/design/etoiles.js';
import {
  bilanDuReTest, creerDerouleDuReTest, etapesDeLaFin, explicationDe, JETONS_DE_LA_SEQUENCE, modeleDeLaFin, modeleDeLaRevue, reTestsDeLaPartie, sourcesDe, TEXTES_DE_LA_FIN, titreDeLaQuestion, texteDesSources,
} from '../../../../client/jeu/fin/regles-fin.js';
import { jetonsDuCss, lire } from '../../design/aides-css.js';
import { bonne, fausse, indexInternes, partieJouee, saisie } from './aides-fin.js';

const spec = lire('docs/specs/lot-207.md');
const index = indexInternes();
const question = (id) => ({ id, faits: [{ onglet: 'Faits_fictifs', identifiant: 'FF-01', champ: 'Colonne A' }] });
const avecLigne = (ligne) => ({ ...index, faitsParCle: new Map([['Faits_fictifs:FF-01', [ligne]]]) });
const sourcesDeTest = new Map([['S1', { ID: 'S1', Source: 'Référentiel fictif', Version: '1' }], ['S3', { ID: 'S3', Source: 'Sans version', Version: '' }]]);
const indexDeSources = (ligne) => ({ faitsParCle: new Map([['Faits_fictifs:FF-01', [ligne]]]), sourcesParId: sourcesDeTest });

test('1. explicationDe : texte gardé, vide ou absent → null, aucune autre colonne lue', () => {
  assert.equal(explicationDe({ ligne: { Explication: '  Un texte fictif.  ' } }), 'Un texte fictif.');
  assert.equal(explicationDe({ ligne: { Explication: '' } }), null);
  assert.equal(explicationDe({ ligne: { Explication: '   ' } }), null);
  assert.equal(explicationDe({ ligne: {} }), null);
  assert.equal(explicationDe({}), null);
  assert.equal(explicationDe({ ligne: { Explication: '', Remarque: 'Une remarque fictive.', 'Commentaire du validateur': 'x' } }), null);
});

test('2. sourcesDe : source, version, page, Pages CASFM, colonnes non lues, sauts, doublons, ordre', () => {
  const q = question('Q-1');
  assert.deepEqual(sourcesDe({ question: q, index: indexDeSources({ ID: 'FF-01', Source: 'S1', Page: '3' }) }), [{ source: 'Référentiel fictif 1', page: '3' }]);
  assert.deepEqual(sourcesDe({ question: q, index: indexDeSources({ ID: 'FF-01', Source: 'S3', Page: '12-14' }) }), [{ source: 'Sans version', page: '12-14' }]);
  assert.deepEqual(sourcesDe({ question: q, index: indexDeSources({ ID: 'FF-01', Source: 'S1', 'Pages CASFM': '7' }) }), [{ source: 'Référentiel fictif 1', page: '7' }]);
  assert.deepEqual(sourcesDe({ question: q, index: indexDeSources({ ID: 'FF-01', Source: 'S1', Page: '', 'Pages CASFM': '7' }) }), [{ source: 'Référentiel fictif 1', page: '7' }]);
  assert.deepEqual(sourcesDe({ question: q, index: indexDeSources({ ID: 'FF-01', Source: 'S1', Emplacement: 'Zone fictive' }) }), [{ source: 'Référentiel fictif 1', page: '' }]);
  assert.deepEqual(sourcesDe({ question: q, index: indexDeSources({ ID: 'FF-01', Source: '', Page: '3' }) }), [], 'fait sans Source');
  assert.deepEqual(sourcesDe({ question: q, index: indexDeSources({ ID: 'FF-01', Source: 'S9', Page: '3' }) }), [], 'source inconnue');
  assert.deepEqual(sourcesDe({ question: q, index: { faitsParCle: new Map(), sourcesParId: sourcesDeTest } }), [], 'fait absent');
  // Doublons retirés, ordre des faits gardé.
  const deux = { id: 'Q-2', faits: [{ onglet: 'Faits_fictifs', identifiant: 'FF-01' }, { onglet: 'Faits_fictifs', identifiant: 'FF-02' }, { onglet: 'Faits_fictifs', identifiant: 'FF-03' }, { onglet: 'Faits_fictifs', identifiant: 'FF-04' }] };
  const faitsParCle = new Map([
    ['Faits_fictifs:FF-01', [{ Source: 'S3', Page: '9' }]],
    ['Faits_fictifs:FF-02', [{ Source: 'S1', Page: '2' }]],
    ['Faits_fictifs:FF-03', [{ Source: 'S3', Page: '9' }]],
    ['Faits_fictifs:FF-04', [{ Source: 'S1', Page: '2' }]],
  ]);
  assert.deepEqual(sourcesDe({ question: deux, index: { faitsParCle, sourcesParId: sourcesDeTest } }), [{ source: 'Sans version', page: '9' }, { source: 'Référentiel fictif 1', page: '2' }]);
  // Sur le jeu fictif : « Référentiel fictif 1, p. N ».
  const q8 = [...index.questionsParId.values()].find((l) => l.ID === 'Q-000008');
  assert.ok(q8);
  assert.ok(index.sourcesParId.has('S1'));
  void avecLigne;
});

test('3. texteDesSources : une, deux, sans page, vide', () => {
  assert.equal(texteDesSources([{ source: 'Référentiel fictif 1', page: '3' }]), 'Référentiel fictif 1, p. 3');
  assert.equal(texteDesSources([{ source: 'A', page: '1' }, { source: 'B', page: '2' }]), 'A, p. 1 · B, p. 2');
  assert.equal(texteDesSources([{ source: 'A', page: '' }]), 'A');
  assert.equal(texteDesSources([]), '');
});

test('5. reTestsDeLaPartie : erreurs dans l’ordre, boss, reTestAutorise faux, partie non terminée', () => {
  const { etat } = partieJouee(index, 'NIV-0005', 'pf');
  assert.deepEqual(reTestsDeLaPartie(etat), ['Q-000011', 'Q-000012']);
  const trois = partieJouee(index, 'NIV-0003', 'fbfbbb'); // lot 210 : NIV-0003 a six questions (les trois dernières justes)
  assert.deepEqual(reTestsDeLaPartie(trois.etat), ['Q-000008', 'Q-000010']);
  const toutes = partieJouee(index, 'NIV-0003', 'fffbbb');
  assert.deepEqual(reTestsDeLaPartie(toutes.etat), ['Q-000008', 'Q-000009', 'Q-000010']);
  assert.deepEqual(reTestsDeLaPartie(partieJouee(index, 'NIV-0003', 'bbbbbb').etat), []);
  const boss = partieJouee(index, 'NIV-0004', 'ffffff');
  assert.equal(boss.etat.type, 'boss');
  assert.deepEqual(reTestsDeLaPartie({ ...boss.etat, reTestAutorise: true }), []);
  assert.deepEqual(reTestsDeLaPartie({ ...etat, reTestAutorise: false }), []);
  const enCours = { ...etat, reponses: etat.reponses.slice(0, 1) };
  assert.deepEqual(reTestsDeLaPartie(enCours), []);
});

test('6. creerDerouleDuReTest : courante, suivante, rang, total, appliquer, résultats, partie intacte', () => {
  const { etat, fin } = partieJouee(index, 'NIV-0003', 'fffbbb'); // lot 210 : NIV-0003 a six questions (les trois dernières justes)
  const ids = reTestsDeLaPartie(etat);
  const appels = [];
  const faux = (e, id, s, em) => { appels.push({ id, s, em }); return appliquerReTest(e, id, s, em); };
  const emetteur = { emettreReponse: () => {}, emettreFinDePartie: () => { throw new Error('pas de fin'); } };
  const d = creerDerouleDuReTest(etat, ids, faux, emetteur);
  assert.equal(d.total(), 3);
  const vu = [];
  for (let i = 0; i < 3; i += 1) {
    vu.push([d.rang(), d.questionCourante().id, d.questionApres()?.id ?? null]);
    const q = d.questionCourante();
    const s = saisie(i === 1 ? bonne(q) : fausse(q));
    const r = d.appliquer(s);
    assert.equal(r.fin, null);
    assert.equal(appels[i].id, q.id);
    assert.equal(appels[i].s, s, 'saisie telle quelle');
    assert.equal(appels[i].em, emetteur);
  }
  assert.deepEqual(vu, [[1, 'Q-000008', 'Q-000009'], [2, 'Q-000009', 'Q-000010'], [3, 'Q-000010', null]]);
  assert.equal(d.questionCourante(), null);
  assert.equal(d.aRepondu(), false);
  assert.deepEqual(d.resultats().map((r) => [r.question.id, r.resultat]), [['Q-000008', 0], ['Q-000009', 1], ['Q-000010', 0]]);
  assert.deepEqual(d.etat().reponses, etat.reponses);
  assert.equal(d.etat().reTests.length, 3);
  const apres = resumerPartie({ ...d.etat() });
  assert.equal(apres.score, fin.score);
  assert.deepEqual(apres.etoiles, fin.etoiles);
});

test('7. re-test et événements : douze champs, reTest vrai, reponsesProposees, aucune fin, fin de la partie avant', () => {
  const { etat, emetteur, fins, reponses } = partieJouee(index, 'NIV-0003', 'fbfbbb'); // lot 210 : NIV-0003 a six questions (les trois dernières justes)
  assert.equal(fins.length, 1);
  const avant = reponses.length;
  const dansLOrdre = [];
  emetteur.abonnerAuxFinsDePartie(() => dansLOrdre.push('fin'));
  emetteur.abonnerAuxReponses((r) => dansLOrdre.push(r.reTest === true ? 'reponse-re-test' : 'reponse'));
  const ids = reTestsDeLaPartie(etat);
  const d = creerDerouleDuReTest(etat, ids, appliquerReTest, emetteur);
  while (d.questionCourante()) d.appliquer({ reponse: bonne(d.questionCourante()), temps: 500, reponsesProposees: 4 });
  const doubles = reponses.slice(avant);
  assert.equal(doubles.length, 2);
  for (const e of doubles) {
    assert.equal(Object.keys(e).length, 12);
    assert.equal(e.reTest, true);
    assert.equal(e.reponsesProposees, 4);
  }
  assert.deepEqual(dansLOrdre, ['reponse-re-test', 'reponse-re-test']);
  assert.equal(fins.length, 1, 'aucune fin de plus');
});

test('8. bilanDuReTest', () => {
  assert.deepEqual(bilanDuReTest([{ resultat: 1 }, { resultat: 0 }, { resultat: 0.5 }]), { justes: 1, total: 3 });
  assert.equal(bilanDuReTest([]), null);
});

const source = (partie) => ({ etat: { mondes: [{ monde: 'MON-01', niveaux: [{ niveau: 'NIV-0003', type: 'normal', etoiles: 0, etat: 'ouvert', jouable: true }, { niveau: 'NIV-0005', type: 'normal', etoiles: 0, etat: 'ouvert', jouable: true }], boss: { niveau: 'NIV-0004', etat: 'ouvert', type: 'boss' } }] }, index });
void 0;

test('10. modeleDeLaFin : étoiles, détail, boss, mode test, bilan, déblocage, revue, score arrondi', () => {
  const j = partieJouee(index, 'NIV-0003', 'bbbbbb'); // lot 210 : NIV-0003 a six questions (les trois dernières justes)
  const m = modeleDeLaFin({ fin: j.fin, etat: j.etat, contexte: { niveau: 'NIV-0003', titre: 'Niveau fictif' }, source: source(j.etat) });
  assert.equal(m.etoiles, 3);
  assert.equal(m.score, '100 %');
  assert.equal(m.detail, '6 bonnes réponses sur 6');
  assert.equal(m.scotch, 'Monde 1 · Niveau 1');
  assert.equal(m.reTest, null);
  assert.equal(m.deblocage, null);
  assert.equal(m.revue, true);
  assert.ok(Object.isFrozen(m));
  assert.equal(modeleDeLaFin({ fin: null, etat: j.etat }), null);
  // 2 étoiles, 0 étoile, score arrondi, singulier.
  const deux = partieJouee(index, 'NIV-0003', 'bbfbbb');
  const m2 = modeleDeLaFin({ fin: { ...deux.fin, score: 0.8 }, etat: deux.etat, contexte: {}, source: source(deux.etat) });
  assert.equal(m2.etoiles, deux.fin.etoiles);
  const arrondi = modeleDeLaFin({ fin: { ...deux.fin, score: 0.6667 }, etat: deux.etat, contexte: {}, source: null });
  assert.equal(arrondi.score, '67 %');
  assert.equal(arrondi.scotch, '');
  assert.equal(arrondi.milieu, 'neutre');
  assert.equal(arrondi.objet, null);
  assert.equal(arrondi.revue, false, 'sans source, pas de revue');
  const zero = partieJouee(index, 'NIV-0003', 'ffffff');
  const m0 = modeleDeLaFin({ fin: zero.fin, etat: zero.etat, contexte: {}, source: source(zero.etat) });
  assert.equal(m0.etoiles, 0);
  assert.equal(m0.detail, '0 bonne réponse sur 6');
  const une = partieJouee(index, 'NIV-0003', 'bfffff');
  assert.equal(modeleDeLaFin({ fin: une.fin, etat: une.etat, contexte: {}, source: source(une.etat) }).detail, '1 bonne réponse sur 6');
  // Boss réussi et pas encore : pas d'étoiles.
  const boss = partieJouee(index, 'NIV-0004', 'bbbbbb');
  const mb = modeleDeLaFin({ fin: boss.fin, etat: boss.etat, contexte: { niveau: 'NIV-0004' }, source: source(boss.etat) });
  assert.equal(mb.boss, true);
  assert.equal(mb.etoiles, null);
  assert.equal(mb.detail, boss.fin.reussi ? 'Boss réussi' : 'Pas encore');
  const rate = partieJouee(index, 'NIV-0004', 'ffffff');
  assert.equal(modeleDeLaFin({ fin: rate.fin, etat: rate.etat, contexte: {}, source: null }).detail, 'Pas encore');
  // Mode test : pas d'étoiles.
  const test = partieJouee(index, 'NIV-0003', 'bbbbbb', { modeTest: true });
  assert.equal(modeleDeLaFin({ fin: test.fin, etat: test.etat, contexte: {}, source: null }).etoiles, null);
  // Bilan, déblocage.
  const mr = modeleDeLaFin({ fin: j.fin, etat: j.etat, contexte: {}, source: null, bilan: { justes: 2, total: 3 }, deblocage: 'Niveau suivant débloqué' });
  assert.equal(mr.reTest, 'Re-test : 2 sur 3 justes');
  assert.equal(mr.deblocage, 'Niveau suivant débloqué');
  assert.equal(modeleDeLaFin({ fin: j.fin, etat: j.etat, contexte: {}, source: null, bilan: { justes: 1, total: 1 } }).reTest, 'Re-test : 1 sur 1 juste');
  // Tri partiel : compté dans le score, pas dans les bonnes réponses.
  const tri = partieJouee(index, 'NIV-0005', 'pb');
  const mt = modeleDeLaFin({ fin: tri.fin, etat: tri.etat, contexte: {}, source: null });
  assert.ok(tri.fin.score > 0.5 && tri.fin.score < 1);
  assert.equal(mt.detail, '1 bonne réponse sur 2');
});

const VALEURS = Object.fromEntries(JETONS_DE_LA_SEQUENCE.map((j) => [j, null]));
function valeursDesJetons() {
  const css = Object.fromEntries(jetonsDuCss());
  const v = {};
  for (const j of JETONS_DE_LA_SEQUENCE) v[j] = parseFloat(css[j]);
  return v;
}
const elements = () => ({
  ecran: {}, colonie: {}, etoiles: { gauche: { n: 'g' }, droite: { n: 'd' }, milieu: { n: 'm' } }, score: {}, deblocage: {},
});

test('11. etapesDeLaFin : ordre des étoiles, étapes omises, plafond, propriétés permises', () => {
  void VALEURS;
  const valeurs = valeursDesJetons();
  const plafond = parseFloat(Object.fromEntries(jetonsDuCss())['--duree-celebration-max']);
  assert.equal(plafond, 4500);
  const complet = etapesDeLaFin({ etoiles: 3, deblocage: 'Niveau suivant débloqué' }, { elements: elements(), valeurs });
  assert.deepEqual(complet.filter((e) => e.element.n).map((e) => e.element.n), ['g', 'd', 'm']);
  assert.deepEqual(ORDRE_DE_REMPLISSAGE, ['gauche', 'droite', 'milieu']);
  const debuts = complet.filter((e) => e.element.n).map((e) => e.debut);
  assert.deepEqual(debuts, [600, 1200, 1800]);
  // Rythme régulier (proposition C, choix de l'auteur, 9 décembre) : même intervalle entre les départs ; le pourcentage part avec la dernière.
  assert.equal(debuts[1] - debuts[0], debuts[2] - debuts[1]);
  assert.equal(valeurs['--fin-score-debut'], debuts[2]);
  const { dureeTotale } = preparerSequence(complet, { maximum: plafond, seuilPassable: 500 });
  assert.ok(dureeTotale <= 4500, `${dureeTotale}`);
  for (const etape of complet) for (const image of etape.images) for (const cle of Object.keys(image)) assert.ok(['transform', 'opacity', 'offset', 'easing'].includes(cle), cle);
  // Étapes omises : boss, zéro étoile, sans déblocage.
  const boss = etapesDeLaFin({ etoiles: null, deblocage: null }, { elements: { ...elements(), etoiles: null }, valeurs });
  assert.equal(boss.length, 3, 'fondu, colonie, score');
  const sansEtoile = etapesDeLaFin({ etoiles: 0, deblocage: null }, { elements: elements(), valeurs });
  assert.equal(sansEtoile.filter((e) => e.element.n).length, 0);
  assert.equal(sansEtoile.length, 3);
  const deux = etapesDeLaFin({ etoiles: 2, deblocage: null }, { elements: elements(), valeurs });
  assert.deepEqual(deux.filter((e) => e.element.n).map((e) => e.element.n), ['g', 'd']);
  assert.equal(deux.length, 5);
});

test('12. modeleDeLaRevue : questions avec explication, titre, marques', () => {
  const j = partieJouee(index, 'NIV-0003', 'fbfbbb'); // lot 210 : NIV-0003 a six questions (les trois dernières justes)
  const revue = modeleDeLaRevue({ etat: j.etat, index, resultats: j.fin.resultats });
  assert.deepEqual(revue.map((e) => [e.rang, e.marque]), [[1, 'faux'], [2, 'juste'], [3, 'faux'], [4, 'juste'], [5, 'juste'], [6, 'juste']]);
  assert.ok(revue.every((e) => e.explication.length > 0 && e.titre.length > 0));
  assert.equal(revue[0].titre, texte(index.questionsParId.get('Q-000008')['Énoncé']));
  // Sans explication : absente.
  const idx = indexInternes();
  idx.questionsParId.get('Q-000009').Explication = '';
  assert.deepEqual(modeleDeLaRevue({ etat: j.etat, index: idx, resultats: j.fin.resultats }).map((e) => e.rang), [1, 3, 4, 5, 6]);
  // Sans énoncé : « Question N ».
  idx.questionsParId.get('Q-000008')['Énoncé'] = '';
  assert.equal(modeleDeLaRevue({ etat: j.etat, index: idx, resultats: j.fin.resultats })[0].titre, 'Question 1');
  // Tri partiel : « partielle ».
  const tri = partieJouee(index, 'NIV-0005', 'pb');
  assert.equal(modeleDeLaRevue({ etat: tri.etat, index, resultats: tri.fin.resultats })[0].marque, 'partielle');
  // Swipe sans énoncé : le texte de la carte.
  const sw = partieJouee(index, 'NIV-0001', 'bbb');
  const idxSw = indexInternes();
  idxSw.questionsParId.get('Q-000001')['Énoncé'] = '';
  const reglages = JSON.parse(idxSw.niveauxParId.get('NIV-0001')['Réglages']);
  reglages.swipe.carte = ['Faits_fictifs:Libellé'];
  idxSw.niveauxParId.get('NIV-0001')['Réglages'] = JSON.stringify(reglages);
  const titre = modeleDeLaRevue({ etat: sw.etat, index: idxSw, resultats: sw.fin.resultats })[0].titre;
  assert.ok(titre !== '' && titre !== 'Question 1', titre);
});

test('20. TEXTES_DE_LA_FIN : gelé, clés du § 6.2 exactement, aucun {…} inconnu', () => {
  const section = spec.slice(spec.indexOf('### 6.2 Textes'), spec.indexOf('Les textes de « … débloqué »'));
  const attendu = {};
  for (const ligne of section.split('\n').filter((l) => l.startsWith('| `'))) {
    const c = ligne.trim().slice(1, -1).split('|').map((x) => x.trim());
    attendu[/`([^`]+)`/.exec(c[0])[1]] = /`([^`]*)`/.exec(c[1])[1];
  }
  assert.deepEqual({ ...TEXTES_DE_LA_FIN }, attendu);
  assert.ok(Object.isFrozen(TEXTES_DE_LA_FIN));
  const permis = new Set(['n', 't', 'j', 'p', 'r', 'source', 'page', 'titre']);
  for (const t of Object.values(TEXTES_DE_LA_FIN)) for (const [, nom] of t.matchAll(/\{(\w+)\}/g)) assert.ok(permis.has(nom), nom);
  assert.equal(Object.keys(attendu).length, 26);
});

test('23. schemaDuMonde : colonies faites, courante et à venir, boss au bout, miroir un monde sur deux', async () => {
  const { schemaDuMonde } = await import('../../../../client/jeu/fin/regles-fin.js');
  const monde = (ids) => ({ monde: 'M', niveaux: ids.map((niveau) => ({ niveau, type: 'normal' })) });
  const etat = { mondes: [monde(['A', 'B', 'C', 'D']), monde(['E', 'F'])] };
  const s = schemaDuMonde({ etat, idNiveau: 'B' });
  assert.deepEqual(s.points.map((p) => p.etat), ['fait', 'courant', 'avenir', 'avenir', 'avenir']);
  assert.deepEqual(s.points.map((p) => p.boss), [false, false, false, false, true]);
  assert.equal(s.trace, 0.25);
  const dernier = schemaDuMonde({ etat, idNiveau: 'D' });
  assert.equal(dernier.trace, 0.75);
  const miroir = schemaDuMonde({ etat, idNiveau: 'E' });
  const droit = schemaDuMonde({ etat: { mondes: [monde(['E', 'F'])] }, idNiveau: 'E' });
  assert.equal(miroir.points[0].x, 310 - droit.points[0].x);
  assert.equal(schemaDuMonde({ etat, idNiveau: 'Z' }), null);
});

test('311-27. la revue porte idQuestion ; titreDeLaQuestion rend le titre de la revue', () => {
  const cas = [['NIV-0003', 'fbfbbb', () => {}], ['NIV-0003', 'fbfbbb', (i) => { i.questionsParId.get('Q-000008')['Énoncé'] = ''; }], ['NIV-0001', 'bbb', (i) => {
    i.questionsParId.get('Q-000001')['Énoncé'] = '';
    const n = i.niveauxParId.get('NIV-0001');
    const reglages = JSON.parse(n['Réglages']);
    reglages.swipe.carte = ['Faits_fictifs:Libellé'];
    n['Réglages'] = JSON.stringify(reglages);
  }]];
  for (const [niveau, choix, retoucher] of cas) {
    const j = partieJouee(index, niveau, choix);
    const idx = indexInternes();
    retoucher(idx);
    const revue = modeleDeLaRevue({ etat: j.etat, index: idx, resultats: j.fin.resultats });
    assert.ok(revue.length > 0);
    for (const entree of revue) {
      const question = j.etat.questions[entree.rang - 1];
      assert.equal(entree.idQuestion, question.id);
      assert.equal(entree.titre, titreDeLaQuestion({ question, ligne: idx.questionsParId.get(question.id), index: idx, etat: j.etat, rang: entree.rang }));
    }
  }
});
