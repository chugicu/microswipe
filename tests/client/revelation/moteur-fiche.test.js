// Tests 7 à 11 du lot 211 : moteur, chemin, carte, modèle de la fiche et lien « Revoir la nuance ». Jeu fictif seulement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { modeleDeLaCarte } from '../../../client/carte/regles-carte.js';
import { definirSourceDeLaCarte } from '../../../client/carte/source.js';
import { TYPES_JOUABLES } from '../../../client/jeu/moteur/constantes.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../client/jeu/moteur/niveau.js';
import { optionsDuNiveau } from '../../../client/jeu/moteur/partie.js';
import { calculerEtatDeLaCarte, construireChemin } from '../../../client/progression/regles.js';
import { modeleDeLaFiche, TEXTES_DE_LA_FICHE } from '../../../client/fiche/regles-fiche.js';
import { creerContenuDeFiche } from '../../../client/fiche/dessin-fiche.js';
import { installerLeDocumentFactice } from './document-factice.js';

const REVELATION = 'NIV-0013';
const indexDe = (paquet) => indexerPaquet(gelerEnProfondeur(paquet));
const internes = () => indexDe(paquetInternesFictif());
const ligne = (niveau, { etoiles = 1, score = 0.7, reussites = 1 } = {}) => ({ compte: 'local', niveau, etoiles, meilleurScore: score, tentatives: 1, reussites, derniereReussite: '' });
const etatDe = (index, lignes = []) => calculerEtatDeLaCarte(construireChemin(index, (id) => preparerNiveau(index, id)), new Map(lignes.map((l) => [l.niveau, l])));

test('7. moteur : la révélation est un type jouable, préparée comme un niveau normal', () => {
  assert.deepEqual([...TYPES_JOUABLES], ['normal', 'révélation', 'boss']);
  for (const index of [internes(), indexDe(paquetAdminFictif())]) {
    const p = preparerNiveau(index, REVELATION);
    assert.equal(p.jouable, true);
    assert.equal(p.type, 'révélation');
    assert.deepEqual(p.questions.map((q) => q.id), ['Q-000008', 'Q-000009']);
    assert.deepEqual(p.ecartees, []);
  }
  // Comme le test 44 du lot 201 : aucune question écartée dans « internes ».
  const index = internes();
  assert.deepEqual(index.niveaux.flatMap((l) => preparerNiveau(index, l.ID).ecartees), []);
  assert.equal(optionsDuNiveau(index, 'pfictive01').reTestAutorise, true);
});

test('8. chemin : la révélation est un niveau de MON-01, avant le boss, qui la demande', () => {
  const index = internes();
  const chemin = construireChemin(index, (id) => preparerNiveau(index, id));
  const m1 = chemin.find((m) => m.monde === 'MON-01');
  assert.deepEqual(m1.niveaux.map((n) => n.niveau), ['NIV-0001', 'NIV-0002', 'NIV-0003', REVELATION]);
  assert.equal(m1.niveaux.at(-1).jouable, true);
  assert.equal(m1.boss.niveau, 'NIV-0004');
  const avant = etatDe(index, ['NIV-0001', 'NIV-0002', 'NIV-0003'].map((id) => ligne(id, { etoiles: 2 })));
  const mondeAvant = avant.mondes[0];
  assert.equal(mondeAvant.niveaux.find((n) => n.niveau === REVELATION).etat, 'ouvert');
  assert.equal(mondeAvant.boss.etat, 'verrouille');
  assert.ok(mondeAvant.boss.raisons.includes('niveaux'));
  const apres = etatDe(index, ['NIV-0001', 'NIV-0002', 'NIV-0003', REVELATION].map((id) => ligne(id, { etoiles: 2 })));
  assert.notEqual(apres.mondes[0].boss.etat, 'verrouille');
});

test('9. carte : jamais de `verrou-loupe` ; réussie, une colonie avec l’étiquette de sa mécanique', () => {
  const index = internes();
  const verrouillee = modeleDeLaCarte({ etat: etatDe(index), index });
  const tous = verrouillee.mondes.flatMap((m) => m.points);
  assert.ok(tous.every((p) => p.dessin !== 'verrou-loupe'));
  const point = tous.find((p) => p.niveau === REVELATION);
  assert.equal(point.dessin, 'verrou');
  const normal = tous.find((p) => p.niveau === 'NIV-0002');
  assert.equal(normal.dessin, 'verrou');
  const reussie = modeleDeLaCarte({ etat: etatDe(index, ['NIV-0001', 'NIV-0002', 'NIV-0003', REVELATION].map((id) => ligne(id))), index });
  const p = reussie.mondes[0].points.find((x) => x.niveau === REVELATION);
  assert.equal(p.dessin, 'colonie');
  assert.deepEqual({ ...p.etiquette }, { texte: 'QCU' });
});

