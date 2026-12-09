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

// Le jeu fictif n'a plus de QCU dans NIV-0010 ni dans NIV-0011 (Q-000018 et Q-000019 sont des QCM) : ces états les remettent en QCU.
const enQcu = (p) => {
  const q18 = p.questions.find((q) => q.ID === 'Q-000018');
  const q19 = p.questions.find((q) => q.ID === 'Q-000019');
  Object.assign(q18, { Mécanique: 'qcu', 'Réponse propre': 'Réponse propre D', Leurres: 'Leurre 5;Leurre 6' });
  Object.assign(q19, { Mécanique: 'qcu', 'Réponse propre': 'Réponse propre E', Leurres: 'Leurre 5;Leurre 7' });
};
const reglagesQcu = (choix, aspect) => JSON.stringify({ v: 1, qcu: aspect ? { choix, aspect } : { choix } });
const avecAspectTri = (p, aspect) => {
  const n = p.niveaux.find((x) => x.ID === 'NIV-0005');
  const r = JSON.parse(n['Réglages']);
  r.tri.aspect = aspect;
  n['Réglages'] = JSON.stringify(r);
};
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
  // Lot 206 : états du Tri, sur des copies du paquet fictif (aucun contenu médical).
  triLames: { libelle: 'Tri lames', niveau: 'NIV-0005', monde: 'MON-02', retoucher() {} },
  triPetri: { libelle: 'Tri Petri', niveau: 'NIV-0005', monde: 'MON-02', retoucher(p) { avecAspectTri(p, 'petri'); } },
  triTubes: { libelle: 'Tri tubes', niveau: 'NIV-0005', monde: 'MON-02', retoucher(p) { avecAspectTri(p, 'tubes'); } },
  bossTri: { libelle: 'Boss Tri', niveau: 'NIV-0007', monde: 'MON-02', retoucher() {} },
  triMaximal: {
    libelle: 'Tri maximal',
    niveau: 'NIV-0005',
    monde: 'MON-02',
    retoucher(p) {
      // Huit faits, deux valeurs de table et quatre leurres : six cases ; énoncé de 200 caractères.
      const faits = p.faits.Faits_fictifs;
      for (let i = 4; i <= 8; i += 1) faits.push({ ...faits[0], ID: `FF-9${i}`, 'Libellé': `Bactérie ${String.fromCharCode(64 + i)}` });
      const q = question(p, 'Q-000011');
      Object.assign(q, { Fait: ['FF-01', 'FF-02', 'FF-03', ...[4, 5, 6, 7, 8].map((i) => `FF-9${i}`)].map((id) => `Faits_fictifs:${id}`).join(';'), Leurres: 'Leurre 1;Leurre 2;Leurre 3;Leurre 4', 'Énoncé': 'Énoncé fictif de deux cents caractères pour essayer la réduction de l\'énoncé sur un petit écran. '.repeat(3).slice(0, 200) });
      q.Champ = 'Colonne A';
    },
  },
  etiquetteIllisible: { libelle: 'Étiquette illisible', niveau: 'NIV-0005', monde: 'MON-02', retoucher(p) { p.faits.Faits_fictifs.find((f) => f.ID === 'FF-04')['Libellé'] = ''; } },
  etiquettesEnDouble: { libelle: 'Étiquettes en double', niveau: 'NIV-0005', monde: 'MON-02', retoucher(p) { p.faits.Faits_fictifs.find((f) => f.ID === 'FF-05')['Libellé'] = 'Bactérie D'; } },
  tropDeCases: { libelle: 'Trop de cases', niveau: 'NIV-0005', monde: 'MON-02', retoucher(p) { question(p, 'Q-000012').Leurres = 'Leurre 1;Leurre 2;Leurre 3;Leurre 4;Leurre 5'; } },
  sansCleTri: { libelle: 'Sans clé Tri', niveau: 'NIV-0005', monde: 'MON-02', retoucher(p) { niveau(p, 'NIV-0005')['Réglages'] = JSON.stringify({ v: 1, correspondances: TABLES }); } },
  etiquettesLongues: { libelle: 'Étiquettes longues', niveau: 'NIV-0005', monde: 'MON-02', retoucher(p) { for (const f of p.faits.Faits_fictifs) f['Libellé'] = `${f['Libellé']} fictive au nom très long pour essayer`.slice(0, 40); } },
  qcu4: { libelle: 'QCU 4 choix', niveau: 'NIV-0003', monde: 'MON-01', retoucher() {} },
  boss: { libelle: 'Boss mixte', niveau: 'NIV-0004', monde: 'MON-01', retoucher() {} },
  qcu2: { libelle: 'QCU 2 choix', niveau: 'NIV-0011', monde: 'MON-04', retoucher(p) { enQcu(p); } },
  qcu5: {
    libelle: 'QCU 5 choix',
    niveau: 'NIV-0003',
    monde: 'MON-01',
    retoucher(p) {
      niveau(p, 'NIV-0003')['Réglages'] = reglagesQcu(5);
      for (const id of ['Q-000008', 'Q-000009', 'Q-000010']) question(p, id).Leurres = 'Leurre 1;Leurre 2;Leurre 3;Leurre 4';
    },
  },
  // Aspect « cartes » (extension du lot 205).
  cartes3: { libelle: 'Cartes 3', niveau: 'NIV-0010', monde: 'MON-04', retoucher(p) { enQcu(p); niveau(p, 'NIV-0010')['Réglages'] = reglagesQcu(3, 'cartes'); } },
  cartes4: { libelle: 'Cartes 4', niveau: 'NIV-0003', monde: 'MON-01', retoucher(p) { niveau(p, 'NIV-0003')['Réglages'] = reglagesQcu(4, 'cartes'); } },
  cartes5: {
    libelle: 'Cartes 5',
    niveau: 'NIV-0003',
    monde: 'MON-01',
    retoucher(p) {
      niveau(p, 'NIV-0003')['Réglages'] = reglagesQcu(5, 'cartes');
      for (const id of ['Q-000008', 'Q-000009', 'Q-000010']) question(p, id).Leurres = 'Leurre 1;Leurre 2;Leurre 3;Leurre 4';
    },
  },
  // QCM à plusieurs bonnes réponses (Q-000019 : deux bonnes réponses) ; Q-000018 reste un QCU.
  qcmPetri: { libelle: 'QCM Petri', niveau: 'NIV-0010', monde: 'MON-04', retoucher(p) { niveau(p, 'NIV-0010')['Réglages'] = JSON.stringify({ v: 1, qcm: { choix: 4, aspect: 'petri' } }); } },
  qcuPetri: { libelle: 'QCU Petri', niveau: 'NIV-0010', monde: 'MON-04', retoucher(p) { enQcu(p); niveau(p, 'NIV-0010')['Réglages'] = reglagesQcu(4, 'petri'); } },
  qcmArdoises: { libelle: 'QCM ardoises', niveau: 'NIV-0010', monde: 'MON-04', retoucher(p) { niveau(p, 'NIV-0010')['Réglages'] = JSON.stringify({ v: 1, qcu: { choix: 3 }, qcm: { choix: 4 } }); } },
  qcmCartes: { libelle: 'QCM cartes', niveau: 'NIV-0010', monde: 'MON-04', retoucher(p) { niveau(p, 'NIV-0010')['Réglages'] = JSON.stringify({ v: 1, qcu: { choix: 3 }, qcm: { choix: 5, aspect: 'cartes' } }); } },
  enonceVide: { libelle: 'Énoncé vide', niveau: 'NIV-0003', monde: 'MON-01', retoucher(p) { question(p, 'Q-000009')['Énoncé'] = ''; } },
  leurresInsuffisants: { libelle: 'Leurres insuffisants', niveau: 'NIV-0003', monde: 'MON-01', retoucher(p) { question(p, 'Q-000010').Leurres = 'Leurre 1;Leurre 2'; } },
  sansCle: { libelle: 'Sans clé QCU', niveau: 'NIV-0010', monde: 'MON-04', retoucher(p) { enQcu(p); niveau(p, 'NIV-0010')['Réglages'] = ''; } },
  enonceLong: {
    libelle: 'Énoncé long',
    niveau: 'NIV-0003',
    monde: 'MON-01',
    retoucher(p) {
      niveau(p, 'NIV-0003')['Réglages'] = reglagesQcu(5);
      for (const id of ['Q-000008', 'Q-000009', 'Q-000010']) question(p, id).Leurres = 'Leurre 1;Leurre 2;Leurre 3;Leurre 4';
      question(p, 'Q-000008')['Énoncé'] = 'Énoncé fictif très long pour essayer le défilement du cadre. '.repeat(10).slice(0, 600).trim();
    },
  },
  choixLongs: {
    libelle: 'Choix longs',
    niveau: 'NIV-0003',
    monde: 'MON-01',
    retoucher(p) {
      const long = (n) => `Leurre fictif ${n} très long pour essayer les choix sur plusieurs lignes. `.repeat(2).slice(0, 90).trim();
      for (const id of ['Q-000008', 'Q-000009', 'Q-000010']) question(p, id).Leurres = [1, 2, 3].map(long).join(';');
    },
  },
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
