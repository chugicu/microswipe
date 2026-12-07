// États fictifs de la carte (lot 202 § 8.2) : de la forme du lot-208.md § 6.4, sur les paquets fictifs. Aucun contenu médical.
import { paquetInternesFictif, paquetAdminFictif } from '../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet } from '../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../client/jeu/moteur/niveau.js';
import { etatProvisoire } from '../../client/carte/etat-provisoire.js';

const niv = (niveau, etat, extra = {}) => ({ niveau, type: 'normal', etat, jouable: true, etoiles: 0, meilleurScore: null, ...extra });
const boss = (niveau, etat, extra = {}) => ({ niveau, etat, jouable: true, raisons: [], meilleurScore: null, ...extra });
const monde = (id, extra = {}) => ({ monde: id, ouvert: true, etoiles: 0, etoilesRequises: 6, niveaux: [], boss: null, bossReussi: false, maitrise: false, anomalies: [], ...extra });
const carte = (mondes, niveauCourant) => ({ mondes, totalEtoiles: mondes.reduce((s, m) => s + m.etoiles, 0), niveauCourant });

function indexAvecDouzeNiveaux() {
  const paquet = paquetInternesFictif();
  paquet.mondes.push({ ...paquet.mondes[0], ID: 'MON-12', Ordre: '9', Nom: 'Monde fictif douze', Milieu: 'chocolat' });
  for (let i = 1; i <= 12; i += 1) paquet.niveaux.push({ ...paquet.niveaux[0], ID: `NIV-D${String(i).padStart(2, '0')}`, Monde: 'MON-12', Ordre: String(i), Type: 'normal', Titre: `Niveau fictif D${i}` });
  paquet.niveaux.push({ ...paquet.niveaux[0], ID: 'NIV-DBOSS', Monde: 'MON-12', Ordre: '13', Type: 'boss', Titre: 'Boss fictif D' });
  return indexerPaquet(paquet);
}

function lecture(index, etat, extra = {}) {
  return { index, etat, apparence: 'normale', etoilesVisibles: true, ...extra };
}

