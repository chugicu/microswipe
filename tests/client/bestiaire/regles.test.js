// Tests 1 à 15 du lot 210 : règles pures du bestiaire, sur l'index du paquet « internes » fictif (gelé) et des copies modifiées. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLES_DU_BESTIAIRE, MODES_DU_BESTIAIRE, TEXTES_DU_BESTIAIRE,
  empreinte, especesAffichablesDuNiveau, especesDeLaQuestion, familleEstConnue, fiolesDeLaFamille, fusionnerRencontre,
  lireConfigurationDuBestiaire, modeleDesEtageres, notionsDeLEspece, ordreDuParcours,
} from '../../../client/bestiaire/regles.js';
import { fichiersDe, lire, retirerCommentairesJs } from '../design/aides-css.js';
import { configDe, debloquees, indexFictif, ligneBestiaire, ligneDe, preparateur, renommer } from './aide.js';

const INDEX = indexFictif();
const CONFIG = configDe(INDEX);
const aucune = new Map();
const jamais = () => false;

test('1. textes, clés et modes gelés, valeurs du § 6.2', () => {
  assert.deepEqual(TEXTES_DU_BESTIAIRE, {
    familleSansNom: 'Famille {n}',
    fioleVide: 'Espèce pas encore rencontrée',
    fiolePleine: '{nom}, voir la fiche',
    especesDuNiveau: 'Les espèces de ce niveau',
    ficheSansNotion: 'Ses notions apparaîtront au fil du jeu.',
    libelleFiche: 'Fiche de {nom}',
    legendeProvisoire: 'Dessin provisoire : il se précisera au fil du jeu.',
    legendeVraie: 'Vue au microscope.',
  });
  assert.deepEqual(CLES_DU_BESTIAIRE, { onglet: 'bestiaire.onglet', nom: 'bestiaire.colonne_nom', famille: 'bestiaire.colonne_famille', lien: 'bestiaire.colonne_lien', dessin: 'bestiaire.dessin' });
  assert.deepEqual(MODES_DU_BESTIAIRE, ['campagne']);
  for (const objet of [TEXTES_DU_BESTIAIRE, CLES_DU_BESTIAIRE, MODES_DU_BESTIAIRE]) assert.ok(Object.isFrozen(objet));
});

test('2. lireConfigurationDuBestiaire', () => {
  const reglages = { ...INDEX.reglages };
  const config = lireConfigurationDuBestiaire(reglages);
  assert.equal(config.onglet, 'Especes_fictives');
  assert.equal(config.nom, 'Nom');
  assert.equal(config.famille, 'Famille');
  assert.equal(config.lien, 'ID espèce');
  assert.equal(config.dessin.gram.colonne, 'Colonne G');
  assert.equal(config.dessin.gram.couleurs.get('Valeur G1'), 'positif');
  assert.equal(config.dessin.gram.couleurs.get('Valeur G2'), 'negatif');
  assert.equal(config.dessin.forme.colonne, 'Colonne F');
  assert.equal(config.dessin.forme.dessins.get('Valeur F1'), 'bacille');
  assert.equal(config.dessin.forme.dessins.get('Valeur F4'), undefined);
  // Une clé obligatoire absente ou vide.
  for (const cle of ['bestiaire.onglet', 'bestiaire.colonne_nom', 'bestiaire.colonne_famille', 'bestiaire.colonne_lien']) {
    const sans = { ...reglages };
    delete sans[cle];
    assert.equal(lireConfigurationDuBestiaire(sans), null, cle);
    assert.equal(lireConfigurationDuBestiaire({ ...reglages, [cle]: '  ' }), null, cle);
  }
  // Dessin absent ou illisible.
  const sansDessin = { ...reglages };
  delete sansDessin['bestiaire.dessin'];
  assert.equal(lireConfigurationDuBestiaire(sansDessin).dessin, null);
  const dessin = JSON.parse(reglages['bestiaire.dessin']);
  const variantes = [
    '{ pas du json',
    JSON.stringify({ ...dessin, v: 2 }),
    JSON.stringify({ ...dessin, forme: { ...dessin.forme, dessins: { ...dessin.forme.dessins, 'Valeur F9': 'triangle' } } }),
    JSON.stringify({ ...dessin, gram: { ...dessin.gram, couleurs: { ...dessin.gram.couleurs, 'Valeur G9': 'vert' } } }),
  ];
  for (const brut of variantes) {
    const lue = lireConfigurationDuBestiaire({ ...reglages, 'bestiaire.dessin': brut });
    assert.equal(lue.dessin, null, brut);
    assert.equal(lue.onglet, 'Especes_fictives');
  }
  // Ne lève jamais.
  for (const entree of [undefined, null, 3, 'texte', [], () => {}]) assert.doesNotThrow(() => assert.equal(lireConfigurationDuBestiaire(entree), null));
});

