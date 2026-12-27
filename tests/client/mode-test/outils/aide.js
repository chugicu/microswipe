// Aides des tests des outils du mode test (lot 315) : paquets fictifs du serveur, mode test réel, écrans, fiche et dialogue en doublures.
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { gelerEnProfondeur } from '../../../../client/contenu/regles.js';
import { creerModeTest } from '../../../../client/mode-test/mode-test.js';
import { creerOutils } from '../../../../client/mode-test/outils/outils.js';
import { corriger, mondeDEcriture } from '../../../serveur/aide-ecriture.js';
import '../../../../client/jeu/swipe/swipe.js';
import '../../../../client/jeu/qcu/qcu.js';
import '../../../../client/jeu/qcm/qcm.js';
import '../../../../client/jeu/tri/tri.js';

export { corriger };
export const Q = 'Q-000001';
export const QCU = { 'Mécanique': 'qcu', 'Énoncé': 'Énoncé fictif', 'Réponse propre': 'Réponse 1', Leurres: 'Leurre 1;Leurre 2' };
export const serveurFictif = () => mondeDEcriture({ questions: { [Q]: QCU } });
export const indexDe = (paquet) => indexerPaquet(gelerEnProfondeur(JSON.parse(JSON.stringify(paquet))));
export const attendre = () => new Promise((resolve) => setImmediate(resolve));

// Lot 316 : un niveau où le swipe et le tri se jouent, et des questions dont la mécanique est lisible.
export const REGLAGES_DE_VALIDATION = {
  v: 1,
  correspondances: {
    'Faits_fictifs:Colonne A': { 'Valeur A1': 'Réponse 1', 'Valeur A2': 'Réponse 2', 'Valeur A3': 'Réponse 1' },
    'Faits_fictifs:Colonne B': { 'Valeur B1': 'Réponse 2', 'Valeur B2': 'Réponse 1' },
  },
  swipe: {
    directions: [{ sens: 'gauche', reponse: 'Réponse 1', libelle: 'Premier' }, { sens: 'droite', reponse: 'Réponse 2', libelle: 'Second' }],
    carte: ['Faits_fictifs:Libellé'],
  },
  qcu: { choix: 3 },
  tri: { etiquette: ['Faits_fictifs:Libellé'] },
};

export function serveurDeValidation({ questions = {}, faits = {} } = {}) {
  const swipe = { 'Mécanique': 'swipe' };
  const toutes = {
    'Q-000001': swipe,
    'Q-000002': { ...swipe, Statut: 'À valider', Explication: 'Explication fictive' },
    'Q-000003': swipe,
    'Q-000004': QCU,
    'Q-000005': swipe,
    'Q-000009': { 'Mécanique': 'tri' },
  };
  for (const [id, valeurs] of Object.entries(questions)) toutes[id] = { ...toutes[id], ...valeurs };
  const serveur = mondeDEcriture({ questions: toutes, faits });
  // NIV-0001 (normal) et NIV-0005 (boss) partagent les mêmes réglages.
  for (const rang of [0, 4]) serveur.contenu.niveaux.lignes[rang].valeurs['Réglages'] = JSON.stringify(REGLAGES_DE_VALIDATION);
  serveur.contenu.niveaux.lignes[0].valeurs.Titre = 'Niveau fictif';
  const composition = serveur.contenu.composition.lignes;
  for (const [id, question] of [['CMP-000008', 'Q-000005'], ['CMP-000010', 'Q-000009']]) {
    composition.push({ numero: composition.length + 2, valeurs: { ...composition[0].valeurs, ID: id, Question: question } });
  }
  return serveur;
}

const ACTIONS = {
  corrigerQuestion: 'actionCorrigerQuestion', archiverQuestion: 'actionArchiverQuestion', retablirQuestion: 'actionRetablirQuestion',
  corrigerReponse: 'actionCorrigerReponse', validerQuestion: 'actionValiderQuestion',
};

export async function monde({ origine = 'serveur', repondre, serveur = serveurFictif(), registre = () => new Map() } = {}) {
  const modeTest = creerModeTest({ lireDroits: async () => ({ contenu: true }), chargerPaquetAdmin: async () => JSON.parse(JSON.stringify(serveur.paquet('admin'))) });
  await modeTest.entrer();
  const t = { appels: [], annonces: [], dialogues: [], fiches: [], suspensions: 0, reprises: 0, ecran: null, erreurs: [], occupe: false };
  const executer = (action, corps) => {
    if (action === 'suggererCorrection') return { ok: true, dejaFait: false, id: 'SIG-0001' };
    try {
      return JSON.parse(JSON.stringify(serveur.executer(ACTIONS[action], corps)));
    } catch (erreur) {
      return { ok: false, erreur: erreur.code };
    }
  };
  const outils = creerOutils({
    modeTest,
    origineDuContenu: () => origine,
    registre,
    annoncer: (texte) => t.annonces.push(texte),
    suspendreLaPartie: () => { t.suspensions += 1; },
    reprendreLaPartie: () => { t.reprises += 1; },
    appelerServeur: async (action, corps, options) => {
      t.appels.push({ action, corps: JSON.parse(JSON.stringify(corps)), options });
      return repondre ? repondre(action, corps, executer) : executer(action, corps);
    },
    ouvrirDialogue: (options) => {
      t.dialogues.push(options);
      return { fermer: () => {} };
    },
    ouvrirFiche: ({ surFermeture }) => {
      const fiche = { ouverte: true };
      fiche.fermer = () => { if (fiche.ouverte) { fiche.ouverte = false; surFermeture(); } };
      fiche.retirerSurLeChamp = fiche.fermer;
      t.fiches.push(fiche);
      return fiche;
    },
    creerEcrans: () => {
      const montrer = (nom) => (modele) => { t.ecran = { nom, ...modele }; t.occupe = false; };
      return {
        element: {}, liste: montrer('liste'), corriger: montrer('corriger'), suggerer: montrer('suggerer'),
        corrigerReponse: montrer('corrigerReponse'), valider: montrer('valider'),
        occuper: (v) => { t.occupe = v; }, erreur: (texte) => t.erreurs.push(texte),
        occuperLaValidation: (v) => { t.ecran.enAttente = v; },
        confirmer: (confirmation, entete) => Object.assign(t.ecran, { confirmation, entete }),
        echec: (message) => { t.ecran.echec = message; },
      };
    },
  });
  const outil = (id) => t.ecran.outils.find((o) => o.id === id);
  const choisir = (id) => t.ecran.surOutil(outil(id));
  return { serveur, modeTest, outils, t, outil, choisir };
}
