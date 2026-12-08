// Enregistre la mécanique « swipe » dans le registre des mécaniques (lot-204.md § 6.9) ; importé par lancement.js avant toute partie.
import { definirMecanique } from '../ecran/mecaniques.js';
import { verifierQuestionDuSwipe } from './regles-swipe.js';
import { creerVueSwipe } from './vue-swipe.js';

definirMecanique('swipe', { verifier: verifierQuestionDuSwipe, creerVue: creerVueSwipe });
