// États fictifs de la page de vérification du lot 204 (§ 8.2) : copies du paquet « internes » fictif, retouchées. Aucun contenu médical.
import { paquetInternesFictif } from '../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet } from '../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../client/jeu/moteur/niveau.js';
import { etatProvisoire } from '../../client/carte/etat-provisoire.js';

const TABLES = {
  'Faits_fictifs:Colonne A': { 'Valeur A1': 'Réponse 1', 'Valeur A2': 'Réponse 1', 'Valeur A3': 'Réponse 2' },
  'Faits_fictifs:Colonne B': { 'Valeur B1': 'oui', 'Valeur B2': 'non' },
};
const d = (sens, reponse, libelle = reponse.charAt(0).toUpperCase() + reponse.slice(1)) => ({ sens, reponse, libelle });
const reglages = (swipe) => JSON.stringify({ v: 1, correspondances: TABLES, swipe });

const niveau = (paquet, id) => paquet.niveaux.find((n) => n.ID === id);
const question = (paquet, id) => paquet.questions.find((q) => q.ID === id);

// Un état : { libelle, niveau, monde, retoucher(paquet) }.
export const ETATS_DU_JEU = {
  deux: { libelle: 'Deux directions', niveau: 'NIV-0001', monde: 'MON-01', retoucher() {} },
  quatre: { libelle: 'Quatre directions', niveau: 'NIV-0002', monde: 'MON-01', retoucher() {} },
  cinq: {
    libelle: 'Cinq directions',
    niveau: 'NIV-0001',
    monde: 'MON-01',
    retoucher(p) {
      niveau(p, 'NIV-0001')['Réglages'] = reglages({ directions: [d('gauche', 'Réponse 1'), d('droite', 'Réponse 2'), d('haut', 'oui'), d('bas', 'non'), d('bas-droite', 'Réponse 3')], dessin: 'oui' });
    },
  },
  colonnes: {
    libelle: 'Colonnes du fait',
    niveau: 'NIV-0006',
    monde: 'MON-02',
    retoucher(p) {
      for (const id of ['Q-000013', 'Q-000014', 'Q-000015']) question(p, id)['Énoncé'] = '';
    },
  },
  ecartee: {
    libelle: 'Question écartée',
    niveau: 'NIV-0002',
    monde: 'MON-01',
    retoucher(p) {
      niveau(p, 'NIV-0002')['Réglages'] = reglages({ directions: [d('gauche', 'non'), d('bas-gauche', 'Réponse 1'), d('bas-droite', 'Réponse 2')] });
    },
  },
  qcm: { libelle: 'QCM', niveau: 'NIV-0003', monde: 'MON-01', retoucher() {} },
  long: {
    libelle: 'Énoncé long',
    niveau: 'NIV-0001',
    monde: 'MON-01',
    retoucher(p) {
      const morceau = 'Énoncé fictif très long pour essayer la carte. ';
      question(p, 'Q-000001')['Énoncé'] = morceau.repeat(7).slice(0, 300).trim();
    },
  },
  libelles: {
    libelle: 'Libellés longs',
    niveau: 'NIV-0001',
    monde: 'MON-01',
    retoucher(p) {
      niveau(p, 'NIV-0001')['Réglages'] = reglages({ directions: [d('gauche', 'Réponse 1', 'Libellé fictif très long'), d('droite', 'Réponse 2', 'Libellé fictif plus long')], dessin: 'oui' });
    },
  },
};

// Source de la carte pour un état : tout ouvert, comme la source provisoire du lot 202.
export function sourceDEssaiDuJeu(cle) {
  const paquet = paquetInternesFictif();
  ETATS_DU_JEU[cle].retoucher(paquet);
  const index = indexerPaquet(paquet);
  const lecture = { index, etat: etatProvisoire(index, (id) => preparerNiveau(index, id)), apparence: 'normale', etoilesVisibles: false };
  return { lire: () => lecture, ecouter: () => () => {} };
}
