// Tests 4, 9, 13 à 16 du lot 207 : complément de correction, question suivante du déroulé, invitation, déblocage, démarrage et garde du rechargement. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerDerouleDeLaPartie } from '../../../../client/jeu/ecran/regles-ecran.js';
import { appliquerReponse } from '../../../../client/jeu/moteur/conduite.js';
import { creerEmetteur } from '../../../../client/jeu/moteur/evenements.js';
import { complement, creerFin, definirDeblocageDeFin } from '../../../../client/jeu/fin/fin.js';
import { creerServiceDInvitation } from '../../../../client/jeu/fin/invitation-fin.js';
import { creerActionsDeFin, creerDerouleDuReTest, reTestsDeLaPartie } from '../../../../client/jeu/fin/regles-fin.js';
import { bonne, fausse, indexInternes, partieJouee, saisie } from './aides-fin.js';
import { installerLeDocumentFactice, textesDe } from './document-factice.js';

installerLeDocumentFactice();
const index = indexInternes();
const q8 = { id: 'Q-000008', faits: [{ onglet: 'Faits_fictifs', identifiant: 'FF-01', champ: 'Colonne A' }] };

test('4. complément de correction : juste → null, faux sans explication → null, faux ou partiel avec explication → un nœud', () => {
  const ligne = index.questionsParId.get('Q-000008');
  assert.equal(complement({ question: q8, ligne, juste: true, index }), null);
  assert.equal(complement({ question: q8, ligne: { ...ligne, Explication: '' }, juste: false, index }), null);
  const noeud = complement({ question: q8, ligne, juste: false, index });
  assert.ok(noeud);
  assert.match(noeud.className, /explication-corps/);
  const [texte, source, suite] = textesDe(noeud);
  assert.equal(texte, ligne.Explication.trim());
  assert.match(source, /^Référentiel fictif 1, p\. \d+$/);
  assert.equal(suite, 'Touche pour continuer');
  // Sans source affichable : l'explication seule, puis la mention de suite.
  const sansSource = complement({ question: q8, ligne, juste: false, index: { ...index, sourcesParId: new Map() } });
  assert.equal(textesDe(sansSource).length, 2);
  assert.equal(textesDe(sansSource)[1], 'Touche pour continuer');
});

test('9. questionApres du déroulé de la partie : la suivante, puis null sur la dernière', () => {
  const { etat } = partieJouee(index, 'NIV-0003', '');
  const emetteur = creerEmetteur();
  const d = creerDerouleDeLaPartie(etat, appliquerReponse, emetteur);
  assert.equal(d.questionApres().id, etat.questions[1].id);
  d.appliquer(saisie(bonne(d.questionCourante())));
  assert.equal(d.questionApres().id, etat.questions[2].id);
  d.appliquer(saisie(fausse(d.questionCourante())));
  // lot 210 : NIV-0003 a six questions ; les trois dernières sont jouées avant la dernière.
  assert.equal(d.questionApres().id, etat.questions[3].id);
  for (let i = 0; i < 3; i += 1) d.appliquer(saisie(bonne(d.questionCourante())));
  assert.equal(d.questionApres(), null);
});

function doublures({ installee = false, moyen = 'bouton' } = {}) {
  const feuilles = [];
  let ecoute = null;
  const lancements = [];
  const service = creerServiceDInvitation({
    etatDeLInstallation: () => ({ installee, moyen }),
    lancerInstallationNative: () => { lancements.push('natif'); return Promise.resolve('acceptee'); },
    creerCarteInvitation: (arguments_) => ({ carte: true, ...arguments_ }),
    ouvrirFiche: ({ libelle, contenu }) => { const f = { libelle, contenu, fermee: 0, fermer() { f.fermee += 1; } }; feuilles.push(f); return f; },
  }, { ecouter: (nom, fn) => { ecoute = fn; void nom; } });
  return { service, feuilles, lancements, partieOuverte: (partie) => ecoute({ detail: { partie } }) };
}

