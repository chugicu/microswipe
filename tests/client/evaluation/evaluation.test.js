// Tests du déroulement du pré-test et du post-test (lot-313.md § 8.1, tests 31 à 36), avec doublures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fichiersDe, lire, retirerCommentairesJs } from '../design/aides-css.js';
import { VERSION_CLIENT } from '../../../client/version.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { jouer, monde, paquet, poser, testDu } from './aide.js';

const rien = { ok: true, test: null, raison: 'rien' };
const du = (extra) => ({ ok: true, test: testDu(extra) });
const rendu = (bilan = null) => ({ ok: true, recuLe: '2026-11-03T12:00:00.000Z', bilan });
const noms = (m) => m.etat.pages.map((p) => p.nom);
const garde = (m) => m.etat.preferences.get('evaluation-reponses');

test('31. attente seulement quand il le faut', async () => {
  const m = monde({ reponses: { lireEvaluation: rien } });
  const p = m.evaluation.demarrer();
  await poser();
  await p;
  assert.deepEqual(noms(m), ['chargement', 'ferme']);
  assert.equal(m.etat.regles, 1);

  const muet = monde({ reponses: { lireEvaluation: () => new Promise(() => {}) }, ligne: { cle: 'evaluation', compte: 'compte-A', bloquant: false } });
  muet.evaluation.demarrer();
  await poser();
  assert.equal(muet.etat.regles, 1);
  assert.deepEqual(muet.etat.pages, []);
});

test('32. pré-test complet', async () => {
  const m = monde({ reponses: { lireEvaluation: [du(), rien], rendreEvaluation: rendu() } });
  await m.evaluation.demarrer();
  assert.equal(m.derniere().nom, 'introduction');
  assert.equal(m.derniere().surPlusTard, null);
  assert.equal(m.etat.regles, 0);
  await m.derniere().surCommencer();
  await poser();
  const [d] = m.etat.deroules;
  assert.equal(d.correction, 'aucune');
  assert.equal(d.quitterVersLaFin, true);
  d.deroule.appliquer({ reponse: 'Réponse propre A', temps: 800, reponsesProposees: 2 });
  await poser();
  assert.equal(garde(m).reponses.length, 1);
  await jouer(d);
  const envoi = m.etat.appels.find((a) => a.action === 'rendreEvaluation').corps;
  assert.deepEqual(envoi.reponses.map((r) => r.question), ['Q-000001', 'Q-000002', 'Q-000003']);
  assert.equal(envoi.partie, 'ppartie001');
  assert.equal(garde(m).reponses, undefined);
  assert.equal(m.derniere().nom, 'finPre');
  assert.equal(m.etat.synchros, 1);
  m.derniere().surContinuer();
  assert.equal(m.etat.regles, 1);
});

test('33. envoi en échec, puis réouverture : envoi direct, même partie', async () => {
  const m = monde({ reponses: { lireEvaluation: du(), rendreEvaluation: () => { throw new Error('reseau'); } } });
  await m.evaluation.demarrer();
  await m.derniere().surCommencer();
  await poser();
  await jouer(m.etat.deroules[0]);
  assert.equal(m.derniere().nom, 'erreur');
  assert.equal(garde(m).reponses.length, 3);
  await m.derniere().surReessayer();
  await poser();

  const reouverture = monde({ preferences: m.etat.preferences, reponses: { lireEvaluation: [du(), rien], rendreEvaluation: rendu() } });
  await reouverture.evaluation.demarrer();
  await poser();
  assert.equal(reouverture.etat.deroules.length, 0);
  const envois = [...m.etat.appels, ...reouverture.etat.appels].filter((a) => a.action === 'rendreEvaluation');
  assert.deepEqual([...new Set(envois.map((a) => a.corps.partie))], ['ppartie001']);
  assert.equal(reouverture.derniere().nom, 'finPre');
});

