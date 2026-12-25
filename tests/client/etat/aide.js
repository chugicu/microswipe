// Aides des tests du lot 310 : un téléphone (vraies progression et bestiaire, vraies migrations en mémoire) dont le synchroniseur, la garde et l'index se pilotent.
import { creerDepotDuBestiaire } from '../../../client/bestiaire/depot-indexeddb.js';
import { creerBestiaire } from '../../../client/bestiaire/suivi.js';
import { registreDesMecaniques } from '../../../client/jeu/ecran/mecaniques.js';
import { creerEmetteur } from '../../../client/jeu/moteur/evenements.js';
import { creerDepotIndexedDB } from '../../../client/progression/depot-indexeddb.js';
import { creerProgression, preparerPourLeChemin } from '../../../client/progression/suivi.js';
import { MIGRATIONS } from '../../../client/stockage/migrations.js';
import { indexFictif } from '../bestiaire/aide.js';
import { creerBaseEnMemoire } from '../stockage/base-memoire.js';
import '../../../client/jeu/swipe/swipe.js';
import '../../../client/jeu/qcu/qcu.js';
import '../../../client/jeu/qcm/qcm.js';
import '../../../client/jeu/tri/tri.js';

// Le module d'accueil, importé par le contenu, cherche la page : un document de pacotille suffit.
globalThis.document = globalThis.document ?? { getElementById: () => null, addEventListener() {}, createElement: () => ({}) };
export const { demarrerEtatDeLInterne } = await import('../../../client/etat/demarrage.js');

export const INDEX = indexFictif();
export const laisserFaire = async () => { for (let i = 0; i < 20; i += 1) await new Promise((r) => setImmediate(r)); };

export async function telephone({ base = null, index = INDEX, compte = 'compte-A', maintenant = () => '2027-01-12T14:00:00.000Z', synchroniseur = { evenements: new EventTarget() } } = {}) {
  const t = {
    base: base ?? (await creerBaseEnMemoire({ migrations: MIGRATIONS })), index, compte, origine: 'serveur', libre: true, emetteur: creerEmetteur(), synchroniseur,
    invitations: 0, changements: { progression: 0, bestiaire: 0 }, liberations: [], ecouteursDIndex: [],
  };
  const obtenirBase = async () => t.base;
  const communs = { emetteur: t.emetteur, compteCourant: () => t.compte, lireIndex: () => t.index, maintenant };
  t.progression = creerProgression({
    ...communs, depot: creerDepotIndexedDB({ obtenirBase }), ecouterIndex: () => () => {}, preparer: (i, id) => preparerPourLeChemin(i, id, registreDesMecaniques()),
    etatDeLInstallation: () => ({ installee: false, moyen: 'natif' }), demanderInvitation: () => { t.invitations += 1; },
  });
  t.bestiaire = creerBestiaire({ ...communs, depot: creerDepotDuBestiaire({ obtenirBase }) });
  t.progression.evenements.addEventListener('progression-changee', () => { t.changements.progression += 1; });
  t.bestiaire.evenements.addEventListener('bestiaire-change', () => { t.changements.bestiaire += 1; });
  t.etat = demarrerEtatDeLInterne({
    synchroniseur, progression: t.progression, bestiaire: t.bestiaire, origineDuContenu: () => t.origine, compteCourant: () => t.compte,
    peutAppliquer: () => t.libre, surLiberation: (fn) => t.liberations.push(fn), surCarteAuRepos: (fn) => t.liberations.push(fn), ecouterIndex: (fn) => t.ecouteursDIndex.push(fn),
  });
  t.recevoir = async (detail) => {
    synchroniseur.evenements.dispatchEvent(new CustomEvent('sync-terminee', { detail: { compte: 'compte-A', progression: null, rencontres: null, ...detail } }));
    await laisserFaire();
  };
  t.liberer = async () => { t.libre = true; t.liberations.forEach((fn) => fn()); await laisserFaire(); };
  t.changerDIndex = async (nouveau) => { t.index = nouveau; t.ecouteursDIndex.forEach((fn) => fn()); await laisserFaire(); };
  t.lignes = () => t.base.lireTout('progression', { prefixe: [t.compte] });
  t.especes = () => t.base.lireTout('bestiaire', { prefixe: [t.compte] });
  t.niveauxJoues = async () => (await t.base.lire('bestiaire-niveaux', t.compte))?.niveaux ?? null;
  await laisserFaire();
  return t;
}

export const ligneDuServeur = (niveau, surcharge = {}) => ({ niveau, etoiles: 2, meilleurScore: 0.8, tentatives: 3, reussites: 2, derniereReussite: '2027-01-12T14:00:00.000Z', ...surcharge });