test('3. especesDeLaQuestion', () => {
  const de = (idQuestion, index = INDEX) => especesDeLaQuestion({ idQuestion, index, config: configDe(index) }).map((e) => ({ ...e }));
  assert.deepEqual(de('Q-000020'), [{ espece: 'EF-01', rang: 0 }]); // Especes_fictives:EF-01
  assert.deepEqual(de('Q-000004'), [{ espece: 'EF-01', rang: 0 }, { espece: 'EF-02', rang: 0 }]); // FF-04
  assert.deepEqual(de('Q-000005'), []); // fait sans ID espèce
  assert.deepEqual(de('Q-999999'), []);
  const sansLien = indexFictif((p) => {
    for (const ligne of p.faits.Faits_fictifs) delete ligne['ID espèce'];
  });
  assert.deepEqual(de('Q-000004', sansLien), []);
  assert.deepEqual(de('Q-000001', sansLien), []);
});

test('4. ordreDuParcours : ordre de première apparition, puis la section', () => {
  const ordre = ordreDuParcours({ index: INDEX, config: CONFIG });
  // NIV-0001, premier niveau qui cite EF-01 et EF-03, les cite dans cet ordre.
  assert.ok(ordre.get('EF-01') < ordre.get('EF-03'));
  assert.deepEqual([...ordre.keys()], ['EF-01', 'EF-02', 'EF-03', 'EF-04', 'EF-05', 'EF-06']);
  assert.deepEqual([...ordre.values()], [0, 1, 2, 3, 4, 5]);
});

test('5. modeleDesEtageres sans rien de débloqué', () => {
  const etageres = modeleDesEtageres({ index: INDEX, config: CONFIG, debloquees: aucune, familleConnue: jamais });
  assert.ok(Object.isFrozen(etageres));
  assert.deepEqual(etageres.map((e) => e.cle), ['Famille fictive 1', 'Famille fictive 2', 'Famille fictive 3']);
  assert.deepEqual(etageres.map((e) => e.titre), ['Famille 1', 'Famille 2', 'Famille 3']);
  assert.deepEqual(etageres.map((e) => e.especes.map((s) => s.espece)), [['EF-01', 'EF-02'], ['EF-03', 'EF-04'], ['EF-05']]);
  for (const etagere of etageres) {
    assert.equal(etagere.nomConnu, false);
    for (const entree of etagere.especes) {
      assert.equal(entree.debloquee, false);
      assert.ok(!('nom' in entree));
      assert.ok(entree.fiole.type >= 1 && entree.fiole.couleur >= 1);
    }
  }
  assert.ok(!etageres.some((e) => e.especes.some((s) => s.espece === 'EF-06')));
  // L'ordre alphabétique contredit l'ordre du parcours : il l'emporte, fioles vides comprises.
  const copie = indexFictif(renommer('EF-01', 'Bactérie Z'));
  const autres = modeleDesEtageres({ index: copie, config: configDe(copie), debloquees: aucune, familleConnue: jamais });
  assert.deepEqual(autres[0].especes.map((s) => s.espece), ['EF-02', 'EF-01']);
});

