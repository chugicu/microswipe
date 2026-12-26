// Tests 18 à 23 du lot 312 : textes, notice et règles pures du téléphone (données fictives).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chargerServeur } from '../../serveur/charger-serveur.js';
import { lire } from '../design/aides-css.js';
import * as R from '../../../client/arrivee/regles.js';
import { TEXTES_DU_COMPTE } from '../../../client/compte/regles.js';

const S = chargerServeur();
const spec = lire('docs/specs/lot-312.md');
const tranche = (de, a) => spec.slice(spec.indexOf(de), spec.indexOf(a));

test('18. textes et notice gelés, égaux à la spec', () => {
  assert.ok(Object.isFrozen(R.TEXTES_DE_L_ARRIVEE) && Object.isFrozen(R.NOTICE_DU_JEU));
  const attendus = {};
  for (const ligne of tranche('### 6.2 Textes', '### 6.3 Notice').split('\n')) {
    if (!ligne.startsWith('| `')) continue;
    const [cle, texte] = ligne.trim().slice(1, -1).split('|').map((c) => c.trim());
    attendus[cle.replace(/`/g, '')] = texte.replace(' (annonce, § 9.9)', '');
  }
  attendus.pasDeReseau = TEXTES_DU_COMPTE.pasDeReseau;
  attendus.lienDeconnexion = TEXTES_DU_COMPTE.lienDeconnexion;
  assert.deepEqual({ ...R.TEXTES_DE_L_ARRIVEE }, attendus);
  const paragraphes = tranche('### 6.3 Notice', '`VERSION_DE_LA_NOTICE` = 2').split('\n').filter((l) => /^[1-5]\. /.test(l)).map((l) => l.slice(3));
  assert.deepEqual([...R.NOTICE_DU_JEU], paragraphes);
  assert.ok(R.TEXTES_DE_L_ARRIVEE.cestNote.length <= 32);
});

const CAS = ['abc', 'Jean-Luc', 'Élodie_2', 'a.b c', 'a'.repeat(20), 'ab', 'a'.repeat(21), '-abc', 'abc.', '_abc', 'a=b', 'a@b', 'a/b', 'ab😀', '', 12345, null, '  Jean   Luc ', 'Élodie'];

test('19. même version, mêmes bornes, même règle que le serveur', () => {
  assert.equal(R.VERSION_DE_LA_NOTICE, S.VERSION_NOTICE_EN_COURS);
  assert.deepEqual([R.PSEUDO_MIN, R.PSEUDO_MAX], [S.LONGUEUR_MIN_PSEUDO, S.LONGUEUR_MAX_PSEUDO]);
  for (const cas of CAS) {
    const p = R.nettoyerPseudo(cas);
    assert.equal(p, S.nettoyerPseudoRecu(cas), String(cas));
    assert.equal(R.controlerPseudo(p) === null, S.motifDuPseudo(p) === null, String(cas));
  }
  assert.deepEqual([R.ORDRE_LIGNE_CLASSEMENT, R.ORDRE_LIGNE_NOTICE, R.CLE_ARRIVEE], [60, 70, 'arrivee']);
});

test('20. la notice ne change pas sans changer de version', () => {
  const EMPREINTES = { 1: '45b44a3a939bdf69f112b1ba3eb2333114eb90637d14a903879b1167dacda71c', 2: '14cc4f1dce52cdf4f61e4c9e374f1a81bb3a63ea130aa4c67905fecf555cad8b' };
  const empreinte = createHash('sha256').update(JSON.stringify(R.NOTICE_DU_JEU)).digest('hex');
  assert.equal(empreinte, EMPREINTES[R.VERSION_DE_LA_NOTICE]);
});

const fait = { versionNotice: 1, consentementLe: '2026-12-15T10:00:00.000Z', classement: 'oui', pseudo: 'Pseudo A' };

test('21. étapes de l\'arrivée', () => {
  assert.deepEqual(R.etapesDArrivee(null, 1), ['notice', 'classement']);
  assert.deepEqual(R.etapesDArrivee({ ...fait, classement: '', pseudo: '' }, 1), ['classement']);
  assert.deepEqual(R.etapesDArrivee({ ...fait, versionNotice: 0 }, 1), ['notice']);
  assert.deepEqual(R.etapesDArrivee({ ...fait, versionNotice: null }, 1), ['notice']);
  assert.deepEqual(R.etapesDArrivee(fait, 1), []);
  assert.deepEqual(R.etapesDArrivee({ ...fait, classement: 'non', pseudo: '' }, 1), []);
  assert.deepEqual(R.etapesDArrivee({ ...fait, pseudo: '' }, 1), ['classement']);
  assert.deepEqual(R.etapesDArrivee(fait, 2), ['notice']);
});

test('22. copie locale', () => {
  const copie = R.copieLocale('compte-A', fait);
  assert.deepEqual(copie, { cle: 'arrivee', compte: 'compte-A', ...fait });
  assert.ok(R.copieLocaleValable(copie, 'compte-A', 1));
  assert.ok(!R.copieLocaleValable(copie, 'compte-B', 1));
  assert.ok(!R.copieLocaleValable(copie, 'compte-A', 2));
  assert.ok(!R.copieLocaleValable({ ...copie, classement: '' }, 'compte-A', 1));
  assert.ok(!R.copieLocaleValable(undefined, 'compte-A', 1));
  assert.ok(!R.copieLocaleValable({ cle: 'arrivee' }, 'compte-A', 1));
});

test('23. textes composés et erreurs', () => {
  assert.equal(R.texteLigneClassement(fait), 'Classement : Pseudo A');
  assert.equal(R.texteLigneClassement({ classement: 'non', pseudo: 'Pseudo A' }), "Classement : tu n'y apparais pas");
  assert.equal(R.texteNoticeAcceptee(fait), 'Acceptée le 15/12/2026 (version 1).');
  assert.equal(R.texteNoticeAcceptee({ consentementLe: null }), '');
  assert.equal(R.texteDeLErreur('pseudo_invalide'), 'pseudoInvalide');
  assert.equal(R.texteDeLErreur('pseudo_pris'), 'pseudoPris');
  for (const code of ['reseau', 'delai', 'adresse_absente', 'reponse_illisible']) assert.equal(R.texteDeLErreur({ code }), 'pasDeReseau');
  for (const code of ['notice_inconnue', 'consentement_absent', 'profil_en_double', 'comptes_indisponibles', undefined]) assert.equal(R.texteDeLErreur(code), 'erreurServeur');
});
