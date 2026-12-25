// Tests 19 à 26 du lot 310 : `traiterSynchronisation` avec le vrai traitement `progression`, tout en mémoire. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';
import { message, partie, q, serveurEnMemoire } from './aide-progression.js';

const S = chargerServeur();
const P1 = 'paaaaaaaa1';
const P2 = 'paaaaaaaa2';
const rang = (nom) => S.EN_TETE_SCORES.indexOf(nom);

test('19. doublons : la partie n’est comptée qu’une fois', () => {
  const s = serveurEnMemoire();
  const m = message(partie(P1, 'NIV-0001', [1, 1, 0]));
  assert.ok(s.synchroniser(m).ok && s.synchroniser(m).ok);
  assert.equal(s.lignes().length, 1);
  assert.equal(s.lignes()[0].Tentatives, '1');
  assert.equal(s.etoiles(), '1');
});

test('20. renvoi après coupure, avec une partie de plus', () => {
  const s = serveurEnMemoire();
  const un = partie(P1, 'NIV-0001', [1, 1]);
  s.synchroniser(message(un));
  s.synchroniser(message([...un, ...partie(P2, 'NIV-0002', [1, 1])]));
  assert.deepEqual(s.lignes().map((l) => [l.Niveau, l.Tentatives]), [['NIV-0001', '1'], ['NIV-0002', '1']]);
  assert.equal(s.etoiles(), '6');
});

test('21. mode test : ni ligne ni rencontre', () => {
  const s = serveurEnMemoire();
  const enTest = partie(P2, 'NIV-0002', [1, 1], { mode: 'test' }).map((r, i) => ({ ...r, question: q(20 + i) }));
  const r = s.synchroniser(message([...partie(P1, 'NIV-0001', [1, 1]), ...enTest]));
  assert.deepEqual(r.resultats.map((x) => x.statut), ['accepte', 'accepte', 'refuse', 'refuse']);
  assert.deepEqual(s.lignes().map((l) => l.Niveau), ['NIV-0001']);
  assert.deepEqual(s.etat().rencontres, ['1:1', '2:1']);
});

test('22. écritures : seulement ce qui revient au lot', () => {
  const s = serveurEnMemoire();
  s.synchroniser(message(partie(P1, 'NIV-0001', [1, 0])));
  assert.deepEqual(s.onglets.Progression.enTete, S.EN_TETE_PROGRESSION);
  assert.deepEqual(s.onglets.Scores, { enTete: S.EN_TETE_SCORES, lignes: [['compte-A', '', '', '', '0', '', '']] });

  const t = serveurEnMemoire();
  const autre = ['compte-B', 'NIV-0001', '3', '1', '4', '4', ''];
  t.onglets.Progression = { enTete: [...S.EN_TETE_PROGRESSION], lignes: [[...autre], ['compte-A', 'NIV-0001', '1', '0.6', '2', '1', '']] };
  t.onglets.Scores = { enTete: [...S.EN_TETE_SCORES], lignes: [['compte-B', '1', 'oui', '2', '3', 'r', 'd'], ['compte-A', '1000', 'non', '9', '1', 'records', 'date']] };
  t.suivi['compte-A'] = S.ecrireEtatSuivi({ v: 1, installations: { autreinst1: 4 }, vues: [1, 2], inconnue: { x: 1 } });
  t.synchroniser(message(partie(P1, 'NIV-0001', [1, 1])));
  assert.deepEqual(t.onglets.Progression.lignes[0], autre);
  assert.equal(t.onglets.Progression.lignes.length, 2);
  assert.deepEqual(t.onglets.Progression.lignes[1].slice(2, 6), ['3', '1', '3', '2']);
  assert.deepEqual(t.onglets.Scores.lignes, [['compte-B', '1', 'oui', '2', '3', 'r', 'd'], ['compte-A', '1000', 'non', '9', '3', 'records', 'date']]);
  assert.equal(rang('Étoiles'), 4);
  assert.deepEqual(t.etat(), { v: 1, installations: { autreinst1: 4, k3f9x2ab7q: 2 }, vues: [1, 2], inconnue: { x: 1 }, parties: [], rencontres: ['1:1', '2:1'] });

  for (const nom of ['Progression', 'Scores']) {
    const u = serveurEnMemoire();
    u.onglets[nom] = { enTete: ['ID compte', 'Autre'], lignes: [] };
    assert.equal(u.synchroniser(message(partie(P1, 'NIV-0001', [1]))).ok, true);
    assert.deepEqual(u.onglets, { [nom]: { enTete: ['ID compte', 'Autre'], lignes: [] } }, nom);
    assert.ok(u.erreurs.some(([contexte, code]) => contexte === 'traitement:progression' && code === 'entete_inattendu'), nom);
  }
});