test('6. EF-01 débloquée : fiole pleine, nom ; titre selon familleConnue', () => {
  const d = debloquees(ligneBestiaire('EF-01', ['Q-000001', 'NIV-0001']));
  const sans = modeleDesEtageres({ index: INDEX, config: CONFIG, debloquees: d, familleConnue: jamais });
  const [a, b] = sans[0].especes;
  assert.deepEqual({ ...a, fiole: undefined }, { espece: 'EF-01', nom: 'Bactérie A', debloquee: true, fiole: undefined });
  assert.equal(b.debloquee, false);
  assert.ok(!('nom' in b));
  assert.equal(sans[0].titre, 'Famille 1');
  const avec = modeleDesEtageres({ index: INDEX, config: CONFIG, debloquees: d, familleConnue: (cle) => cle === 'Famille fictive 1' });
  assert.equal(avec[0].titre, 'Famille fictive 1');
  assert.equal(avec[0].nomConnu, true);
  assert.equal(avec[1].titre, 'Famille 2');
  assert.deepEqual(avec[0].especes[0].fiole, sans[0].especes[0].fiole);
});

test('7. familleEstConnue', () => {
  const connue = (famille, { d = aucune, niveaux = [], index = INDEX } = {}) => familleEstConnue({ famille, debloquees: d, niveauxJoues: niveaux, index, config: configDe(index) });
  // Par la question sur la famille.
  assert.equal(connue('Famille fictive 1'), false);
  assert.equal(connue('Famille fictive 1', { d: debloquees(ligneBestiaire('EF-01', ['Q-000021', 'NIV-0003'])) }), false); // autre colonne
  assert.equal(connue('Famille fictive 1', { d: debloquees(ligneBestiaire('EF-01', ['Q-000020', 'NIV-0003'])) }), true);
  assert.equal(connue('Famille fictive 2', { d: debloquees(ligneBestiaire('EF-01', ['Q-000020', 'NIV-0003'])) }), false);
  // Par le titre d'un niveau joué.
  const titre = indexFictif((p) => {
    ligneDe(p.niveaux, 'NIV-0001').Titre = 'Niveau de la famille fictive 2';
  });
  assert.equal(connue('Famille fictive 2', { niveaux: ['NIV-0001'], index: titre }), true);
  assert.equal(connue('Famille fictive 2', { niveaux: ['NIV-0002'], index: titre }), false);
  assert.equal(connue('Famille fictive 2', { niveaux: [], index: titre }), false);
  // Par le titre du monde.
  const monde = indexFictif((p) => {
    ligneDe(p.mondes, 'MON-02').Nom = 'Monde de la Famille fictive 3';
  });
  assert.equal(connue('Famille fictive 3', { niveaux: ['NIV-0005'], index: monde }), true);
  assert.equal(connue('Famille fictive 3', { niveaux: ['NIV-0001'], index: monde }), false);
  // Accents, majuscules et espaces ignorés.
  const accents = indexFictif((p) => {
    ligneDe(p.niveaux, 'NIV-0001').Titre = 'Niveau de la FAMÍLLE   Fictive 2';
  });
  assert.equal(connue('Famille fictive 2', { niveaux: ['NIV-0001'], index: accents }), true);
});

// Suite fixée d'identifiants : 200 familles de 1 à 12 espèces.
function familles() {
  let a = 12345;
  const suivant = () => {
    a = (Math.imul(a, 1103515245) + 12345) >>> 0;
    return a;
  };
  return Array.from({ length: 200 }, () => Array.from({ length: 1 + (suivant() % 12) }, () => `ESP-${suivant().toString(36)}`));
}

