// Enregistre la mécanique « qcm » dans le registre des mécaniques (lot-205.md § 6.4) et son geste mimé ; importé par lancement.js avant toute partie.
import { definirMecanique } from '../ecran/mecaniques.js';
import { verifierQuestionDuQcm } from './regles-qcm.js';
import { creerVueQcm } from './vue-qcm.js';
import './geste-qcm.js';

definirMecanique('qcm', { verifier: verifierQuestionDuQcm, creerVue: creerVueQcm, enchainement: 'fondu' });
