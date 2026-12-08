// Tests 2, 6, 11, 15 et 16 du lot 204 : textes, préparation du niveau pour le jeu, règles et déroulé de l'écran, registre, événements. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerEmetteur } from '../../../../client/jeu/moteur/evenements.js';
import { appliquerReponse } from '../../../../client/jeu/moteur/conduite.js';
import { preparerNiveau } from '../../../../client/jeu/moteur/niveau.js';
import { creerPartie } from '../../../../client/jeu/moteur/partie.js';
import { definirMecanique, mecaniqueDe, registreDesMecaniques } from '../../../../client/jeu/ecran/mecaniques.js';
import {
  creerDerouleDeLaPartie, doitConfirmerLaSortie, formater, libelleDeLEcran, preparerNiveauPourLeJeu, progressionDeLaPartie, suiteApresCorrection, TEXTES_DU_JEU,
} from '../../../../client/jeu/ecran/regles-ecran.js';
import { EVENEMENTS_DU_JEU } from '../../../../client/jeu/ecran/ecran-de-jeu.js';
import { verifierQuestionDuSwipe } from '../../../../client/jeu/swipe/regles-swipe.js';
import { lire } from '../../design/aides-css.js';
import { avecCode, saisie } from '../moteur/paquet-de-test.js';
import { direction, indexDe, paquetDuSwipe, reglagesSwipe, SWIPE_12 } from '../swipe/aides-swipe.js';

const spec = lire('docs/specs/lot-204.md');