test('23. écriture interrompue, ligne illisible, état illisible', () => {
  const s = serveurEnMemoire({ surcharge: { ecrireEtoilesDeScores: () => { throw new Error('boum'); } } });
  const r = s.synchroniser(message(partie(P1, 'NIV-0001', [1])));
  assert.equal(r.ok, true);
  assert.equal(s.note, `ecriture_interrompue;${r.recuLe}`);
  assert.equal(s.journal.length, 1);
  assert.deepEqual(s.etat(), { v: 1, installations: { k3f9x2ab7q: 1 } });

  const t = serveurEnMemoire();
  const illisible = ['compte-A', 'NIV-0002', 'abc', '1', '1', '1', ''];
  t.onglets.Progression = { enTete: [...S.EN_TETE_PROGRESSION], lignes: [illisible] };
  assert.equal(t.synchroniser(message(partie(P1, 'NIV-0001', [1]))).ok, true);
  assert.match(t.note, /^progression_illisible;/);
  assert.deepEqual([t.onglets.Progression.lignes, t.onglets.Scores], [[illisible], undefined]);

  const u = serveurEnMemoire();
  u.suivi['compte-A'] = S.ecrireEtatSuivi({ v: 1, installations: {}, parties: 'x' });
  assert.equal(u.synchroniser(message(partie(P1, 'NIV-0001', [1]))).ok, true);
  assert.match(u.note, /^etat_illisible;/);
  assert.deepEqual([u.onglets, u.etat().parties], [{}, 'x']);

  const v = serveurEnMemoire({ options: { seuils: ['', '', ''] } });
  assert.equal(v.synchroniser(message(partie(P1, 'NIV-0001', [1]))).ok, true);
  assert.match(v.note, /^regles_illisibles;/);
  assert.deepEqual([v.onglets, v.etat().rencontres], [{}, ['1:1']]);
});

test('23 bis. deux lignes du même niveau : la première sert, aucune n’est supprimée', () => {
  const s = serveurEnMemoire();
  const ligne = (t) => ['compte-A', 'NIV-0001', '1', '0.6', t, '1', ''];
  s.onglets.Progression = { enTete: [...S.EN_TETE_PROGRESSION], lignes: [ligne('2'), ligne('7')] };
  s.synchroniser(message(partie(P1, 'NIV-0001', [1])));
  assert.deepEqual(s.lignes().map((l) => l.Tentatives), ['3', '7']);
  assert.ok(s.erreurs.some(([, code]) => code === 'niveau_en_double'));
});

test('24. sans réponse de campagne : ni Contenu ni Progression pour le traitement', () => {
  const s = serveurEnMemoire({ surcharge: { lireEtatDeLInterne: () => ({ progression: [], rencontres: null }) } });
  s.synchroniser(message(partie(P1, '', [1, 1], { mode: 'entraînement', questionsDeLaPartie: null })));
  assert.deepEqual(s.lectures, { contenu: 0, progression: 0 });
  assert.deepEqual(Object.keys(s.etat()).sort(), ['installations', 'v']);
  s.synchroniser(message(partie(P2, 'NIV-0001', [1, 1]).slice(0, 1), { depuis: 3 }));
  assert.deepEqual(s.lectures, { contenu: 0, progression: 0 });
});

test('25. réponse : progression et rencontres', () => {
  const s = serveurEnMemoire();
  const r = s.synchroniser(message(partie(P1, 'NIV-0001', [1, 1])));
  assert.deepEqual(r.progression, [{ niveau: 'NIV-0001', etoiles: 3, meilleurScore: 1, tentatives: 1, reussites: 1, derniereReussite: '2027-01-12T14:00:02.000Z' }]);
  assert.ok(!('rencontres' in r));
  s.onglets.Progression.lignes.push(['compte-A', 'NIV-0002', '9', '1', '1', '1', '']);
  const verrous = s.verrous;
  const complet = s.synchroniser(message([], { etatComplet: true }));
  assert.deepEqual([complet.progression.length, complet.rencontres, s.verrous], [1, ['1:1', '2:1'], verrous]);
  assert.ok(!('rencontres' in s.synchroniser(message([], { etatComplet: false }))));
  assert.deepEqual(s.synchroniser(message([], { etatComplet: 'oui' })), { ok: false, erreur: 'message_invalide' });

  const casse = serveurEnMemoire({ surcharge: { lireEtatDeLInterne: () => { throw new Error('boum'); } } });
  const c = casse.synchroniser(message([], { etatComplet: true }));
  assert.deepEqual([c.ok, c.progression, c.rencontres], [true, null, null]);
  const neuf = serveurEnMemoire().synchroniser(message([], { etatComplet: true }));
  assert.deepEqual([neuf.progression, neuf.rencontres], [[], []]);
});

test('26. deux comptes alternés', () => {
  const s = serveurEnMemoire();
  const a = partie(P1, 'NIV-0001', [1, 1]);
  const b = partie(P2, 'NIV-0002', [1, 0]);
  const envoyer = (compte, reponses, depuis, installation) => { s.compteDeLaSession = compte; return s.synchroniser(message(reponses, { depuis, installation, etatComplet: true })); };
  envoyer('compte-A', a.slice(0, 1), 1, 'k3f9x2ab7q');
  envoyer('compte-B', b.slice(0, 1), 1, 'autreinst1');
  assert.deepEqual([s.etat('compte-A').parties[0].partie, s.etat('compte-B').parties[0].partie], [P1, P2]);
  const ra = envoyer('compte-A', a.slice(1), 2, 'k3f9x2ab7q');
  const rb = envoyer('compte-B', b.slice(1), 2, 'autreinst1');
  assert.deepEqual([ra.progression.map((l) => l.niveau), rb.progression.map((l) => l.niveau)], [['NIV-0001'], ['NIV-0002']]);
  assert.deepEqual([ra.rencontres, rb.rencontres], [['1:1', '2:1'], ['1:2', '2:2']]);
  assert.deepEqual([s.etoiles('compte-A'), s.etoiles('compte-B')], ['3', '0']);
});
