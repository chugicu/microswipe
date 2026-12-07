// États fictifs de la fiche (lot 203 § 8.2) : construits sur ceux de la carte (carte-etats.js), de la forme du lot-208.md § 6.4. Aucun contenu médical.
import { paquetInternesFictif } from '../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet } from '../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../client/jeu/moteur/niveau.js';
import { etatProvisoire } from '../../client/carte/etat-provisoire.js';
import { ETATS_FICTIFS } from './carte-etats.js';

const niv = (niveau, etat, extra = {}) => ({ niveau, type: 'normal', etat, jouable: true, etoiles: 0, meilleurScore: null, ...extra });
const boss = (niveau, etat, extra = {}) => ({ niveau, etat, jouable: true, raisons: [], meilleurScore: null, ...extra });
const monde = (id, extra = {}) => ({ monde: id, ouvert: true, etoiles: 0, etoilesRequises: 6, niveaux: [], boss: null, bossReussi: false, maitrise: false, anomalies: [], ...extra });
const carte = (mondes, niveauCourant) => ({ mondes, totalEtoiles: mondes.reduce((s, m) => s + m.etoiles, 0), niveauCourant });
const lecture = (index, etat) => ({ index, etat, apparence: 'normale', etoilesVisibles: true });

// Paquet fictif avec un niveau simplifié, une révélation et une mécanique inconnue sans consigne (MON-02), et un boss à 20 étoiles (MON-04).
function indexSpecial() {
  const paquet = paquetInternesFictif();
  paquet.niveaux.find((n) => n.ID === 'NIV-0002')['Simplifié'] = 'oui';
  paquet.niveaux.find((n) => n.ID === 'NIV-0003').Type = 'révélation';
  const inconnu = paquet.niveaux.find((n) => n.ID === 'NIV-0006');
  inconnu['Mécanique'] = 'inconnue';
  inconnu.Consigne = '';
  paquet.mondes.find((m) => m.ID === 'MON-04')['Étoiles pour le boss'] = '20';
  return indexerPaquet(paquet);
}

export const ETATS_DE_FICHE = {
  'tout-ouvert': ETATS_FICTIFS['tout-ouvert'],
  'en-cours': {
    libelle: 'En cours',
    creer() {
      const index = indexerPaquet(paquetInternesFictif());
      return lecture(index, carte([
        monde('MON-01', { etoiles: 9, etoilesRequises: 12, niveaux: [niv('NIV-0001', 'reussi', { etoiles: 3, meilleurScore: 1 }), niv('NIV-0002', 'reussi', { etoiles: 2, meilleurScore: 0.8 }), niv('NIV-0003', 'reussi', { etoiles: 1, meilleurScore: 0.6 })], boss: boss('NIV-0004', 'verrouille', { raisons: ['etoiles'] }) }),
        monde('MON-02', { etoiles: 0, niveaux: [niv('NIV-0005', 'reussi', { etoiles: 0, meilleurScore: 0.3 }), niv('NIV-0006', 'ouvert')], boss: boss('NIV-0007', 'verrouille', { raisons: ['niveaux', 'etoiles'] }) }),
        monde('MON-04', { ouvert: false, niveaux: [niv('NIV-0010', 'verrouille')], boss: boss('NIV-0011', 'verrouille', { raisons: ['monde_ferme', 'niveaux'] }) }),
      ], 'NIV-0006'));
    },
  },
  'boss-verrouille': {
    libelle: 'Boss verrouillé',
    creer() {
      const index = indexSpecial();
      return lecture(index, carte([
        monde('MON-01', { etoiles: 4, etoilesRequises: 12, niveaux: [niv('NIV-0001', 'reussi', { etoiles: 2, meilleurScore: 0.8 }), niv('NIV-0002', 'ouvert'), niv('NIV-0003', 'verrouille')], boss: boss('NIV-0004', 'verrouille', { raisons: ['niveaux', 'etoiles'] }) }),
        monde('MON-04', { etoiles: 9, etoilesRequises: 20, niveaux: [niv('NIV-0010', 'reussi', { etoiles: 3, meilleurScore: 1 })], boss: boss('NIV-0011', 'verrouille', { raisons: ['etoiles'] }) }),
      ], 'NIV-0002'));
    },
  },
  'boss-reussi': {
    libelle: 'Boss réussi',
    creer() {
      const index = indexerPaquet(paquetInternesFictif());
      return lecture(index, carte([
        monde('MON-01', { etoiles: 7, bossReussi: true, niveaux: [niv('NIV-0001', 'reussi', { etoiles: 3, meilleurScore: 1 }), niv('NIV-0002', 'reussi', { etoiles: 2, meilleurScore: 0.8 }), niv('NIV-0003', 'reussi', { etoiles: 2, meilleurScore: 0.8 })], boss: boss('NIV-0004', 'reussi', { meilleurScore: 0.916 }) }),
        monde('MON-02', { niveaux: [niv('NIV-0005', 'ouvert'), niv('NIV-0006', 'verrouille')], boss: boss('NIV-0007', 'verrouille', { raisons: ['niveaux'] }) }),
      ], 'NIV-0005'));
    },
  },
  'boss-pas-pret': {
    libelle: 'Boss pas prêt',
    creer() {
      const index = indexerPaquet(paquetInternesFictif());
      return lecture(index, carte([
        monde('MON-01', { etoiles: 9, niveaux: [niv('NIV-0001', 'reussi', { etoiles: 3, meilleurScore: 1 })], boss: boss('NIV-0004', 'verrouille', { raisons: ['reserve'] }) }),
      ], null));
    },
  },
  simplifie: {
    libelle: 'Simplifié',
    creer() {
      const index = indexSpecial();
      return lecture(index, etatProvisoire(index, (id) => preparerNiveau(index, id)));
    },
  },
  revelation: {
    libelle: 'Révélation',
    creer() {
      const index = indexSpecial();
      return lecture(index, carte([
        monde('MON-01', { niveaux: [niv('NIV-0001', 'reussi', { etoiles: 2, meilleurScore: 0.8 }), niv('NIV-0002', 'reussi', { etoiles: 3, meilleurScore: 1 }), niv('NIV-0003', 'ouvert', { type: 'révélation' })], boss: boss('NIV-0004', 'verrouille', { raisons: ['niveaux'] }) }),
      ], 'NIV-0003'));
    },
  },
  'mecanique-inconnue': {
    libelle: 'Mécanique inconnue',
    creer() {
      const index = indexSpecial();
      return lecture(index, etatProvisoire(index, (id) => preparerNiveau(index, id)));
    },
  },
};

export function sourceDEssaiDeFiche(nom) {
  const l = ETATS_DE_FICHE[nom].creer();
  return { lire: () => l, ecouter: () => () => {} };
}
