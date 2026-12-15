// Tests 1 à 9 du lot 304 : inscription autonome (règles pures, session). Doublures du lot 303 ; données fictives ; aucun réseau.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerSession } from '../../../client/compte/session.js';
import { ecouterLaSessionPartagee } from '../../../client/compte/session-partagee.js';
import { disableUnlock, touchUnlock } from '../../../client/compte/unlock.js';
import {
  SEMESTRES_DE_DES, TEXTES_DU_COMPTE, controlerInscription, lireReglagesPublics, lireSessionPartagee, nettoyerInscription, requeteInscription, texteCompteCree,
} from '../../../client/compte/regles.js';
import { JETON_A, MOT_DE_PASSE, carnetReaFictif, pageFictive, rejetReseau, stockageEnMemoire } from './aide.js';

const DES = ['DES fictif A', 'DES fictif B'];
const UTILISATEUR_NEUF = { id: 'compte-N', username: 'prenom.fictif2', prenom: 'Prénom fictif', nom: 'Nom fictif' };
const reponseDInscription = () => ({ ok: true, token: JETON_A, user: UTILISATEUR_NEUF, mustChange: false });
const CHAMPS = Object.freeze({
  prenom: 'Prénom fictif', nom: 'Nom fictif', email: 'prenom.fictif@exemple.invalid', specialite: 'DES fictif A', rang: '3', motDePasse: MOT_DE_PASSE, motDePasse2: MOT_DE_PASSE, accepte: true,
});
const pub = (extra = {}) => ({ ok: true, inscription: true, inscriptionAutonome: true, specialites: DES, mdpMin: 8, ...extra });

function monter({ reponses = () => reponseDInscription() } = {}) {
  const stockage = stockageEnMemoire();
  globalThis.localStorage = stockage;
  const page = pageFictive();
  const carnet = carnetReaFictif(reponses);
  const session = creerSession({
    appelerCarnetRea: carnet.appeler,
    lire: () => lireSessionPartagee(stockage.getItem('cr:session')),
    ecrire: (jeton, utilisateur) => stockage.setItem('cr:session', JSON.stringify({ token: jeton, user: utilisateur })),
    effacer: () => stockage.removeItem('cr:session'),
    ecouter: (fn) => ecouterLaSessionPartagee(fn, page),
    touchUnlock,
    disableUnlock,
  });
  return { session, stockage, carnet };
}
const message = async (p) => { try { await p; } catch (e) { return e.message; } return null; };

test('1. lireReglagesPublics : autonome, inscriptions, liste, mdpMin, réponses illisibles', () => {
  assert.deepEqual(lireReglagesPublics(pub()), { ouverte: true, specialites: DES, mdpMin: 8 });
  for (const extra of [{ inscriptionAutonome: undefined }, { inscriptionAutonome: false }, { inscriptionAutonome: 'true' }, { inscription: false }, { specialites: [] }, { specialites: undefined }]) {
    assert.equal(lireReglagesPublics(pub(extra)).ouverte, false, JSON.stringify(extra));
  }
  assert.deepEqual(lireReglagesPublics(pub({ specialites: ['A', '', 'A', 3, 'B'] })).specialites, ['A', 'B']);
  for (const mdpMin of [0, 101, 8.5, '8', null, undefined]) assert.equal(lireReglagesPublics(pub({ mdpMin })).mdpMin, null, String(mdpMin));
  for (const mauvais of [{ ok: false }, null, 'texte', undefined, 3]) assert.equal(lireReglagesPublics(mauvais), null, String(mauvais));
});

test('2. nettoyerInscription : espaces au bord, mots de passe intacts, rang', () => {
  const n = nettoyerInscription({ ...CHAMPS, prenom: '  Prénom fictif ', nom: ' Nom fictif', email: ' a@exemple.invalid  ', motDePasse: '  secret fictif ', motDePasse2: ' x', rang: '3' });
  assert.equal(n.prenom, 'Prénom fictif');
  assert.equal(n.nom, 'Nom fictif');
  assert.equal(n.email, 'a@exemple.invalid');
  assert.equal(n.motDePasse, '  secret fictif ');
  assert.equal(n.motDePasse2, ' x');
  assert.equal(n.rang, 3);
  assert.equal(nettoyerInscription({ ...CHAMPS, rang: '' }).rang, null);
  assert.equal(nettoyerInscription({ ...CHAMPS, accepte: 'oui' }).accepte, false);
});

