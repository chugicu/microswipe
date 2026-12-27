// Enregistre la mécanique « tri » (glisser-déposer dans des cases, bouton Valider) dans le registre des mécaniques, avec son geste mimé ; importé par lancement.js avant toute partie.
import { definirMecanique } from '../ecran/mecaniques.js';
import { colonnesMontreesDuTri, verifierQuestionDuTri } from './regles-tri.js';
import { creerVueTri } from './vue-tri.js';
import './geste-tri.js';

definirMecanique('tri', { verifier: verifierQuestionDuTri, creerVue: creerVueTri, enchainement: 'fondu', colonnesMontrees: colonnesMontreesDuTri });