test('8. fiolesDeLaFamille : stable, bornée, voisines différentes', () => {
  for (const ids of familles()) {
    const fioles = fiolesDeLaFamille(ids);
    assert.deepEqual(fiolesDeLaFamille([...ids]), fioles);
    assert.equal(fioles.length, ids.length);
    fioles.forEach((f, i) => {
      assert.ok(Number.isInteger(f.type) && f.type >= 1 && f.type <= 5);
      assert.ok(Number.isInteger(f.couleur) && f.couleur >= 1 && f.couleur <= 8);
      if (i > 0) {
        assert.notEqual(f.type, fioles[i - 1].type);
        assert.notEqual(f.couleur, fioles[i - 1].couleur);
      }
    });
    // Première fiole jamais corrigée.
    const h = empreinte(ids[0]);
    assert.deepEqual(fioles[0], { type: (h % 5) + 1, couleur: ((h >>> 8) % 8) + 1 });
  }
  // La fiole ne dépend pas du nombre de fioles par rangée : calculée sur la famille seule, lue telle quelle par l'étagère.
  assert.equal(fiolesDeLaFamille.length, 1);
  const etagere = retirerCommentairesJs(lire('client/bestiaire/etagere.js'));
  assert.ok(!/fiolesDeLaFamille|empreinte\(/.test(etagere));
  for (const f of fichiersDe('client/bestiaire').filter((f) => f.endsWith('.js'))) {
    assert.ok(!/fiolesDeLaFamille\([^)]*[Rr]angee/.test(lire(f)), f);
  }
});

test('9. empreinte : FNV-1a sur 32 bits', () => {
  assert.equal(empreinte(''), 2166136261);
  assert.equal(empreinte('a'), 3826002220);
  assert.equal(empreinte('foobar'), 0xbf9cf968);
});

const notions = (rencontres, index = INDEX) => notionsDeLEspece({ espece: 'EF-01', rencontres, index, config: configDe(index), preparer: preparateur(index) }).map((n) => ({ ...n }));
const r = (question, niveau, rang = 0) => ({ question, niveau, rang });

test('10. notions, forme unique : réponse et libellé', () => {
  assert.deepEqual(notions([r('Q-000020', 'NIV-0003')]), [{ libelle: 'Énoncé fictif 20', reponse: 'Famille fictive 1' }]);
  assert.deepEqual(notions([r('Q-000001', 'NIV-0001')]), [{ libelle: 'Énoncé fictif 1', reponse: 'Réponse 1' }]);
  // Sans énoncé, un swipe : ce que montre la carte.
  const carte = indexFictif((p) => {
    ligneDe(p.questions, 'Q-000001')['Énoncé'] = '';
    const niveau = ligneDe(p.niveaux, 'NIV-0001');
    const reglages = JSON.parse(niveau['Réglages']);
    reglages.swipe.carte = ['Faits_fictifs:Libellé'];
    niveau['Réglages'] = JSON.stringify(reglages);
  });
  assert.deepEqual(notions([r('Q-000001', 'NIV-0001')], carte), [{ libelle: 'Bactérie A', reponse: 'Réponse 1' }]);
  // Sans énoncé ni carte : le champ.
  const champ = indexFictif((p) => {
    ligneDe(p.questions, 'Q-000021')['Énoncé'] = '';
  });
  assert.ok(preparateur(champ)('NIV-0003').questions.some((q) => q.id === 'Q-000021'));
  assert.deepEqual(notions([r('Q-000021', 'NIV-0003')], champ), [{ libelle: 'Colonne G', reponse: 'Valeur G1' }]);
});

test('11. notions, formes multiple (Tri) et ensemble', () => {
  // Q-000011 : FF-01, FF-02, FF-03 ; chaque espèce reçoit la réponse de son fait.
  assert.deepEqual(notions([r('Q-000011', 'NIV-0005', 0)]), [{ libelle: 'Énoncé fictif 11', reponse: 'Réponse 1' }]);
  assert.deepEqual(notions([r('Q-000011', 'NIV-0005', 2)]), [{ libelle: 'Énoncé fictif 11', reponse: 'Réponse 2' }]);
  // Sans énoncé, le Tri montre l'étiquette du fait de ce rang.
  const tri = indexFictif((p) => {
    ligneDe(p.questions, 'Q-000011')['Énoncé'] = '';
  });
  assert.deepEqual(notions([r('Q-000011', 'NIV-0005', 1)], tri), [{ libelle: 'Bactérie B', reponse: 'Réponse 1' }]);
  // Forme ensemble (QCM) : réponses jointes.
  assert.deepEqual(notions([r('Q-000018', 'NIV-0010')]), [{ libelle: 'Énoncé fictif 18', reponse: 'Réponse propre D · Réponse propre G' }]);
});

test('12. question retirée : aucune ligne ; doublon : une ligne', () => {
  const retiree = indexFictif((p) => {
    p.questions = p.questions.filter((q) => q.ID !== 'Q-000001');
  });
  assert.deepEqual(notions([r('Q-000001', 'NIV-0001')], retiree), []);
  assert.deepEqual(notions([r('Q-000001', 'NIV-0001'), r('Q-000001', 'NIV-0004')]), [{ libelle: 'Énoncé fictif 1', reponse: 'Réponse 1' }]);
  assert.deepEqual(notions([r('Q-000001', 'NIV-0099')]), []);
});

test('13. règle 6 : seules les questions rencontrées donnent une notion', () => {
  // EF-02 est citée par Q-000002, Q-000004, Q-000009, Q-000011 et Q-000012 ; rencontrée par la seule Q-000002.
  const fiche = notionsDeLEspece({ espece: 'EF-02', rencontres: [r('Q-000002', 'NIV-0001')], index: INDEX, config: CONFIG, preparer: preparateur(INDEX) });
  assert.equal(fiche.length, 1);
  assert.equal(fiche[0].libelle, 'Énoncé fictif 2');
  assert.deepEqual(notionsDeLEspece({ espece: 'EF-02', rencontres: [], index: INDEX, config: CONFIG, preparer: preparateur(INDEX) }), []);
});

test('14. fusionnerRencontre : ajoute, ignore un doublon, ne modifie rien', () => {
  const gel = (o) => JSON.parse(JSON.stringify(o), (k, v) => (v && typeof v === 'object' ? Object.freeze(v) : v));
  const rencontre = gel(r('Q-000001', 'NIV-0001'));
  const premiere = fusionnerRencontre({ ligne: null, compte: 'local', espece: 'EF-01', rencontre, rencontreeLe: '2026-12-10T12:00:00.000Z' });
  assert.deepEqual(premiere, { compte: 'local', espece: 'EF-01', rencontreeLe: '2026-12-10T12:00:00.000Z', rencontres: [{ question: 'Q-000001', niveau: 'NIV-0001', rang: 0 }] });
  const ligne = gel(premiere);
  assert.equal(fusionnerRencontre({ ligne, compte: 'local', espece: 'EF-01', rencontre: gel(r('Q-000001', 'NIV-0001')) }), ligne);
  const autre = gel(r('Q-000020', 'NIV-0003'));
  const apres = fusionnerRencontre({ ligne, compte: 'local', espece: 'EF-01', rencontre: autre });
  assert.notEqual(apres, ligne);
  assert.deepEqual(apres.rencontres, [{ question: 'Q-000001', niveau: 'NIV-0001', rang: 0 }, { question: 'Q-000020', niveau: 'NIV-0003', rang: 0 }]);
  assert.equal(apres.rencontreeLe, '2026-12-10T12:00:00.000Z');
  assert.equal(ligne.rencontres.length, 1);
});

test('15. especesAffichablesDuNiveau', () => {
  const de = (idNiveau, d, index = INDEX) => especesAffichablesDuNiveau({ idNiveau, index, config: configDe(index), debloquees: d });
  assert.deepEqual(de('NIV-0006', debloquees(ligneBestiaire('EF-01', ['Q-000001', 'NIV-0001']))), []); // aucune espèce
  assert.deepEqual(de('NIV-0001', aucune), []);
  const d = debloquees(ligneBestiaire('EF-03', ['Q-000003', 'NIV-0001']), ligneBestiaire('EF-01', ['Q-000001', 'NIV-0001']));
  assert.deepEqual(de('NIV-0001', d), ['EF-01', 'EF-03']);
  assert.deepEqual(de('NIV-0001', d, indexFictif(renommer('EF-01', 'Bactérie Z'))), ['EF-03', 'EF-01']);
});