test('34. test changé : réponses valables gardées ; déjà rendu : effacées', async () => {
  const change = monde({
    reponses: {
      lireEvaluation: [du(), du({ questions: ['Q-000001', 'Q-000002'] })],
      rendreEvaluation: [{ ok: false, erreur: 'evaluation_changee' }, rendu()],
    },
  });
  await change.evaluation.demarrer();
  await change.derniere().surCommencer();
  await poser();
  // La liste nouvelle n'a plus que les deux premières questions, toutes répondues : elles repartent aussitôt.
  await jouer(change.etat.deroules[0]);
  const envois = change.etat.appels.filter((a) => a.action === 'rendreEvaluation');
  assert.deepEqual(envois.map((a) => a.corps.reponses.length), [3, 2]);

  // Un second refus s'arrête sur la page d'erreur, sans renvoi sans fin.
  const refus = monde({ reponses: { lireEvaluation: du(), rendreEvaluation: { ok: false, erreur: 'evaluation_changee' } } });
  await refus.evaluation.demarrer();
  await refus.derniere().surCommencer();
  await poser();
  await jouer(refus.etat.deroules[0]);
  assert.equal(refus.etat.appels.filter((a) => a.action === 'rendreEvaluation').length, 2);
  assert.equal(refus.derniere().nom, 'erreur');
  assert.equal(garde(refus).reponses.length, 3);

  const autre = monde({
    reponses: { lireEvaluation: [du(), du({ questions: ['Q-000001', 'Q-000002', 'Q-000003'] })], rendreEvaluation: { ok: false, erreur: 'evaluation_changee' } },
  });
  await autre.evaluation.demarrer();
  await autre.derniere().surCommencer();
  await poser();
  autre.etat.deroules[0].deroule.appliquer({ reponse: 'Réponse propre A', temps: 800, reponsesProposees: 2 });
  autre.etat.deroules[0].surFin({ fin: null, fermerLEcran: () => {}, liberer: () => {} });
  await poser();
  assert.equal(autre.derniere().nom, 'introduction');
  assert.equal(autre.derniere().bouton, 'Reprendre');
  assert.ok(autre.derniere().lignes.includes('Tu en es à la question 2 sur 3.'));

  const deja = monde({ reponses: { lireEvaluation: [du(), rien], rendreEvaluation: { ok: false, erreur: 'evaluation_deja_rendue' } } });
  await deja.evaluation.demarrer();
  await deja.derniere().surCommencer();
  await poser();
  await jouer(deja.etat.deroules[0]);
  assert.equal(garde(deja).reponses, undefined);
  assert.equal(deja.etat.regles, 1);
});

test('35. post-test non bloquant : carte libre, « Plus tard », Profil, relance ; contenu pas prêt', async () => {
  const post = du({ mode: 'post-test', bloquant: false, cloture: '2027-04-20' });
  const m = monde({ libre: false, ligne: { cle: 'evaluation', compte: 'compte-A', bloquant: false }, reponses: { lireEvaluation: post } });
  const p = m.evaluation.demarrer();
  await poser();
  assert.deepEqual(noms(m), []);
  m.etat.libre = true;
  await p;
  assert.equal(m.derniere().nom, 'introduction');
  assert.ok(m.derniere().lignes.includes('À faire au plus tard le 20 avril.'));
  m.derniere().surPlusTard();
  assert.equal(m.derniere().nom, 'ferme');
  const ligne = m.etat.lignes[0].lire();
  assert.equal(ligne.texte, 'Post-test : au plus tard le 20 avril');
  ligne.surAppui();
  await poser();
  assert.equal(m.derniere().nom, 'introduction');
  m.derniere().surPlusTard();

  const appels = () => m.etat.appels.length;
  m.etat.heure = 12 * 3600 * 1000;
  m.evaluation.auPremierPlan();
  assert.equal(appels(), 1);
  m.etat.heure += 1;
  m.evaluation.auPremierPlan();
  await poser();
  assert.equal(appels(), 2);

  const vieux = monde({ index: indexerPaquet(paquet(36)), reponses: { lireEvaluation: du() } });
  await vieux.evaluation.demarrer();
  await vieux.derniere().surCommencer();
  await poser();
  assert.equal(vieux.etat.charges, 1);
  assert.equal(vieux.derniere().texte, 'Les questions ne sont pas encore sur ce téléphone. Vérifie ta connexion, puis réessaie.');
});

test('36. structure', () => {
  for (const f of fichiersDe('client/evaluation').filter((x) => x.endsWith('.js'))) {
    const code = retirerCommentairesJs(lire(f));
    assert.ok(!/fetch\(|localStorage|sessionStorage|creerPartie\(/.test(code), f);
    for (const ligne of code.split('\n').filter((l) => l.includes('console.'))) assert.ok(!/reponse|question/.test(ligne), ligne);
  }
  const serveur = ['regles', 'correction', 'service'].map((n) => `serveur/logique/evaluation-${n}.js`);
  for (const f of serveur) assert.ok(!/SpreadsheetApp|DriveApp|PropertiesService|CacheService|Date\.now|new Date\(\)/.test(retirerCommentairesJs(lire(f))), f);
  // Apps Script n'a qu'une portée : aucun nom déclaré deux fois par les fichiers du lot.
  const declares = fichiersDe('serveur').filter((f) => f.endsWith('.js'))
    .flatMap((f) => [...lire(f).matchAll(/^(?:function|const|let|var) ([A-Za-z_0-9]+)/gm)].map((x) => ({ f, nom: x[1] })));
  for (const { f, nom } of declares.filter((d) => d.f.includes('evaluation'))) assert.equal(declares.filter((d) => d.nom === nom).length, 1, `${f} : ${nom}`);
  const coquille = lire('client/coquille/sw/regles-sw.js');
  for (const f of fichiersDe('client/evaluation')) assert.ok(coquille.includes(`'${f}'`), f);
  assert.match(lire('index.html'), /client\/evaluation\/evaluation\.css/);
  assert.match(lire('sw.js'), new RegExp(`VERSION_DE_LA_COQUILLE = ${VERSION_CLIENT};`));
  assert.match(lire('client/reprise/demarrage.js'), /d\.evaluationReglee\(\)/);
});