export const ETATS_FICTIFS = {
  'tout-ouvert': { libelle: 'Tout ouvert', creer() { const index = indexerPaquet(paquetInternesFictif()); return lecture(index, etatProvisoire(index, (id) => preparerNiveau(index, id)), { etoilesVisibles: false }); } },
  'premier-lancement': {
    libelle: 'Premier lancement',
    creer() {
      const index = indexerPaquet(paquetInternesFictif());
      return lecture(index, carte([
        monde('MON-01', { niveaux: [niv('NIV-0001', 'ouvert'), niv('NIV-0002', 'verrouille'), niv('NIV-0003', 'verrouille')], boss: boss('NIV-0004', 'verrouille', { raisons: ['niveaux'] }) }),
        monde('MON-02', { ouvert: false, niveaux: [niv('NIV-0005', 'verrouille'), niv('NIV-0006', 'verrouille')], boss: boss('NIV-0007', 'verrouille', { raisons: ['monde_ferme'] }) }),
        monde('MON-04', { ouvert: false, niveaux: [niv('NIV-0010', 'verrouille')], boss: boss('NIV-0011', 'verrouille', { raisons: ['monde_ferme'] }) }),
      ], 'NIV-0001'));
    },
  },
  'en-cours': {
    libelle: 'En cours',
    creer() {
      const index = indexerPaquet(paquetInternesFictif());
      return lecture(index, carte([
        monde('MON-01', { etoiles: 6, bossReussi: true, niveaux: [niv('NIV-0001', 'reussi', { etoiles: 3, meilleurScore: 1 }), niv('NIV-0002', 'reussi', { etoiles: 2, meilleurScore: 0.8 }), niv('NIV-0003', 'reussi', { etoiles: 1, meilleurScore: 0.6 })], boss: boss('NIV-0004', 'reussi', { meilleurScore: 0.75 }) }),
        monde('MON-02', { etoiles: 2, niveaux: [niv('NIV-0005', 'reussi', { etoiles: 2, meilleurScore: 0.8 }), niv('NIV-0006', 'ouvert')], boss: boss('NIV-0007', 'verrouille', { raisons: ['etoiles'] }) }),
        monde('MON-04', { ouvert: false, niveaux: [niv('NIV-0010', 'verrouille')], boss: boss('NIV-0011', 'verrouille', { raisons: ['monde_ferme'] }) }),
      ], 'NIV-0006'));
    },
  },
  'boss-reussi': {
    libelle: 'Boss réussi',
    creer() {
      const index = indexerPaquet(paquetInternesFictif());
      return lecture(index, carte([
        monde('MON-01', { etoiles: 7, bossReussi: true, niveaux: [niv('NIV-0001', 'reussi', { etoiles: 3, meilleurScore: 1 }), niv('NIV-0002', 'reussi', { etoiles: 2, meilleurScore: 0.8 }), niv('NIV-0003', 'reussi', { etoiles: 2, meilleurScore: 0.8 })], boss: boss('NIV-0004', 'reussi', { meilleurScore: 0.916 }) }),
        monde('MON-02', { niveaux: [niv('NIV-0005', 'ouvert'), niv('NIV-0006', 'verrouille')], boss: boss('NIV-0007', 'verrouille', { raisons: ['niveaux'] }) }),
        monde('MON-04', { ouvert: false, niveaux: [niv('NIV-0010', 'verrouille')], boss: boss('NIV-0011', 'verrouille', { raisons: ['monde_ferme'] }) }),
      ], 'NIV-0005'));
    },
  },
  maitrise: {
    libelle: 'Maîtrisé',
    creer() {
      const index = indexerPaquet(paquetInternesFictif());
      return lecture(index, carte([
        monde('MON-01', { etoiles: 9, bossReussi: true, maitrise: true, niveaux: [niv('NIV-0001', 'reussi', { etoiles: 3, meilleurScore: 1 }), niv('NIV-0002', 'reussi', { etoiles: 3, meilleurScore: 1 }), niv('NIV-0003', 'reussi', { etoiles: 3, meilleurScore: 1 })], boss: boss('NIV-0004', 'reussi', { meilleurScore: 0.95 }) }),
        monde('MON-02', { niveaux: [niv('NIV-0005', 'ouvert'), niv('NIV-0006', 'verrouille')], boss: boss('NIV-0007', 'verrouille', { raisons: ['niveaux'] }) }),
        monde('MON-04', { ouvert: false, niveaux: [niv('NIV-0010', 'verrouille')], boss: boss('NIV-0011', 'verrouille', { raisons: ['monde_ferme'] }) }),
      ], 'NIV-0005'));
    },
  },
  'douze-niveaux': {
    libelle: 'Douze niveaux',
    creer() {
      const index = indexAvecDouzeNiveaux();
      const niveaux = Array.from({ length: 12 }, (_, i) => {
        const id = `NIV-D${String(i + 1).padStart(2, '0')}`;
        if (i < 5) return niv(id, 'reussi', { etoiles: 1 + (i % 3), meilleurScore: 0.7 });
        return niv(id, i === 5 ? 'ouvert' : 'verrouille');
      });
      return lecture(index, carte([
        monde('MON-01', { bossReussi: true, niveaux: [niv('NIV-0001', 'reussi', { etoiles: 3, meilleurScore: 1 })], boss: boss('NIV-0004', 'reussi', { meilleurScore: 0.9 }) }),
        monde('MON-12', { etoiles: 10, etoilesRequises: 12, niveaux, boss: boss('NIV-DBOSS', 'verrouille', { raisons: ['etoiles', 'niveaux'] }) }),
      ], 'NIV-D06'));
    },
  },
  'mode-test': {
    libelle: 'Mode test',
    creer() {
      const index = indexerPaquet(paquetAdminFictif());
      return { index, etat: etatProvisoire(index, (id) => preparerNiveau(index, id)), apparence: 'test', etoilesVisibles: true };
    },
  },
};

export function sourceDEssai(nom) {
  const l = ETATS_FICTIFS[nom].creer();
  return { lire: () => l, ecouter: () => () => {} };
}
