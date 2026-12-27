// Enregistre la mécanique « swipe » dans le registre des mécaniques (lot-204.md § 6.9) ; importé par lancement.js avant toute partie.
import { definirMecanique } from '../ecran/mecaniques.js';
import { contenuDeLaCarte, lireReglagesDuSwipe, verifierQuestionDuSwipe } from './regles-swipe.js';
import { creerVueSwipe } from './vue-swipe.js';

// Carte illisible : rien n'est montré.
const colonnesMontrees = ({ question, ligne, niveau, index }) => { const reglagesSwipe = lireReglagesDuSwipe(niveau?.['Réglages']); return (reglagesSwipe.lisible && contenuDeLaCarte({ ligne, question, reglagesSwipe, index }).colonnes) || []; };

definirMecanique('swipe', { verifier: verifierQuestionDuSwipe, creerVue: creerVueSwipe, colonnesMontrees });