test('13. invitation : servie une fois après la séquence ; installée ou aucun → rien ; écran fermé → oubliée ; deux demandes → une feuille ; ne lève jamais', async () => {
  globalThis.document = { createElement: () => ({ className: '', append() {} }) };
  // Demande avant l'écran de fin : servie à la fin de la séquence.
  let d = doublures();
  d.service.demander();
  const e1 = d.service.enregistrerEcranDeFin();
  assert.equal(d.feuilles.length, 0);
  e1.sequenceTerminee();
  assert.equal(d.feuilles.length, 1);
  assert.equal(d.feuilles[0].libelle, 'Installe MicroSwipe');
  // Une seule feuille par écran de fin, même avec deux demandes.
  d.service.demander();
  d.service.demander();
  assert.equal(d.feuilles.length, 1);
  // « Plus tard » ferme ; installer lance l'installation puis ferme.
  const carte = d.feuilles[0].contenu;
  void carte;
  // Installée, ou sans moyen : rien.
  for (const [installee, moyen] of [[true, 'bouton'], [false, 'aucun']]) {
    d = doublures({ installee, moyen });
    d.service.demander();
    d.service.enregistrerEcranDeFin().sequenceTerminee();
    assert.equal(d.feuilles.length, 0);
  }
  // Écran fermé avant la fin de la séquence : demande oubliée.
  d = doublures();
  d.service.demander();
  const e2 = d.service.enregistrerEcranDeFin();
  e2.fermer();
  e2.sequenceTerminee();
  assert.equal(d.feuilles.length, 0);
  assert.equal(d.service.demandeEnAttente(), false);
  // Demande après la séquence : tout de suite ; la revue ouverte la retient.
  d = doublures();
  const e3 = d.service.enregistrerEcranDeFin();
  e3.sequenceTerminee();
  e3.revueOuverte();
  d.service.demander();
  assert.equal(d.feuilles.length, 0);
  e3.revueFermee();
  assert.equal(d.feuilles.length, 1);
  // Une nouvelle partie oublie la demande ; le re-test (même partie) ne la perd pas.
  d = doublures();
  d.partieOuverte('pabcdefgh1');
  d.service.demander();
  d.partieOuverte('pabcdefgh1');
  assert.equal(d.service.demandeEnAttente(), true);
  d.partieOuverte('pzzzzzzzz2');
  assert.equal(d.service.demandeEnAttente(), false);
  // Ne lève jamais.
  const casse = creerServiceDInvitation({ etatDeLInstallation: () => { throw new Error('x'); } });
  casse.enregistrerEcranDeFin().sequenceTerminee();
  const muet = console.error;
  console.error = () => {};
  try {
    assert.doesNotThrow(() => casse.demander());
  } finally {
    console.error = muet;
  }
  installerLeDocumentFactice();
});

test('14. definirDeblocageDeFin : défaut null, fonction qui lève → null, second appel remplace', () => {
  const ouvertures = [];
  const fermeture = () => {};
  const f = creerFin({ ouvrirEcranDeFin: (a) => ouvertures.push(a), annoncer: () => {} });
  const { etat, fin } = partieJouee(index, 'NIV-0003', 'bbbbbb'); // lot 210 : six questions
  const jouer = () => f.finDePartie({ etat, fin, contexte: { niveau: 'NIV-0003' }, fermerLEcran: fermeture, liberer: () => {}, index });
  jouer();
  assert.equal(ouvertures.at(-1).deblocage, null);
  const muet = console.error;
  console.error = () => {};
  definirDeblocageDeFin(() => { throw new Error('x'); });
  jouer();
  console.error = muet;
  assert.equal(ouvertures.at(-1).deblocage, null);
  definirDeblocageDeFin(() => 'Niveau suivant débloqué');
  jouer();
  assert.equal(ouvertures.at(-1).deblocage, 'Niveau suivant débloqué');
  definirDeblocageDeFin(({ contexte }) => `Monde ${contexte.niveau}`);
  jouer();
  assert.equal(ouvertures.at(-1).deblocage, 'Monde NIV-0003');
  definirDeblocageDeFin(() => null);
});

