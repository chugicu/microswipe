// Enregistre la mécanique « qcu » dans le registre des mécaniques (lot-205.md § 6.4) et son geste mimé ; importé par lancement.js avant toute partie.
import { definirMecanique } from '../ecran/mecaniques.js';
import { COLONNES_MONTREES_DU_QCU, verifierQuestionDuQcu } from './regles-qcu.js';
import { creerVueQcu } from './vue-qcu.js';
import './geste-qcu.js';

definirMecanique('qcu', { verifier: verifierQuestionDuQcu, creerVue: creerVueQcu, enchainement: 'fondu', colonnesMontrees: () => COLONNES_MONTREES_DU_QCU });
