// Tests 8 à 11 du lot 202 : le modèle de la carte, l'apparence de test, les textes et les tables.
import test from 'node:test';
import assert from 'node:assert/strict';
import { paquetInternesFictif, paquetAdminFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { ASPECTS, LIBELLES_DES_MECANIQUES, TEXTES_DE_LA_CARTE, aspectDeColonie, libelleDeMecanique, modeleDeLaCarte, objetDuMonde } from '../../../client/carte/regles-carte.js';

const index = indexerPaquet(gelerEnProfondeur(paquetInternesFictif()));
const indexAdmin = indexerPaquet(gelerEnProfondeur(paquetAdminFictif()));

const niv = (niveau, etat, extra = {}) => ({ niveau, type: 'normal', etat, jouable: true, etoiles: 0, meilleurScore: null, ...extra });
const boss = (niveau, etat, extra = {}) => ({ niveau, etat, jouable: true, raisons: [], meilleurScore: null, ...extra });
const monde = (id, extra = {}) => ({ monde: id, ouvert: true, etoiles: 0, etoilesRequises: 6, niveaux: [], boss: null, bossReussi: false, maitrise: false, anomalies: [], ...extra });
const carte = (mondes, niveauCourant = null) => ({ mondes, totalEtoiles: 0, niveauCourant });

test('8. modèle : mondes', () => {
  const etat = carte([
    monde('MON-01', { etoiles: 7, niveaux: [niv('NIV-0001', 'reussi', { etoiles: 2, meilleurScore: 0.8 }), niv('NIV-0002', 'ouvert')], boss: boss('NIV-0004', 'verrouille', { raisons: ['niveaux'] }) }),
    monde('MON-02', { ouvert: false, niveaux: [niv('NIV-0005', 'verrouille')] }),
    monde('MON-04', { ouvert: true, maitrise: true, niveaux: [niv('NIV-0010', 'reussi', { etoiles: 3, meilleurScore: 1 })], boss: boss('NIV-0011', 'reussi', { meilleurScore: 0.916 }) }),
  ], 'NIV-0002');
  const m = modeleDeLaCarte({ etat, index });
  assert.deepEqual(m.mondes.map((x) => [x.monde, x.rang, x.numero, x.miroir]), [['MON-01', 1, 1, false], ['MON-02', 2, 2, true], ['MON-04', 3, 3, false]]);
  assert.deepEqual(m.mondes.map((x) => x.objet), ['tube', 'anse', 'stylo']);
  assert.deepEqual(m.mondes.map((x) => x.milieu), ['sang', 'bcp', 'neutre']);
  assert.equal(m.mondes[0].scotch, 'Monde 1 · Monde fictif 1');
  assert.equal(m.mondes[2].scotch, 'Monde 3 · maîtrisé');
  assert.equal(m.mondes[1].couvercle, "Réussis le boss du monde 1 pour l'ouvrir.");
  assert.equal(m.mondes[0].couvercle, null);
  assert.deepEqual({ ...m.mondes[0].pastille }, { etat: 'en-cours', texte: '★ 7 / 6 · en cours' }); // 2 niveaux : 6 étoiles possibles (fixture, 7 est volontairement hors norme)
  assert.equal(modeleDeLaCarte({ etat, index, etoilesVisibles: false }).mondes[0].pastille.texte, '★ 7 · en cours');
  assert.equal(modeleDeLaCarte({ etat, index, apparence: 'test' }).mondes[0].pastille.texte, 'Ouvert');
  assert.deepEqual({ ...m.mondes[1].pastille }, { etat: 'ferme', texte: 'Fermé' });
  assert.deepEqual({ ...m.mondes[2].pastille }, { etat: 'maitrise', texte: '★ 0 / 3 · Maîtrisé' });
  assert.equal(modeleDeLaCarte({ etat, index, etoilesVisibles: false }).mondes[2].pastille.texte, '★ Maîtrisé');
  assert.equal(m.mondes[0].libelle, 'Monde 1 · Monde fictif 1, en cours, 7 étoiles');
  assert.equal(m.mondes[1].libelle, 'Monde 2 · Monde fictif 2, fermé');
  assert.equal(m.mondes[2].libelle, 'Monde 3 · Monde fictif 4, maîtrisé');
  assert.equal(m.mondeAOuvrir, 'MON-01');
  // monde à ouvrir : celui du niveau courant, sinon le dernier ouvert, sinon le premier
  assert.equal(modeleDeLaCarte({ etat: { ...etat, niveauCourant: null }, index }).mondeAOuvrir, 'MON-04');
  assert.equal(modeleDeLaCarte({ etat: carte([monde('MON-01', { ouvert: false }), monde('MON-02', { ouvert: false })]), index }).mondeAOuvrir, 'MON-01');
  assert.equal(modeleDeLaCarte({ etat: carte([]), index }).mondeAOuvrir, null);
  assert.equal(modeleDeLaCarte({}).mondeAOuvrir, null);
  assert.ok(Object.isFrozen(m) && Object.isFrozen(m.mondes[0]) && Object.isFrozen(m.mondes[0].points));
  // monde absent de l'index : nom vide, milieu neutre
  const inconnu = modeleDeLaCarte({ etat: carte([monde('MON-99')]), index }).mondes[0];
  assert.equal(inconnu.nom, ''); assert.equal(inconnu.milieu, 'neutre'); assert.equal(inconnu.scotch, 'Monde 1');
});

test('9. modèle : points', () => {
  const etat = carte([
    monde('MON-01', {
      etoiles: 9, etoilesRequises: 12,
      niveaux: [
        niv('NIV-0001', 'reussi', { etoiles: 2, meilleurScore: 0.8 }), niv('NIV-0002', 'reussi', { etoiles: 1, meilleurScore: 0.6 }),
        niv('NIV-0003', 'ouvert'), niv('NIV-0004', 'verrouille'), niv('NIV-0005', 'verrouille', { type: 'révélation' }), niv('NIV-0006', 'verrouille'),
      ],
      boss: boss('NIV-0007', 'verrouille', { raisons: ['etoiles'] }),
    }),
    monde('MON-02', { niveaux: [niv('NIV-0010', 'reussi', { etoiles: 3, meilleurScore: null })], boss: boss('NIV-0011', 'reussi', { meilleurScore: 0.916 }) }),
    monde('MON-04', { ouvert: false, niveaux: [niv('NIV-0020', 'verrouille')], boss: boss('NIV-0021', 'verrouille', { raisons: ['monde_ferme'] }) }),
  ], 'NIV-0003');
  const [a, b, c] = modeleDeLaCarte({ etat, index }).mondes;
  const p = a.points;
  assert.deepEqual(p.map((x) => x.dessin), ['colonie', 'colonie', 'courant', 'verrou', 'verrou', 'verrou', 'boss-verrou']); // lot 211 : plus de `verrou-loupe`
  assert.deepEqual(p.map((x) => x.aspect), ['lisse', 'muqueuse', 'rugueuse', 'lisse', 'muqueuse', 'rugueuse', 'boss']);
  assert.equal(p[0].etoiles, 2);
  assert.deepEqual({ ...p[0].etiquette }, { texte: 'Swipe' }, 'mécanique du niveau déjà joué');
  assert.equal(p[2].jouer, true);
  assert.equal(p.filter((x) => x.jouer).length, 1);
  assert.equal(p[6].pastille.texte, '★ 9 / 12');
  assert.deepEqual(p.map((x) => x.toucher), ['action', 'action', 'action', 'annonce', 'annonce', 'annonce', 'action']);
  assert.equal(b.points[0].etiquette, null, 'jamais joué : pas d\'étiquette');
  assert.equal(b.points[1].dessin, 'boss-reussi');
  assert.equal(b.points[1].score, '92 %');
  assert.equal(b.points[1].or, true);
  assert.ok(c.points.every((x) => ['verrou', 'boss-verrou'].includes(x.dessin) && x.toucher === 'aucun' && x.pastille === null));
  // la pastille du boss seulement quand les étoiles sont l'unique raison
  const sans = modeleDeLaCarte({ etat: carte([monde('MON-01', { niveaux: [niv('NIV-0001', 'ouvert')], boss: boss('NIV-0004', 'verrouille', { raisons: ['etoiles', 'niveaux'] }) })]), index });
  assert.equal(sans.mondes[0].points[1].pastille, null);
  // strie.trace
  assert.equal(modeleDeLaCarte({ etat: carte([monde('MON-01', { niveaux: [niv('NIV-0001', 'verrouille'), niv('NIV-0002', 'verrouille')], boss: boss('NIV-0004', 'verrouille') })]), index }).mondes[0].strie.trace, 0);
  assert.equal(a.strie.trace, 2 / 6, 'trois points atteints sur sept : jusqu\'au troisième');
  const six = monde('MON-01', { niveaux: [niv('1', 'reussi'), niv('2', 'reussi'), niv('3', 'ouvert'), niv('4', 'verrouille'), niv('5', 'verrouille')], boss: boss('6', 'verrouille') });
  assert.equal(modeleDeLaCarte({ etat: carte([six]), index }).mondes[0].strie.trace, 0.4);
  assert.equal(modeleDeLaCarte({ etat: carte([{ ...six, maitrise: true }]), index }).mondes[0].strie.trace, 1);
  assert.equal(c.strie.trace, 0);
  // libellés
  const libelles = modeleDeLaCarte({ etat: carte([monde('MON-01', { niveaux: [niv('NIV-0001', 'ouvert'), niv('NIV-0002', 'reussi', { etoiles: 2, meilleurScore: 1 }), niv('NIV-0003', 'verrouille')], boss: boss('NIV-0004', 'reussi', { meilleurScore: 0.916 }) })]), index }).mondes[0].points.map((x) => x.libelle);
  assert.deepEqual(libelles, ['Niveau 1 : Niveau fictif 1, ouvert', 'Niveau 2 : Niveau fictif 2, réussi, 2 étoiles', 'Niveau 3, verrouillé', 'Boss : Niveau fictif 4, réussi, 92 %']);
  const sansTitre = modeleDeLaCarte({ etat: carte([monde('MON-01', { niveaux: [niv('NIV-INCONNU', 'ouvert')] })]), index }).mondes[0].points[0].libelle;
  assert.equal(sansTitre, 'Niveau 1, ouvert');
  // plus de 12 niveaux
  const treize = monde('MON-01', { niveaux: Array.from({ length: 13 }, (_, i) => niv(`N${i}`, 'ouvert')), boss: boss('B', 'ouvert') });
  const m13 = modeleDeLaCarte({ etat: carte([treize]), index });
  assert.equal(m13.mondes[0].points.length, 13);
  assert.equal(m13.mondes[0].points.at(-1).type, 'boss');
  assert.deepEqual(m13.anomalies.map((x) => [x.anomalie, x.monde]), [['trop_de_niveaux', 'MON-01']]);
  // monde sans niveau, boss seul : au bout du gabarit à une passe
  const seul = modeleDeLaCarte({ etat: carte([monde('MON-01', { boss: boss('B', 'ouvert') })]), index }).mondes[0].points;
  assert.equal(seul.length, 1); assert.deepEqual([seul[0].x, seul[0].y], [240, 140]);
});

test('10. apparence de test', () => {
  const etat = carte([
    monde('MON-01', { ouvert: false, etoiles: 4, niveaux: [niv('NIV-0001', 'reussi', { etoiles: 3, meilleurScore: 1 }), niv('NIV-0002', 'ouvert')], boss: boss('NIV-0004', 'reussi', { meilleurScore: 0.9 }) }),
    monde('MON-03', { ouvert: false, niveaux: [niv('NIV-0008', 'ouvert')], boss: boss('NIV-0009', 'ouvert') }),
  ], 'NIV-0002');
  const m = modeleDeLaCarte({ etat, index: indexAdmin, apparence: 'test', etoilesVisibles: true });
  assert.ok(m.mondes.every((x) => x.couvercle === null && x.pastille.etat === 'ouvert' && x.strie.trace === 1));
  assert.equal(m.etoilesVisibles, false);
  const points = m.mondes.flatMap((x) => x.points);
  assert.deepEqual(points.map((x) => x.dessin), ['colonie', 'ouvert-test', 'boss-ouvert-test', 'ouvert-test', 'boss-ouvert-test']);
  assert.ok(points.every((x) => !x.jouer && x.score === null && x.pastille === null && x.etiquette === null && !x.or));
  assert.ok(points.filter((x) => x.dessin === 'colonie').every((x) => x.etoiles === null));
  assert.equal(m.mondes[1].scotch, 'Monde 2 · Monde fictif 3 · invisible');
  assert.equal(m.mondes[0].scotch, 'Monde 1 · Monde fictif 1');
});

test('11. textes et tables', () => {
  assert.deepEqual({ ...TEXTES_DE_LA_CARTE }, {
    tousLesMondes: 'Tous les mondes', monde: 'Monde {n}', mondeEtNom: 'Monde {n} · {nom}', mondeMaitrise: 'Monde {n} · maîtrisé', suffixeInvisible: ' · invisible',
    couvercle: "Réussis le boss du monde {n} pour l'ouvrir.", couvercleSansNumero: "Réussis le boss du monde précédent pour l'ouvrir.",
    pastilleMaitrise: '★ Maîtrisé', pastilleEnCours: '★ {etoiles} · en cours', pastilleOuvert: 'Ouvert',
    pastilleMaitriseTotal: '★ {etoiles} / {total} · Maîtrisé', pastilleEnCoursTotal: '★ {etoiles} / {total} · en cours', pastilleOuvertTotal: '★ {etoiles} / {total} · Ouvert', pastilleFerme: 'Fermé',
    niveauVerrouilleAnnonce: 'Réussis le niveau précédent', niveauPasPretAnnonce: "Ce niveau n'est pas encore prêt.", /* lot 208 */ jouer: 'Jouer', etoilesDuBoss: '★ {etoiles} / {requises}', scoreDuBoss: '{pourcentage} %',
    niveau: 'Niveau {k}', boss: 'Boss', etatReussi: 'réussi', etatOuvert: 'ouvert', etatVerrouille: 'verrouillé', etatMondeMaitrise: 'maîtrisé',
    etatMondeEnCours: 'en cours, {etoiles}', etatMondeOuvert: 'ouvert', etatMondeFerme: 'fermé',
  });
  assert.deepEqual({ ...LIBELLES_DES_MECANIQUES }, { swipe: 'Swipe', qcu: 'QCU', qcm: 'QCM', tri: 'Tri', intrus: 'Intrus' });
  for (const v of ['inconnue', '', null, undefined, 'toString']) assert.equal(libelleDeMecanique(v), 'Jeu');
  assert.deepEqual([...ASPECTS], ['lisse', 'muqueuse', 'rugueuse']);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((r) => aspectDeColonie(r, 'normal')), ['lisse', 'muqueuse', 'rugueuse', 'lisse', 'muqueuse', 'rugueuse', 'lisse']);
  assert.equal(aspectDeColonie(3, 'boss'), 'boss');
  assert.equal(objetDuMonde('1', 9), 'tube'); assert.equal(objetDuMonde('16', 9), 'tube'); assert.equal(objetDuMonde('15', 9), 'tasse');
  assert.equal(objetDuMonde('abc', 2), 'anse'); assert.equal(objetDuMonde('', 2), 'anse'); assert.equal(objetDuMonde('0', 2), 'anse');
  assert.ok(Object.isFrozen(TEXTES_DE_LA_CARTE) && Object.isFrozen(LIBELLES_DES_MECANIQUES) && Object.isFrozen(ASPECTS));
});