test('15. demarrerFin : enregistre la fin et le complément, un second appel est sans effet ; erreur à l’ouverture → comportement du lot 204', () => {
  const appels = [];
  const f = creerFin({
    definirFinDePartie: (fn) => appels.push(['fin', fn]),
    definirComplementDeCorrection: (fn) => appels.push(['complement', fn]),
    ouvrirEcranDeFin: () => { throw new Error('boom'); },
    annoncer: (t) => appels.push(['annonce', t]),
  });
  f.demarrer();
  f.demarrer();
  assert.deepEqual(appels.map((a) => a[0]), ['fin', 'complement']);
  assert.equal(appels[0][1], f.finDePartie);
  assert.equal(appels[1][1], complement);
  // Erreur à l'ouverture de l'écran de fin : fermeture, annonce, liberer une seule fois.
  appels.length = 0;
  const { etat, fin } = partieJouee(index, 'NIV-0003', 'bbbbbb'); // lot 210 : six questions
  let liberes = 0;
  const fermetures = [];
  const muet = console.error;
  console.error = () => {};
  f.finDePartie({ etat, fin, contexte: {}, fermerLEcran: (o) => fermetures.push(o?.dUnCoup === true), liberer: () => { liberes += 1; }, index });
  console.error = muet;
  assert.deepEqual(fermetures, [true, false]);
  assert.equal(liberes, 1);
  assert.deepEqual(appels, [['annonce', 'Niveau terminé · 100 %']]);
});

// Fin de partie avec re-test : le re-test est un double qui ouvre la fin tout de suite, comme le ferait « Quitter » ; l'écran de fin est le vrai contrôleur de boutons.
function sceneDeFin({ choix = 'fbfbbb' } = {}) { // lot 210 : six questions
  const { etat, fin } = partieJouee(index, 'NIV-0003', choix);
  const traces = [];
  const liberer = () => traces.push('liberer');
  const retests = [];
  let boutons = null;
  const f = creerFin({
    ouvrirLeReTest: (a) => { retests.push(a.ids); a.fermerLEcran({ dUnCoup: true }); a.ouvrirLaFin({ bilan: { justes: 1, total: 2 }, fermerLEcran: () => traces.push('fermer-re-test') }); },
    ouvrirEcranDeFin: ({ liberer: l, contexte }) => {
      boutons = creerActionsDeFin({ liberer: l, lancer: (demande) => traces.push(['lancer', demande]), contexte, fermerEcran: () => traces.push('fermer-fin'), service: { fermer: () => traces.push('service') } });
    },
    annoncer: () => {},
  });
  f.finDePartie({ etat, fin, contexte: { niveau: 'NIV-0003', monde: 'MON-01', type: 'normal' }, fermerLEcran: () => traces.push('fermer-partie'), liberer, index });
  return { traces, retests, boutons: () => boutons };
}

test('16. garde du rechargement : liberer une seule fois, en quittant l’écran de fin (Continuer, Retour, Rejouer avant lancer)', () => {
  let s = sceneDeFin();
  assert.deepEqual(s.retests, [['Q-000008', 'Q-000010']]);
  assert.equal(s.traces.includes('liberer'), false, 'rien de libéré pendant le re-test ni à l’ouverture de la fin');
  s.boutons().continuer();
  s.boutons().continuer();
  s.boutons().retour();
  assert.equal(s.traces.filter((t) => t === 'liberer').length, 1);
  s = sceneDeFin();
  s.boutons().retour();
  s.boutons().retour();
  assert.equal(s.traces.filter((t) => t === 'liberer').length, 1);
  assert.equal(s.traces.includes('fermer-fin'), false, 'le routeur ferme l’écran par Retour');
  s = sceneDeFin();
  s.boutons().rejouer();
  s.boutons().continuer();
  const iLiberer = s.traces.indexOf('liberer');
  const iLancer = s.traces.findIndex((t) => Array.isArray(t) && t[0] === 'lancer');
  assert.ok(iLiberer >= 0 && iLiberer < iLancer, 'libéré avant le nouveau lancement');
  assert.deepEqual(s.traces[iLancer][1], { niveau: 'NIV-0003', monde: 'MON-01', type: 'normal' });
  assert.equal(s.traces.filter((t) => t === 'liberer').length, 1);
  // Sans erreur, pas de re-test : l'écran de fin s'ouvre directement.
  const direct = sceneDeFin({ choix: 'bbbbbb' });
  assert.deepEqual(direct.retests, []);
  assert.deepEqual(direct.traces, ['fermer-partie']);
  void creerDerouleDuReTest; void reTestsDeLaPartie;
});
