// Aides des tests des outils du mode test (lot 315) : paquets fictifs du serveur, mode test réel, écrans, fiche et dialogue en doublures.
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { gelerEnProfondeur } from '../../../../client/contenu/regles.js';
import { creerModeTest } from '../../../../client/mode-test/mode-test.js';
import { creerOutils } from '../../../../client/mode-test/outils/outils.js';
import { corriger, mondeDEcriture } from '../../../serveur/aide-ecriture.js';

export { corriger };
export const Q = 'Q-000001';
export const QCU = { 'Mécanique': 'qcu', 'Énoncé': 'Énoncé fictif', 'Réponse propre': 'Réponse 1', Leurres: 'Leurre 1;Leurre 2' };
export const serveurFictif = () => mondeDEcriture({ questions: { [Q]: QCU } });
export const indexDe = (paquet) => indexerPaquet(gelerEnProfondeur(JSON.parse(JSON.stringify(paquet))));
export const attendre = () => new Promise((resolve) => setImmediate(resolve));

const ACTIONS = { corrigerQuestion: 'actionCorrigerQuestion', archiverQuestion: 'actionArchiverQuestion', retablirQuestion: 'actionRetablirQuestion' };

export async function monde({ origine = 'serveur', repondre } = {}) {
  const serveur = serveurFictif();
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
    registre: () => new Map(),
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
        occuper: (v) => { t.occupe = v; }, erreur: (texte) => t.erreurs.push(texte),
      };
    },
  });
  const outil = (id) => t.ecran.outils.find((o) => o.id === id);
  const choisir = (id) => t.ecran.surOutil(outil(id));
  return { serveur, modeTest, outils, t, outil, choisir };
}
