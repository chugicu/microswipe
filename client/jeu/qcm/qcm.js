// Enregistre la mécanique « qcm » (une ou plusieurs bonnes réponses, bouton Valider) dans le registre des mécaniques ; importé par lancement.js avant toute partie.
import { definirMecanique } from '../ecran/mecaniques.js';
import { COLONNES_MONTREES_DU_QCM, verifierQuestionDuQcm } from './regles-qcm.js';
import { creerVueQcm } from './vue-qcm.js';

definirMecanique('qcm', { verifier: verifierQuestionDuQcm, creerVue: creerVueQcm, enchainement: 'fondu', colonnesMontrees: () => COLONNES_MONTREES_DU_QCM });
