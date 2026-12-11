// Situations fictives du lot 212, sans module de Node : lues par les tests Node et par la page carte-animations.html. Données fictives uniquement.
import { paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { modeleDeLaCarte } from '../../../client/carte/regles-carte.js';

export const index = indexerPaquet(gelerEnProfondeur(paquetInternesFictif()));

const NIVEAUX_DU_MONDE_1 = ['NIV-0001', 'NIV-0002', 'NIV-0003'];
export const BOSS_1 = 'NIV-0004';
const NIVEAUX_DU_MONDE_2 = ['NIV-0005', 'NIV-0006'];
export const BOSS_2 = 'NIV-0007';

// Un niveau décrit par un nombre d'étoiles (réussi) ou par son état ('ouvert', 'verrouille').
function niveau(id, d, type = 'normal') {
  if (typeof d === 'number') return { niveau: id, type, etat: 'reussi', jouable: true, etoiles: d, meilleurScore: d / 3 };
  return { niveau: id, type, etat: d, jouable: true, etoiles: 0, meilleurScore: null };
}

// État de la carte : monde 1 (trois niveaux et un boss), puis, sauf `seul`, monde 2 (deux niveaux et un boss).
// `boss` : 'verrouille', 'ouvert' ou 'reussi' ; `monde2` : null (fermé) ou la description de ses deux niveaux.
export function etatDeLaCarte({ niveaux, boss = 'verrouille', maitrise = false, monde2 = null, seul = false, types = [] }) {
  const n1 = NIVEAUX_DU_MONDE_1.map((id, i) => niveau(id, niveaux[i], types[i] ?? 'normal'));
  const etoiles1 = n1.reduce((s, n) => s + n.etoiles, 0);
  const mondes = [{
    monde: 'MON-01', ouvert: true, etoiles: etoiles1, etoilesRequises: 3, niveaux: n1,
    boss: { niveau: BOSS_1, etat: boss, jouable: true, raisons: boss === 'verrouille' ? ['niveaux'] : [], meilleurScore: boss === 'reussi' ? 0.9 : null },
    bossReussi: boss === 'reussi', maitrise, anomalies: [],
  }];
  if (!seul) {
    const n2 = NIVEAUX_DU_MONDE_2.map((id, i) => niveau(id, monde2 ? monde2[i] : 'verrouille'));
    mondes.push({
      monde: 'MON-02', ouvert: monde2 !== null, etoiles: n2.reduce((s, n) => s + n.etoiles, 0), etoilesRequises: 3, niveaux: n2,
      boss: { niveau: BOSS_2, etat: 'verrouille', jouable: true, raisons: ['niveaux'], meilleurScore: null }, bossReussi: false, maitrise: false, anomalies: [],
    });
  }
  const tous = mondes.flatMap((m) => [...m.niveaux, m.boss]);
  const courant = tous.find((n) => n.etat === 'ouvert') ?? null;
  return { mondes, totalEtoiles: 0, niveauCourant: courant ? courant.niveau : null };
}

export function instantane(etat, { idx = index, apparence = 'normale', etoilesVisibles = true } = {}) {
  return { modele: modeleDeLaCarte({ etat, index: idx, apparence, etoilesVisibles }), index: idx };
}

// Les situations de la spec (§ 7, § 8.2) : [avant, après, niveau joué].
export const SITUATIONS = {
  premier: () => [etatDeLaCarte({ niveaux: ['ouvert', 'verrouille', 'verrouille'] }), etatDeLaCarte({ niveaux: [1, 'ouvert', 'verrouille'] }), 'NIV-0001'],
  trois: () => [etatDeLaCarte({ niveaux: ['ouvert', 'verrouille', 'verrouille'] }), etatDeLaCarte({ niveaux: [3, 'ouvert', 'verrouille'] }), 'NIV-0001'],
  deux: () => [etatDeLaCarte({ niveaux: ['ouvert', 'verrouille', 'verrouille'] }), etatDeLaCarte({ niveaux: [2, 'ouvert', 'verrouille'] }), 'NIV-0001'],
  rejoue: () => [etatDeLaCarte({ niveaux: [1, 'ouvert', 'verrouille'] }), etatDeLaCarte({ niveaux: [3, 'ouvert', 'verrouille'] }), 'NIV-0001'],
  rejoueUn: () => [etatDeLaCarte({ niveaux: [1, 'ouvert', 'verrouille'] }), etatDeLaCarte({ niveaux: [2, 'ouvert', 'verrouille'] }), 'NIV-0001'],
  rejoueDeux: () => [etatDeLaCarte({ niveaux: [1, 'ouvert', 'verrouille'] }), etatDeLaCarte({ niveaux: [3, 'ouvert', 'verrouille'] }), 'NIV-0001'],
  sansGain: () => [etatDeLaCarte({ niveaux: [2, 'ouvert', 'verrouille'] }), etatDeLaCarte({ niveaux: [2, 'ouvert', 'verrouille'] }), 'NIV-0001'],
  rien: () => [etatDeLaCarte({ niveaux: ['ouvert', 'verrouille', 'verrouille'] }), etatDeLaCarte({ niveaux: ['ouvert', 'verrouille', 'verrouille'] }), 'NIV-0001'],
  dernierNiveau: () => [etatDeLaCarte({ niveaux: [2, 2, 'ouvert'] }), etatDeLaCarte({ niveaux: [2, 2, 1], boss: 'ouvert' }), 'NIV-0003'],
  boss: () => [etatDeLaCarte({ niveaux: [2, 2, 2], boss: 'ouvert' }), etatDeLaCarte({ niveaux: [2, 2, 2], boss: 'reussi', monde2: ['ouvert', 'verrouille'] }), BOSS_1],
  bossMondeDejaOuvert: () => [etatDeLaCarte({ niveaux: [2, 2, 2], boss: 'ouvert', monde2: [1, 'ouvert'] }), etatDeLaCarte({ niveaux: [2, 2, 2], boss: 'reussi', monde2: [1, 'ouvert'] }), BOSS_1],
  bossDernier: () => [etatDeLaCarte({ niveaux: [2, 2, 2], boss: 'ouvert', seul: true }), etatDeLaCarte({ niveaux: [2, 2, 2], boss: 'reussi', seul: true }), BOSS_1],
  bossRate: () => [etatDeLaCarte({ niveaux: [2, 2, 2], boss: 'ouvert' }), etatDeLaCarte({ niveaux: [2, 2, 2], boss: 'ouvert' }), BOSS_1],
  maitriseBoss: () => [etatDeLaCarte({ niveaux: [3, 3, 3], boss: 'ouvert' }), etatDeLaCarte({ niveaux: [3, 3, 3], boss: 'reussi', maitrise: true, monde2: ['ouvert', 'verrouille'] }), BOSS_1],
  maitriseBossDernier: () => [etatDeLaCarte({ niveaux: [3, 3, 3], boss: 'ouvert', seul: true }), etatDeLaCarte({ niveaux: [3, 3, 3], boss: 'reussi', maitrise: true, seul: true }), BOSS_1],
  maitriseRejoue: () => [etatDeLaCarte({ niveaux: [3, 3, 1], boss: 'reussi', monde2: ['ouvert', 'verrouille'] }), etatDeLaCarte({ niveaux: [3, 3, 3], boss: 'reussi', maitrise: true, monde2: ['ouvert', 'verrouille'] }), 'NIV-0003'],
  maitriseRejoueUn: () => [etatDeLaCarte({ niveaux: [3, 3, 2], boss: 'reussi', monde2: ['ouvert', 'verrouille'] }), etatDeLaCarte({ niveaux: [3, 3, 3], boss: 'reussi', maitrise: true, monde2: ['ouvert', 'verrouille'] }), 'NIV-0003'],
  maitriseRejoueDeux: () => [etatDeLaCarte({ niveaux: [3, 3, 1], boss: 'reussi', monde2: ['ouvert', 'verrouille'] }), etatDeLaCarte({ niveaux: [3, 3, 3], boss: 'reussi', maitrise: true, monde2: ['ouvert', 'verrouille'] }), 'NIV-0003'],
  maitriseRejoueTrois: () => [etatDeLaCarte({ niveaux: [3, 3, 'ouvert'], boss: 'reussi', monde2: ['ouvert', 'verrouille'] }), etatDeLaCarte({ niveaux: [3, 3, 3], boss: 'reussi', maitrise: true, monde2: ['ouvert', 'verrouille'] }), 'NIV-0003'],
  dejaMaitrise: () => [etatDeLaCarte({ niveaux: [3, 3, 3], boss: 'reussi', maitrise: true, monde2: ['ouvert', 'verrouille'] }), etatDeLaCarte({ niveaux: [3, 3, 3], boss: 'reussi', maitrise: true, monde2: ['ouvert', 'verrouille'] }), 'NIV-0003'],
};