test('2. TEXTES_DU_JEU : le tableau du § 6.6', () => {
  const section = spec.slice(spec.indexOf('**`TEXTES_DU_JEU`**'), spec.indexOf('« Le jeu arrive bientôt » n'));
  const attendu = {};
  for (const ligne of section.split('\n').filter((l) => l.startsWith('| `'))) {
    const [cles, textes] = ligne.trim().slice(1, -1).split('|').map((c) => [...c.matchAll(/`([^`]*)`/g)].map((m) => m[1]));
    if (cles.length === textes.length) cles.forEach((c, i) => { attendu[c] = textes[i]; });
    else if (cles[0] === 'libelleEcran') Object.assign(attendu, { libelleEcran: textes[0], libelleEcranSansTitre: textes[1] });
    else assert.fail(`ligne mal lue : ${ligne}`);
  }
  assert.deepEqual({ ...TEXTES_DU_JEU }, attendu);
  assert.ok(Object.isFrozen(TEXTES_DU_JEU));
  assert.equal(formater('{r} / {t} {x}', { r: 2, t: 5 }), '2 / 5 {x}');
  assert.ok(TEXTES_DU_JEU.niveauPasPret.length <= 32);
  assert.ok(formater(TEXTES_DU_JEU.finProvisoire, { p: 100 }).length <= 32);
  assert.equal(libelleDeLEcran(' Niveau fictif 1 '), 'Partie : Niveau fictif 1');
  assert.equal(libelleDeLEcran(''), 'Partie en cours');
});

// Registre de test : seule la vérification compte ici.
const avecSwipe = new Map([['swipe', verifierQuestionDuSwipe]]);

test('6. preparerNiveauPourLeJeu', () => {
  const paquet = paquetDuSwipe({
    'NIV-0001': reglagesSwipe(SWIPE_12),
    'NIV-0002': reglagesSwipe(SWIPE_12), // Q-000018 attend « oui » : hors des directions
    'NIV-0005': reglagesSwipe({ directions: [direction('gauche', 'Réponse 3'), direction('droite', 'Réponse 4')] }),
  });
  // Un niveau avec deux questions qcu et une de swipe, pour les mécaniques sans écran sans doublon.
  paquet.questions.push({ ...paquet.questions.find((q) => q.ID === 'Q-000006'), ID: 'Q-000020' });
  paquet.composition.push({ ID: 'CMP-000090', Niveau: 'NIV-0008', Question: 'Q-000020', Ordre: '3' });
  paquet.niveaux.find((n) => n.ID === 'NIV-0008')['Réglages'] = reglagesSwipe(SWIPE_12);
  const index = indexDe(paquet);
  const avant = JSON.stringify([...index.niveauxParId.values()]);

  const p1 = preparerNiveauPourLeJeu(index, 'NIV-0001', avecSwipe);
  assert.deepEqual(p1.niveauPrepare.questions.map((q) => q.id), ['Q-000001', 'Q-000002', 'Q-000003']);
  assert.deepEqual(p1.ecarteesParLeJeu, []);
  assert.equal(p1.niveauPrepare.jouable, true);
  assert.deepEqual(p1.niveauPrepare.ecartees, preparerNiveau(index, 'NIV-0001').ecartees, 'écartées du moteur reprises');

  const p2 = preparerNiveauPourLeJeu(index, 'NIV-0002', avecSwipe);
  assert.deepEqual(p2.ecarteesParLeJeu, [{ question: 'Q-000018', motif: 'reponse_hors_directions' }]);
  assert.deepEqual(p2.niveauPrepare.questions.map((q) => q.id), ['Q-000005']);
  assert.equal(p2.niveauPrepare.jouable, true);

  const p5 = preparerNiveauPourLeJeu(index, 'NIV-0005', avecSwipe);
  assert.equal(p5.niveauPrepare.jouable, false, 'toutes écartées');

  const p8 = preparerNiveauPourLeJeu(index, 'NIV-0008', avecSwipe);
  assert.deepEqual(p8.mecaniquesSansEcran, ['qcu']);
  assert.deepEqual(p8.niveauPrepare.questions.map((q) => q.id), ['Q-000001', 'Q-000006', 'Q-000020'], 'questions sans écran gardées');
  const sansRegistre = preparerNiveauPourLeJeu(index, 'NIV-0001', new Map());
  assert.deepEqual(sansRegistre.mecaniquesSansEcran, ['swipe']);
  assert.equal(sansRegistre.niveauPrepare.jouable, false);

  // Le niveau du moteur et l'index ne sont pas modifiés.
  const duMoteur = preparerNiveau(index, 'NIV-0002');
  const copie = JSON.stringify(duMoteur);
  preparerNiveauPourLeJeu(index, 'NIV-0002', avecSwipe);
  assert.equal(JSON.stringify(preparerNiveau(index, 'NIV-0002')), copie);
  assert.equal(JSON.stringify([...index.niveauxParId.values()]), avant);
  assert.throws(() => preparerNiveauPourLeJeu(index, 'NIV-9999', avecSwipe), avecCode('niveau_inconnu'));
});

test('11. règles de l’écran', () => {
  const etat = (reponses, total) => ({ reponses: Array(reponses).fill({}), questions: Array(total).fill({}) });
  assert.equal(doitConfirmerLaSortie(etat(0, 3)), false);
  assert.equal(doitConfirmerLaSortie(etat(1, 3)), true);
  assert.equal(doitConfirmerLaSortie(etat(3, 3)), false);
  assert.equal(suiteApresCorrection({ juste: true, derniere: false }), 'enchainer');
  assert.equal(suiteApresCorrection({ juste: true, derniere: true }), 'finir');
  assert.equal(suiteApresCorrection({ juste: false, derniere: false }), 'enchainer');
  assert.equal(suiteApresCorrection({ juste: false, derniere: true }), 'attendre');
  assert.deepEqual(progressionDeLaPartie({ rang: 1, total: 3 }), { texte: '1 / 3', libelle: 'Question 1 sur 3', part: 0 });
  assert.equal(progressionDeLaPartie({ rang: 3, total: 3 }).part, 2 / 3);
});

test('11. creerDerouleDeLaPartie', () => {
  const index = indexDe(paquetDuSwipe({ 'NIV-0001': reglagesSwipe(SWIPE_12) }));
  const np = preparerNiveau(index, 'NIV-0001');
  const etat = creerPartie(np, { idPartie: 'pabcdefghi', seuilsEtoiles: [60, 80, 100], seuilDeReussite: 60, tirage: null, reTestAutorise: true, modeTest: false });
  const gele = JSON.stringify(etat);
  const emetteur = creerEmetteur();
  const reponses = [];
  const fins = [];
  emetteur.abonnerAuxReponses((e) => reponses.push(e));
  emetteur.abonnerAuxFinsDePartie((e) => fins.push(e));
  const deroule = creerDerouleDeLaPartie(etat, appliquerReponse, emetteur);
  assert.equal(deroule.questionCourante().id, 'Q-000001');
  assert.deepEqual([deroule.rang(), deroule.total(), deroule.aRepondu()], [1, 3, false]);
  let r = deroule.appliquer(saisie('Réponse 1'));
  assert.equal(r.correction.resultat, 1);
  assert.equal(r.fin, null);
  assert.deepEqual([deroule.rang(), deroule.aRepondu()], [2, true]);
  assert.equal(deroule.questionCourante().id, 'Q-000002');
  deroule.appliquer(saisie('Réponse 2'));
  r = deroule.appliquer(saisie('Réponse 2'));
  assert.notEqual(r.fin, null);
  assert.equal(deroule.questionCourante(), null);
  assert.equal(deroule.aRepondu(), false, 'partie terminée');
  assert.equal(reponses.length, 3);
  assert.equal(fins.length, 1);
  assert.equal(JSON.stringify(etat), gele, 'l’état reçu n’est pas modifié');
  assert.throws(() => deroule.appliquer(saisie('Réponse 1')), avecCode('partie_terminee'));
});

test('15. registre des mécaniques', () => {
  assert.throws(() => definirMecanique('essai', { verifier: () => null }), avecCode('mecanique_mal_formee'));
  assert.throws(() => definirMecanique('essai', { creerVue: () => ({}) }), avecCode('mecanique_mal_formee'));
  const v1 = () => 'motif_un';
  const v2 = () => { throw new Error('imprévu'); };
  const vue = () => ({});
  definirMecanique('essai', { verifier: v1, creerVue: vue });
  assert.equal(mecaniqueDe('essai').verifier, v1);
  definirMecanique('essai', { verifier: v2, creerVue: vue });
  assert.equal(mecaniqueDe('essai').verifier, v2, 'un second appel remplace le premier');
  assert.equal(mecaniqueDe('inconnue'), null);
  const copie = registreDesMecaniques();
  assert.ok(Object.isFrozen(copie));
  assert.throws(() => copie.set('autre', () => null));
  assert.throws(() => copie.delete('essai'));
  const erreur = console.error;
  console.error = () => {};
  try {
    assert.equal(copie.get('essai')({}), 'verification_impossible');
    // Dans preparerNiveauPourLeJeu aussi, même avec une Map de test.
    const index = indexDe(paquetDuSwipe());
    const prep = preparerNiveauPourLeJeu(index, 'NIV-0001', new Map([['swipe', v2]]));
    assert.ok(prep.ecarteesParLeJeu.every((e) => e.motif === 'verification_impossible'));
  } finally {
    console.error = erreur;
  }
  assert.equal(mecaniqueDe('essai').verifier, v2, 'la copie ne touche pas le registre');
});

test('16. événements de l’écran : le tableau du § 6.10', () => {
  const section = spec.slice(spec.indexOf('**`evenementsDuJeu`**'), spec.indexOf('**Points de branchement**'));
  const attendu = {};
  for (const ligne of section.split('\n').filter((l) => l.startsWith('| `'))) {
    const cellules = ligne.trim().slice(1, -1).split('|');
    const nom = /`([^`]+)`/.exec(cellules[0])[1];
    const detail = /`\{([^}]*)\}`/.exec(cellules[1])[1];
    attendu[nom] = detail.split(',').map((c) => c.trim().split(/\s/)[0]);
  }
  assert.deepEqual(Object.fromEntries(Object.entries(EVENEMENTS_DU_JEU).map(([n, c]) => [n, [...c]])), attendu);
  for (const champs of Object.values(EVENEMENTS_DU_JEU)) assert.ok(champs.includes('modeTest'));
  assert.equal(Object.keys(EVENEMENTS_DU_JEU).length, 5);
});
