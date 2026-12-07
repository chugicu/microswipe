// Tests 4 et 9 du lot 203 : lireReglesDuBoss et le modèle de la fiche du boss.
import test from 'node:test';
import assert from 'node:assert/strict';
import { paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../client/jeu/moteur/niveau.js';
import { etatProvisoire } from '../../../client/carte/etat-provisoire.js';
import { lireReglesDuBoss } from '../../../client/progression/regles-du-boss.js';
import { modeleDeLaFiche } from '../../../client/fiche/regles-fiche.js';

const index = indexerPaquet(gelerEnProfondeur(paquetInternesFictif()));
const preparer = (id) => preparerNiveau(index, id);
const provisoire = etatProvisoire(index, preparer);

const niv = (niveau, etat, extra = {}) => ({ niveau, type: 'normal', etat, jouable: true, etoiles: 0, meilleurScore: null, ...extra });
const boss = (niveau, etat, extra = {}) => ({ niveau, etat, jouable: true, raisons: [], meilleurScore: null, ...extra });
const monde1 = (extra = {}) => ({ monde: 'MON-01', ouvert: true, etoiles: 9, etoilesRequises: 12, niveaux: [niv('NIV-0001', 'reussi', { etoiles: 3, meilleurScore: 1 }), niv('NIV-0002', 'ouvert'), niv('NIV-0003', 'verrouille', { jouable: false })], boss: boss('NIV-0004', 'verrouille', { raisons: ['etoiles'] }), bossReussi: false, maitrise: false, anomalies: [], ...extra });
const etatDe = (m) => ({ mondes: [m], totalEtoiles: 0, niveauCourant: null });
const modeleBoss = (m, idx = index, prep = preparer) => modeleDeLaFiche({ etat: etatDe(m), index: idx, idNiveau: 'NIV-0004', preparer: prep });
const ligneMon01 = index.mondes.find((l) => l.ID === 'MON-01');

test('4. lireReglesDuBoss', () => {
  const cellules = (e, s, q) => ({ 'Étoiles pour le boss': e, 'Seuil du boss': s, 'Questions du boss': q });
  assert.deepEqual(lireReglesDuBoss(cellules('6', '90', '4')), { etoilesRequises: 6, seuil: 90, questions: 4 });
  assert.deepEqual(lireReglesDuBoss(cellules('0', '100', '1')), { etoilesRequises: 0, seuil: 100, questions: 1 });
  for (const mauvais of [cellules('', '90', '4'), cellules('6', '', '4'), cellules('6', '90', ''), cellules('abc', '90', '4'), cellules('6', '30 (provisoire)', '4'), cellules('6', '0', '4'), cellules('6', '101', '4'), cellules('6', '90', '0'), cellules('-1', '90', '4')]) {
    assert.equal(lireReglesDuBoss(mauvais), null, JSON.stringify(mauvais));
  }
  assert.equal(lireReglesDuBoss(null), null);
  assert.equal(lireReglesDuBoss({}), null);
});

test('9. modèle, boss : ouvert', () => {
  const regles = lireReglesDuBoss(ligneMon01);
  const m = modeleDeLaFiche({ etat: provisoire, index, idNiveau: 'NIV-0004', preparer });
  assert.equal(m.type, 'boss');
  assert.equal(m.sombre, true);
  assert.equal(m.scotch, 'Monde 1 · Boss');
  assert.equal(m.trio, null);
  assert.equal(m.tampon, false);
  assert.equal(m.regle, null);
  assert.equal(m.medaillon.cas, 'boss-ouvert');
  assert.equal(m.boss.cas, 'ouvert');
  assert.equal(m.boss.enjeu.questions, String(regles.questions));
  assert.equal(m.boss.enjeu.seuil, `${regles.seuil} %`);
  assert.equal(m.boss.enjeu.libelle, `${regles.questions} questions, ${regles.seuil} % pour ouvrir le monde suivant`);
  assert.equal(m.boss.score, null);
  assert.deepEqual({ ...m.boss.bouton }, { texte: 'Jouer', variante: 'boss' });
  // réussi à 0,916 : 92 %
  const reussi = modeleBoss(monde1({ boss: boss('NIV-0004', 'reussi', { meilleurScore: 0.916 }), bossReussi: true }));
  assert.equal(reussi.boss.cas, 'ouvert');
  assert.equal(reussi.boss.score.pourcentage, 92);
  assert.equal(reussi.boss.score.seuil, regles.seuil);
  assert.equal(reussi.boss.score.libelle, `Meilleur score : 92 %, seuil : ${regles.seuil} %`);
});

test('9 bis. modèle, boss : verrouillé', () => {
  const etoiles = modeleBoss(monde1());
  assert.equal(etoiles.medaillon.cas, 'boss-verrouille');
  assert.equal(etoiles.boss.cas, 'verrouille');
  assert.equal(etoiles.boss.bouton, null);
  assert.equal(etoiles.boss.enjeu, null);
  assert.deepEqual(etoiles.boss.conditions.map((c) => [c.cle, c.remplie]), [['niveaux', true], ['etoiles', false]]);
  assert.equal(etoiles.boss.conditions[0].texte, 'Réussis tous les niveaux du monde (1 / 2)'); // seuls les niveaux jouables comptent
  assert.equal(etoiles.boss.conditions[1].texte, 'Étoiles : 9 / 12');
  assert.equal(etoiles.boss.conditions[1].libelle, 'Étoiles : 9 / 12, à remplir');
  assert.equal(etoiles.boss.conditions[0].libelle, 'Réussis tous les niveaux du monde (1 / 2), remplie');
  assert.equal(etoiles.boss.phrase, 'Gagne encore 3 étoiles en rejouant des niveaux.');
  assert.equal(modeleBoss(monde1({ etoiles: 11 })).boss.phrase, 'Gagne encore 1 étoile en rejouant des niveaux.');
  // deux raisons : pas de phrase
  const deux = modeleBoss(monde1({ boss: boss('NIV-0004', 'verrouille', { raisons: ['niveaux', 'etoiles'] }) }));
  assert.equal(deux.boss.phrase, null);
  assert.deepEqual(deux.boss.conditions.map((c) => c.remplie), [false, false]);
  // monde fermé : trois lignes, monde_ferme en dernier
  const ferme = modeleBoss(monde1({ ouvert: false, boss: boss('NIV-0004', 'verrouille', { raisons: ['monde_ferme', 'niveaux'] }) }));
  assert.deepEqual(ferme.boss.conditions.map((c) => c.cle), ['niveaux', 'etoiles', 'monde_ferme']);
  assert.equal(ferme.boss.conditions[2].texte, "Ouvre d'abord ce monde");
  assert.equal(ferme.boss.conditions[2].remplie, false);
  // aucune étoile requise : pas de ligne d'étoiles
  const sans = modeleBoss(monde1({ etoilesRequises: null, boss: boss('NIV-0004', 'verrouille', { raisons: ['niveaux'] }) }));
  assert.deepEqual(sans.boss.conditions.map((c) => c.cle), ['niveaux']);
  // vingt étoiles requises : la ligne porte le compte, le dessin choisit l'étoile unique
  const vingt = modeleBoss(monde1({ etoilesRequises: 20 }));
  assert.deepEqual({ ...vingt.boss.conditions[1].etoiles }, { gagnees: 9, requises: 20 });
  assert.equal(vingt.boss.phrase, 'Gagne encore 11 étoiles en rejouant des niveaux.');
});

test('9 ter. modèle, boss : pas prêt', () => {
  for (const raisons of [['reserve'], ['regles'], ['niveaux', 'reserve']]) {
    const m = modeleBoss(monde1({ boss: boss('NIV-0004', 'verrouille', { raisons }) }));
    assert.equal(m.boss.cas, 'pas-pret', raisons.join());
    assert.equal(m.boss.phrase, "Ce boss n'est pas encore prêt.");
    assert.equal(m.boss.bouton, null);
    assert.equal(m.boss.conditions, null);
    assert.equal(m.boss.enjeu, null);
    assert.equal(m.boss.score, null);
  }
  // règles illisibles dans le paquet
  const paquet = paquetInternesFictif();
  paquet.mondes.find((l) => l.ID === 'MON-01')['Seuil du boss'] = '30 (provisoire)';
  const idx = indexerPaquet(gelerEnProfondeur(paquet));
  const illisible = modeleBoss(monde1({ boss: boss('NIV-0004', 'ouvert') }), idx, (id) => preparerNiveau(idx, id));
  assert.equal(illisible.boss.cas, 'pas-pret');
});
