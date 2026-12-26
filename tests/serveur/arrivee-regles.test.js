// Tests 1 à 9 du lot 312 : règles pures de l'arrivée (données fictives).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const S = chargerServeur();
const EN_TETE = ['ID compte', 'Pseudo', 'Classement', 'Droit contenu', 'Droit résultats', 'Équipe', 'Origine', 'Consentement le', 'Version de la notice', 'Pré-test le', 'Post-test le', 'Créé le'];
const ligne = (numero, valeurs) => ({ numero, valeurs: { ...Object.fromEntries(S.COLONNES_DE_L_ARRIVEE.map((c) => [c, ''])), ...valeurs } });

test('1. constantes', () => {
  assert.deepEqual([S.VERSION_NOTICE_EN_COURS, S.LONGUEUR_MIN_PSEUDO, S.LONGUEUR_MAX_PSEUDO], [1, 3, 20]);
  assert.deepEqual(S.COLONNES_DE_L_ARRIVEE, ['ID compte', 'Pseudo', 'Classement', 'Droit contenu', 'Droit résultats', 'Origine', 'Consentement le', 'Version de la notice', 'Créé le']);
  for (const c of S.COLONNES_DE_L_ARRIVEE) assert.ok(EN_TETE.includes(c), c);
  assert.equal(S.ROLE_INTERNE_CARNET_REA, 'interne');
});

test('2. pseudo nettoyé et contrôlé', () => {
  for (const p of ['abc', 'Jean-Luc', 'Élodie_2', 'a.b c', 'a'.repeat(20)]) assert.equal(S.motifDuPseudo(p), null, p);
  for (const p of ['ab', 'a'.repeat(21), '-abc', 'abc.', '_abc', 'a=b', 'a@b', 'a/b', 'ab😀', '', S.nettoyerPseudoRecu(12345), S.nettoyerPseudoRecu(null)]) {
    assert.equal(S.motifDuPseudo(p), 'pseudo_invalide', p);
  }
  assert.equal(S.nettoyerPseudoRecu('  Jean   Luc '), 'Jean Luc');
  assert.equal(S.nettoyerPseudoRecu('Élodie'), 'Élodie');
});

test('3. clé du pseudo : majuscules, accents et signes ignorés', () => {
  const cles = new Set(['Jean-Luc', 'jean luc', 'JEAN_LUC', 'Jéan.Luc'].map(S.clePseudoServeur));
  assert.equal(cles.size, 1);
  assert.ok(!cles.has(S.clePseudoServeur('Jean Lucas')));
});

test('4. ligne du compte dans Profils', () => {
  const lignes = [ligne(2, { 'ID compte': 'compte-B' }), ligne(3, { 'ID compte': 'compte-A' })];
  assert.deepEqual(S.ligneDuCompteDansProfils([lignes[0]], 'compte-A'), { ligne: null, doublon: false });
  assert.equal(S.ligneDuCompteDansProfils(lignes, 'compte-A').ligne.numero, 3);
  assert.deepEqual(S.ligneDuCompteDansProfils([...lignes, ligne(4, { 'ID compte': 'compte-A' })], 'compte-A'), { ligne: null, doublon: true });
});

test('5. état d\'arrivée d\'une ligne', () => {
  assert.deepEqual(S.arriveeDuCompte(null), { consentementLe: null, versionNotice: null, classement: '', pseudo: '' });
  assert.deepEqual(S.arriveeDuCompte(ligne(2, { 'Consentement le': '2027-01-01T00:00:00.000Z', 'Version de la notice': '1', Classement: 'oui', Pseudo: 'Pseudo A' })),
    { consentementLe: '2027-01-01T00:00:00.000Z', versionNotice: 1, classement: 'oui', pseudo: 'Pseudo A' });
  for (const v of ['abc', '0', '1.5']) assert.equal(S.arriveeDuCompte(ligne(2, { 'Version de la notice': v })).versionNotice, null, v);
  for (const c of ['Oui', 'x']) assert.equal(S.arriveeDuCompte(ligne(2, { Classement: c })).classement, '');
});

test('6. origine du compte', () => {
  const o = (role, sem) => S.origineSelonCompte({ numero: 2, valeurs: { role, sem } }, 'interne');
  assert.equal(o('interne', ''), 'autonome');
  assert.equal(o('interne', '  '), 'autonome');
  assert.equal(o(' Interne ', ''), 'autonome');
  assert.equal(o('interne', 'S-fictif'), 'service');
  assert.equal(o('senior', ''), 'service');
  assert.equal(o('admin', ''), 'service');
  assert.equal(o('', ''), 'service');
  assert.equal(S.origineSelonCompte(null, 'interne'), null);
});

test('7. écritures du consentement', () => {
  const commun = { idCompte: 'compte-A', version: 1, recuLe: 'T2', origine: 'service' };
  assert.deepEqual(S.ecrituresDuConsentement({ ligne: null, ...commun }), {
    nouvelle: { 'ID compte': 'compte-A', 'Consentement le': 'T2', 'Version de la notice': '1', Origine: 'service', 'Créé le': 'T2' },
  });
  const droits = ligne(2, { 'ID compte': 'compte-A', 'Droit contenu': 'oui' });
  const copie = structuredClone(droits);
  assert.deepEqual(S.ecrituresDuConsentement({ ligne: droits, ...commun }), { cellules: { 'Consentement le': 'T2', 'Version de la notice': '1', Origine: 'service' } });
  assert.deepEqual(droits, copie);
  const deja = ligne(2, { 'Consentement le': 'T1', 'Version de la notice': '1', Origine: 'autonome' });
  assert.deepEqual(S.ecrituresDuConsentement({ ligne: deja, ...commun }), { rien: true });
  assert.deepEqual(S.ecrituresDuConsentement({ ligne: deja, ...commun, version: 2 }), { cellules: { 'Consentement le': 'T2', 'Version de la notice': '2' } });
  assert.deepEqual(S.ecrituresDuConsentement({ ligne: ligne(2, { 'Consentement le': 'T1', 'Version de la notice': '1' }), ...commun, origine: null }), { rien: true });
});

test('8. pseudo déjà pris', () => {
  const lignes = [ligne(2, { 'ID compte': 'compte-A', Pseudo: 'Pseudo A', Classement: 'non' }), ligne(3, { 'ID compte': 'compte-C', Pseudo: '' })];
  assert.ok(S.pseudoDejaPris(lignes, 'compte-B', 'pseudo-a'));
  assert.ok(!S.pseudoDejaPris(lignes, 'compte-A', 'pseudo-a'));
  assert.ok(!S.pseudoDejaPris(lignes, 'compte-B', 'Pseudo B'));
});

test('9. écritures du classement', () => {
  assert.deepEqual(S.ecrituresDuClassement({ classement: 'oui', pseudo: 'Pseudo A' }), { Pseudo: 'Pseudo A', Classement: 'oui' });
  assert.deepEqual(S.ecrituresDuClassement({ classement: 'non', pseudo: 'Pseudo A' }), { Classement: 'non' });
});
