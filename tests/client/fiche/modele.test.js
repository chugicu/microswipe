// Tests 5 à 10 du lot 203 : textes, modèle d'une fiche de niveau (état provisoire et états du lot 208), simplifié, révélation, garde-fous.
import test from 'node:test';
import assert from 'node:assert/strict';
import { paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../client/jeu/moteur/niveau.js';
import { etatProvisoire } from '../carte/etat-tout-ouvert.js';
import { formater, modeleDeLaFiche, TEXTES_DE_LA_FICHE } from '../../../client/fiche/regles-fiche.js';
import { lire } from '../design/aides-css.js';

const index = indexerPaquet(gelerEnProfondeur(paquetInternesFictif()));
const preparer = (id) => preparerNiveau(index, id);
const provisoire = etatProvisoire(index, preparer);

const niv = (niveau, etat, extra = {}) => ({ niveau, type: 'normal', etat, jouable: true, etoiles: 0, meilleurScore: null, ...extra });
const boss = (niveau, etat, extra = {}) => ({ niveau, etat, jouable: true, raisons: [], meilleurScore: null, ...extra });
const monde = (id, extra = {}) => ({ monde: id, ouvert: true, etoiles: 0, etoilesRequises: 6, niveaux: [], boss: null, bossReussi: false, maitrise: false, anomalies: [], ...extra });
const carte = (mondes) => ({ mondes, totalEtoiles: 0, niveauCourant: null });
const modele = (etat, idNiveau, idx = index, prep = preparer) => modeleDeLaFiche({ etat, index: idx, idNiveau, preparer: prep });

// Index modifié (copie profonde du paquet fictif) pour les cas simplifié, révélation, titre vide, mécanique inconnue.
function indexModifie(modifier) {
  const paquet = paquetInternesFictif();
  modifier(paquet);
  const idx = indexerPaquet(gelerEnProfondeur(paquet));
  return { idx, prep: (id) => preparerNiveau(idx, id) };
}

test('5. TEXTES_DE_LA_FICHE vaut exactement le tableau du § 6.2 ; pluriels', () => {
  const spec = lire('docs/specs/lot-203.md');
  const section = spec.slice(spec.indexOf('### 6.2 Textes'), spec.indexOf('### 6.3'));
  const attendu = {};
  for (const ligne of section.split('\n')) {
    if (!ligne.startsWith('| `')) continue;
    const cellules = ligne.trim().slice(1, -1).split('|').map((c) => c.trim());
    const cles = [...cellules[0].matchAll(/`([A-Za-z0-9]+)`/g)].map((m) => m[1]);
    const textes = [...cellules[1].matchAll(/`([^`]*)`/g)].map((m) => m[1]);
    cles.forEach((cle, i) => { attendu[cle] = textes[i]; });
  }
  delete attendu.mentionRevelation; // lot 211 (§ 6.7) : texte retiré, une révélation n'a plus de mention
  assert.deepEqual({ ...TEXTES_DE_LA_FICHE }, attendu);
  assert.ok(Object.isFrozen(TEXTES_DE_LA_FICHE));
  const T = TEXTES_DE_LA_FICHE;
  assert.deepEqual([0, 1, 2].map((e) => formater(T.trio, { e })), ['0 étoile sur 3', '1 étoile sur 3', '2 étoiles sur 3']);
  assert.deepEqual([1, 2].map((n) => formater(T.questions, { n })), ['1 question', '2 questions']);
  assert.equal(formater(T.encoreEtoiles, { n: 1 }), 'Gagne encore 1 étoile en rejouant des niveaux.');
  assert.equal(formater(T.encoreEtoiles, { n: 3 }), 'Gagne encore 3 étoiles en rejouant des niveaux.');
});

test('6. modèle, niveau (état provisoire)', () => {
  const m = modele(provisoire, 'NIV-0001');
  assert.equal(m.type, 'normal');
  assert.equal(m.sombre, false);
  assert.equal(m.scotch, 'Monde 1 · Niveau 1');
  assert.equal(m.libelle, 'Monde 1 · Niveau 1 : Niveau fictif 1');
  assert.deepEqual({ ...m.medaillon }, { cas: 'jamais-joue', aspect: 'lisse' });
  assert.equal(m.tampon, false);
  assert.equal(m.mention, null);
  assert.equal(m.trio.nombre, 0);
  assert.deepEqual([...m.trio.pourcentages], ['60 %', '80 %', '100 %']);
  assert.equal(m.trio.libelle, '0 étoile sur 3');
  assert.deepEqual({ ...m.regle }, { mecanique: 'swipe', etiquette: 'Swipe', consigne: 'Consigne fictive 1' });
  assert.deepEqual([...m.reperes], [`${preparer('NIV-0001').questions.length} questions`, 'Pas encore joué']);
  assert.deepEqual({ ...m.bouton }, { texte: 'Jouer', variante: 'principal' });
  assert.equal(m.boss, null);
  assert.equal(m.objet, 'tube');
  assert.equal(modele(provisoire, 'NIV-0003').regle.etiquette, 'QCU');
});

test('7. modèle, états du lot 208', () => {
  const etat = carte([
    monde('MON-01', { etoiles: 3, niveaux: [niv('NIV-0001', 'reussi', { etoiles: 2, meilleurScore: 0.8 }), niv('NIV-0002', 'reussi', { etoiles: 0, meilleurScore: 0.2 }), niv('NIV-0003', 'verrouille')], boss: boss('NIV-0004', 'verrouille', { raisons: ['niveaux'] }) }),
    monde('MON-02', { niveaux: [niv('NIV-0005', 'ouvert', { jouable: false })], boss: null }),
    monde('MON-04', { niveaux: [niv('NIV-0010', 'ouvert')], boss: boss('NIV-0011', 'ouvert') }),
  ]);
  const reussi = modele(etat, 'NIV-0001');
  assert.deepEqual({ ...reussi.medaillon }, { cas: 'colonie', aspect: 'lisse' });
  assert.equal(reussi.trio.nombre, 2);
  assert.equal(reussi.trio.libelle, '2 étoiles sur 3');
  assert.equal(reussi.reperes[1], 'Meilleur : 2 étoiles');
  assert.equal(reussi.bouton.texte, 'Rejouer');
  const zero = modele(etat, 'NIV-0002');
  assert.equal(zero.reperes[1], 'Meilleur : 0 étoile');
  assert.equal(zero.bouton.texte, 'Rejouer');
  assert.equal(zero.medaillon.aspect, 'muqueuse');
  assert.equal(modele(etat, 'NIV-0003').bouton, null);
  assert.equal(modele(etat, 'NIV-0005').bouton, null); // non jouable
  assert.equal(modele(etat, 'NIV-0010').numero, 3);
  assert.equal(modele(etat, 'NIV-0010').scotch, 'Monde 3 · Niveau 1');
  assert.equal(modele(etat, 'NIV-0010').objet, 'stylo');

  const { idx, prep } = indexModifie((p) => {
    p.niveaux.find((n) => n.ID === 'NIV-0001').Titre = '';
    p.niveaux.find((n) => n.ID === 'NIV-0002')['Mécanique'] = 'inconnue';
    p.niveaux.find((n) => n.ID === 'NIV-0002').Consigne = '';
  });
  const sansTitre = modele(etat, 'NIV-0001', idx, prep);
  assert.equal(sansTitre.libelle, 'Monde 1 · Niveau 1');
  assert.equal(sansTitre.titre, '');
  const inconnue = modele(etat, 'NIV-0002', idx, prep);
  assert.equal(inconnue.regle.etiquette, 'Jeu');
  assert.equal(inconnue.regle.consigne, '');
});

test('8. modèle, simplifié, révélation, seuils illisibles', () => {
  const etat = carte([monde('MON-01', { niveaux: [niv('NIV-0001', 'ouvert'), niv('NIV-0002', 'ouvert'), niv('NIV-0003', 'ouvert', { type: 'révélation' })] })]);
  const { idx, prep } = indexModifie((p) => {
    p.niveaux.find((n) => n.ID === 'NIV-0001')['Simplifié'] = 'oui';
    p.niveaux.find((n) => n.ID === 'NIV-0003').Type = 'révélation';
  });
  const simple = modele(etat, 'NIV-0001', idx, prep);
  assert.equal(simple.tampon, true);
  assert.equal(simple.mention, 'simplifiee');
  assert.equal(modele(etat, 'NIV-0002', idx, prep).tampon, false);
  const revelation = modele(etat, 'NIV-0003', idx, prep);
  assert.equal(revelation.type, 'revelation');
  // Lot 211 (§ 6.7) : une révélation jamais jouée est un niveau jamais joué, sans mention.
  assert.equal(revelation.medaillon.cas, 'jamais-joue');
  assert.equal(revelation.mention, null);
  const jouee = modele(carte([monde('MON-01', { niveaux: [niv('NIV-0003', 'reussi', { type: 'révélation', etoiles: 1, meilleurScore: 0.7 })] })]), 'NIV-0003', idx, prep);
  assert.equal(jouee.medaillon.cas, 'colonie');
  assert.equal(jouee.mention, null);
  const illisibles = indexModifie((p) => { p.reglages['etoiles.seuil_1'] = 'abc'; });
  assert.equal(modele(etat, 'NIV-0001', illisibles.idx, illisibles.prep).trio.pourcentages, null);
});

test('10. modèle, garde-fous', () => {
  assert.equal(modele(provisoire, 'NIV-9999'), null);
  assert.equal(modeleDeLaFiche({ etat: null, index, idNiveau: 'NIV-0001', preparer }), null);
  const m = modele(provisoire, 'NIV-0001');
  assert.ok(Object.isFrozen(m) && Object.isFrozen(m.trio) && Object.isFrozen(m.reperes) && Object.isFrozen(m.regle));
  const avant = JSON.stringify(provisoire);
  modele(provisoire, 'NIV-0002');
  modele(provisoire, 'NIV-0004');
  assert.equal(JSON.stringify(provisoire), avant, 'l’état n’est pas modifié');
  assert.equal(Object.isFrozen(provisoire), false, 'l’état reçu n’est pas gelé par le modèle');
  // Le modèle suit l'état fourni, pas un identifiant écrit dans le code.
  const autre = carte([monde('MON-77', { niveaux: [niv('NIV-0007', 'ouvert')] })]);
  assert.equal(modele(autre, 'NIV-0007').monde, 'MON-77');
});