test('10. fiche : une révélation a le modèle du même niveau en Type normal, sauf `type`', () => {
  const comparer = (modifier, lignes) => {
    const pr = paquetInternesFictif();
    modifier(pr);
    const pn = structuredClone(pr);
    pn.niveaux.find((l) => l.ID === REVELATION).Type = 'normal';
    const ir = indexDe(pr);
    const inn = indexDe(pn);
    const r = modeleDeLaFiche({ etat: etatDe(ir, lignes), index: ir, idNiveau: REVELATION, preparer: (id) => preparerNiveau(ir, id) });
    const n = modeleDeLaFiche({ etat: etatDe(inn, lignes), index: inn, idNiveau: REVELATION, preparer: (id) => preparerNiveau(inn, id) });
    assert.equal(r.type, 'revelation');
    assert.equal(n.type, 'normal');
    const { type: a, ...resteR } = r;
    const { type: b, ...resteN } = n;
    void a; void b;
    assert.deepEqual(resteR, resteN);
    assert.notEqual(r.medaillon.cas, 'revelation');
    assert.notEqual(r.mention, 'revelation');
    return r;
  };
  const precedents = ['NIV-0001', 'NIV-0002', 'NIV-0003'].map((id) => ligne(id));
  const jamais = comparer(() => {}, precedents);
  assert.equal(jamais.medaillon.cas, 'jamais-joue');
  assert.equal(jamais.mention, null);
  assert.equal(jamais.reperes[0], '2 questions');
  assert.equal(jamais.regle.etiquette, 'QCU');
  const jouee = comparer(() => {}, [...precedents, ligne(REVELATION)]);
  assert.equal(jouee.medaillon.cas, 'colonie');
  const simplifiee = comparer((p) => { p.niveaux.find((l) => l.ID === REVELATION)['Simplifié'] = 'oui'; }, precedents);
  assert.equal(simplifiee.tampon, true);
  assert.equal(simplifiee.mention, 'simplifiee');
  assert.equal('mentionRevelation' in TEXTES_DE_LA_FICHE, false);
});

test('11. lien « Revoir la nuance » de la fiche : masqué par défaut, avant les fiches espèces, jamais au boss', async () => {
  installerLeDocumentFactice();
  const { definirLienFichesEspeces, definirLienNuance, ouvrirFicheDuPoint, fermerLaFiche } = await import('../../../client/fiche/fiche-du-niveau.js');
  const index = internes();
  const etat = etatDe(index, ['NIV-0001', 'NIV-0002', 'NIV-0003', REVELATION].map((id) => ligne(id)));
  definirSourceDeLaCarte({ lire: () => ({ index, etat, apparence: 'normale', etoilesVisibles: true }), ecouter: () => () => {} });
  const ouvrir = (niveau) => {
    fermerLaFiche(null, { immediat: true });
    ouvrirFicheDuPoint({ niveau, monde: 'MON-01', type: 'normal', element: null });
    return document.body.querySelector('.fiche-colonne');
  };
  const liens = (colonne) => colonne.querySelectorAll('.lien-action').map((n) => n.textContent);
  // Sans definirLienNuance : aucun lien.
  assert.deepEqual(liens(ouvrir(REVELATION)), []);
  // Avec : après le bouton, avant le lien des fiches espèces ; un toucher appelle ouvrir(niveau).
  const ouverts = [];
  definirLienNuance({ libelle: 'Revoir la nuance', disponible: (n) => n === REVELATION || n === 'NIV-0004', ouvrir: (n) => ouverts.push(n) });
  definirLienFichesEspeces({ disponible: () => true, ouvrir: () => {} });
  const colonne = ouvrir(REVELATION);
  assert.deepEqual(liens(colonne), ['Revoir la nuance', 'Revoir les fiches espèces']);
  const ordre = colonne.children.map((n) => n.className);
  assert.ok(ordre.findIndex((c) => c.includes('fiche-jouer')) < ordre.findIndex((c) => c.includes('fiche-lien-nuance')));
  colonne.querySelector('.fiche-lien-nuance').click();
  assert.deepEqual(ouverts, [REVELATION]);
  // Indisponible : masqué ; fiche du boss : jamais.
  assert.deepEqual(liens(ouvrir('NIV-0001')), ['Revoir les fiches espèces']);
  assert.ok(!liens(ouvrir('NIV-0004')).includes('Revoir la nuance'));
  // Dessin seul : sans rappel `nuance`, pas de lien.
  const modele = modeleDeLaFiche({ etat, index, idNiveau: REVELATION, preparer: (id) => preparerNiveau(index, id) });
  const dessin = creerContenuDeFiche(modele, { fermer() {}, jouer() {}, nuance: null, fichesEspeces: null, complement: () => null });
  assert.equal(dessin.contenu.querySelectorAll('.fiche-lien-nuance').length, 0);
  definirLienNuance({});
  definirLienFichesEspeces({});
  fermerLaFiche(null, { immediat: true });
});