test('3. controlerInscription : chaque erreur, l\'ordre, DES hors liste, semestres 0 et 13', () => {
  const bon = nettoyerInscription(CHAMPS);
  assert.equal(controlerInscription(bon, DES), null);
  const cas = [
    [{ prenom: '' }, 'prenomNomVides'], [{ nom: '' }, 'prenomNomVides'], [{ email: '' }, 'emailVide'], [{ specialite: '' }, 'desVide'],
    [{ specialite: 'DES absent' }, 'desVide'], [{ rang: null }, 'semestreVide'], [{ rang: 0 }, 'semestreVide'], [{ rang: 13 }, 'semestreVide'],
    [{ motDePasse: '', motDePasse2: '' }, 'motDePasseVide'], [{ motDePasse2: 'autre' }, 'pasIdentiques'], [{ accepte: false }, 'noticeNonAcceptee'],
  ];
  for (const [extra, cle] of cas) assert.equal(controlerInscription({ ...bon, ...extra }, DES), cle, JSON.stringify(extra));
  assert.equal(controlerInscription({ ...bon, prenom: '', email: '', accepte: false }, DES), 'prenomNomVides');
  assert.equal(controlerInscription({ ...bon, email: '', specialite: '', accepte: false }, DES), 'emailVide');
  assert.equal(controlerInscription({ ...bon, motDePasse2: 'autre', accepte: false }, DES), 'pasIdentiques');
  assert.deepEqual([...SEMESTRES_DE_DES], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
});

test('4. requeteInscription : neuf clés exactement, autonome et accept vrais', () => {
  const r = requeteInscription(nettoyerInscription(CHAMPS));
  assert.deepEqual(Object.keys(r).sort(), ['a', 'accept', 'autonome', 'email', 'nom', 'password', 'prenom', 'rang', 'specialite'].sort());
  assert.equal(r.a, 'register');
  assert.equal(r.autonome, true);
  assert.equal(r.accept, true);
  assert.equal(r.rang, 3);
  for (const absent of ['ktcAvant', 'ktaAvant', 'etab', 'service', 'token']) assert.ok(!(absent in r), absent);
});

test('5. inscrire réussi : requête par appelerCarnetRea, session écrite, un seul événement avec detail, rien d\'autre en stockage', async () => {
  const { session, stockage, carnet } = monter();
  const vus = [];
  session.evenements.addEventListener('connexion', (e) => vus.push(e.detail));
  const utilisateur = await session.inscrire(CHAMPS, DES);
  assert.equal(carnet.requetes.length, 1);
  assert.deepEqual(carnet.requetes[0].requete, requeteInscription(nettoyerInscription(CHAMPS)));
  assert.equal(stockage.getItem('cr:session'), `{"token":"${JETON_A}","user":${JSON.stringify(UTILISATEUR_NEUF)}}`);
  assert.ok(Math.abs(Number(stockage.getItem('cr:unlockAt')) - Date.now()) < 5000);
  assert.deepEqual(vus, [{ inscription: true }]);
  assert.deepEqual(utilisateur, UTILISATEUR_NEUF);
  await session.sessionPrete();
  assert.deepEqual(stockage.cles().sort(), ['cr:session', 'cr:unlockAt']);
  assert.ok(!stockage.valeurs().some((v) => v.includes(MOT_DE_PASSE)));
  assert.equal(session.compteCourant(), 'compte-N');
});

test('6. inscrire refusé : contrôle sans appel, message de Carnet Réa, texte par défaut, réseau, aucune session', async () => {
  const controle = monter();
  assert.equal(await message(controle.session.inscrire({ ...CHAMPS, accepte: false }, DES)), TEXTES_DU_COMPTE.noticeNonAcceptee);
  assert.equal(controle.carnet.requetes.length, 0);
  assert.equal(await message(monter({ reponses: () => ({ ok: false, err: 'Mot de passe trop court.' }) }).session.inscrire(CHAMPS, DES)), 'Mot de passe trop court.');
  assert.equal(await message(monter({ reponses: () => ({ ok: false }) }).session.inscrire(CHAMPS, DES)), TEXTES_DU_COMPTE.inscriptionImpossible);
  assert.equal(await message(monter({ reponses: () => rejetReseau('reseau') }).session.inscrire(CHAMPS, DES)), TEXTES_DU_COMPTE.pasDeReseau);
  assert.equal(await message(monter({ reponses: () => rejetReseau('delai') }).session.inscrire(CHAMPS, DES)), TEXTES_DU_COMPTE.pasDeReseau);
  for (const reponses of [() => ({ ok: false, err: 'x' }), () => rejetReseau()]) {
    const m = monter({ reponses });
    await message(m.session.inscrire(CHAMPS, DES));
    assert.equal(m.stockage.getItem('cr:session'), null);
    assert.equal(m.session.compteCourant(), null);
  }
});

test('7. connecter et inscrire partagent la même fin de connexion ; connecter n\'émet pas de detail', async () => {
  const source = readFileSync(new URL('../../../client/compte/session.js', import.meta.url), 'utf8');
  assert.equal([...source.matchAll(/terminerLaConnexion\(/g)].length, 3); // définition + connecter + inscrire
  assert.equal([...source.matchAll(/d\.ecrire\(/g)].length, 1);
  const { session } = monter({ reponses: () => reponseDInscription() });
  const vus = [];
  session.evenements.addEventListener('connexion', (e) => vus.push(e.detail ?? null));
  await session.connecter('prenom.fictif2', MOT_DE_PASSE);
  assert.deepEqual(vus, [null]);
});

test('8. lireReglagesPublics() : délai de 12 s, rejet = pasDeReseau, rien d\'écrit', async () => {
  const bon = monter({ reponses: () => pub() });
  assert.deepEqual(await bon.session.lireReglagesPublics(), { ouverte: true, specialites: DES, mdpMin: 8 });
  assert.deepEqual(bon.carnet.requetes[0], { requete: { a: 'pub' }, options: { delaiMaxMs: 12000 } });
  assert.deepEqual(bon.stockage.cles(), []);
  assert.equal(await message(monter({ reponses: () => rejetReseau('delai') }).session.lireReglagesPublics()), TEXTES_DU_COMPTE.pasDeReseau);
  assert.equal(await message(monter({ reponses: () => ({ ok: false }) }).session.lireReglagesPublics()), TEXTES_DU_COMPTE.pasDeReseau);
});

test('9. texteCompteCree : l\'identifiant rendu par Carnet Réa, même différent de prenom.nom', () => {
  assert.equal(texteCompteCree(UTILISATEUR_NEUF), 'Ton identifiant est prenom.fictif2. Note-le : il sert aussi pour Carnet Réa et EchoLearn.');
});
