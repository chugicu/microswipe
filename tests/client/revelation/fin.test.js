// Tests 12 et 13 du lot 211 : action propre de l'écran de fin (point de branchement, modèle, mise en page, séquence) et invitation qui attend la feuille de la nuance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { preparerSequence } from '../../../client/design/regles-sequence.js';
import { creerFin, definirActionDeFin } from '../../../client/jeu/fin/fin.js';
import { ouvrirEcranDeFin } from '../../../client/jeu/fin/ecran-de-fin.js';
import { creerServiceDInvitation } from '../../../client/jeu/fin/invitation-fin.js';
import { etapesDeLaFin, JETONS_DE_LA_SEQUENCE, modeleDeLaFin } from '../../../client/jeu/fin/regles-fin.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../../../client/jeu/moteur/niveau.js';
import { calculerEtatDeLaCarte, construireChemin } from '../../../client/progression/regles.js';
import { demarrerRevelation, reinitialiserLaRevelationPourLesTests } from '../../../client/revelation/demarrage.js';
import { ouvrirLaNuance } from '../../../client/revelation/feuille-nuance.js';
import { jetonsDuCss } from '../design/aides-css.js';
import { partieJouee } from '../jeu/fin/aides-fin.js';
import { installerLeDocumentFactice } from './document-factice.js';

installerLeDocumentFactice();
const REVELATION = 'NIV-0013';
const index = indexerPaquet(gelerEnProfondeur(paquetInternesFictif()));

function sceneDeFin() {
  const ouvertures = [];
  const f = creerFin({ ouvrirEcranDeFin: (a) => ouvertures.push(a), annoncer: () => {} });
  const { etat, fin } = partieJouee(index, REVELATION, 'bb');
  const jouer = (niveau = REVELATION) => f.finDePartie({ etat, fin, contexte: { niveau }, fermerLEcran: () => {}, liberer: () => {}, index });
  return { ouvertures, jouer, etat, fin };
}

test('12. écran de fin : point de branchement, modèle, mise en page, séquence inchangée', async () => {
  const s = sceneDeFin();
  s.jouer();
  assert.equal(s.ouvertures.at(-1).action, null, 'sans definirActionDeFin');
  const muet = console.error;
  console.error = () => {};
  definirActionDeFin(() => { throw new Error('x'); });
  s.jouer();
  console.error = muet;
  assert.equal(s.ouvertures.at(-1).action, null, 'une erreur vaut null');
  const recus = [];
  definirActionDeFin((a) => { recus.push(a); return { texte: 'Premier', icone: 'loupe', ouvrir() {} }; });
  definirActionDeFin((a) => { recus.push(a); return { texte: 'Second', icone: 'loupe', ouvrir() {} }; });
  s.jouer();
  assert.equal(s.ouvertures.at(-1).action.texte, 'Second', 'un second appel remplace le premier');
  assert.equal(recus.length, 1);
  assert.deepEqual(Object.keys(recus[0]).sort(), ['contexte', 'etat', 'fin', 'index']);
  assert.equal(recus[0].index, index);
  // Avec le démarrage du lot : la révélation a le bouton, un niveau normal non.
  reinitialiserLaRevelationPourLesTests();
  demarrerRevelation({ definirLienNuance: () => {} });
  s.jouer();
  const action = s.ouvertures.at(-1).action;
  assert.equal(action.texte, 'Nouvelle nuance');
  assert.equal(action.icone, 'loupe');
  assert.equal(typeof action.ouvrir, 'function');
  s.jouer('NIV-0003');
  assert.equal(s.ouvertures.at(-1).action, null);
  // Modèle : le champ `action` ; les étapes de la séquence ne changent pas, et la fin reste sous 2 500 ms.
  const sans = modeleDeLaFin({ fin: s.fin, etat: s.etat, contexte: { niveau: REVELATION }, source: null });
  const avec = modeleDeLaFin({ fin: s.fin, etat: s.etat, contexte: { niveau: REVELATION }, source: null, action });
  assert.equal(sans.action, null);
  assert.equal(avec.action, action);
  const css = Object.fromEntries(jetonsDuCss());
  const valeurs = Object.fromEntries(JETONS_DE_LA_SEQUENCE.map((j) => [j, parseFloat(css[j])]));
  const elements = { ecran: {}, colonie: {}, etoiles: { gauche: {}, droite: {}, milieu: {} }, score: {}, deblocage: {} };
  const e1 = etapesDeLaFin({ ...sans, deblocage: 'x' }, { elements, valeurs });
  const e2 = etapesDeLaFin({ ...avec, deblocage: 'x' }, { elements, valeurs });
  assert.deepEqual(e2, e1);
  // La spec cite 2 500 ms (plafond du lot 207) ; le plafond actuel est le jeton `--duree-celebration-max` (rythme C, 9 décembre).
  const plafond = parseFloat(css['--duree-celebration-max']);
  assert.ok(preparerSequence(e2, { maximum: plafond, seuilPassable: 500 }).dureeTotale <= plafond);
  // Mise en page : le bouton entre le scotch « débloqué » et les boutons ; ordre du clavier.
  const { colonne } = ouvrirLEcran({ action, deblocage: 'Niveau suivant débloqué' });
  const classes = colonne.children.map((n) => n.className);
  const i = (c) => classes.findIndex((x) => x.split(' ').includes(c));
  assert.ok(i('fin-resultat') < i('fin-deblocage') && i('fin-deblocage') < i('fin-action') && i('fin-action') < i('fin-actions'), classes.join(' / '));
  const bouton = colonne.children[i('fin-action')];
  assert.ok(bouton.classList.contains('bouton-secondaire'));
  assert.equal(bouton.textContent, 'Nouvelle nuance');
  assert.equal(bouton.children[0].nodeName, 'SVG');
  definirActionDeFin(() => null);
});

// Ouvre le vrai écran de fin sur le document factice, avec des doublures pour la séquence, l'écran enfant et l'invitation.
function ouvrirLEcran({ action, deblocage = null, service = creerServiceDInvitation({}).enregistrerEcranDeFin() }) {
  let finir;
  const termine = new Promise((r) => { finir = r; });
  const { etat, fin } = partieJouee(index, REVELATION, 'bb');
  const chemin = construireChemin(index, (id) => preparerNiveau(index, id));
  const source = { index, etat: calculerEtatDeLaCarte(chemin, new Map()), apparence: 'normale', etoilesVisibles: true };
  let ecran = null;
  ouvrirEcranDeFin({
    fin, etat, contexte: { niveau: REVELATION }, deblocage, action, source,
    dependances: {
      jouerSequence: () => ({ termine }),
      ouvrirEcranEnfant: ({ contenu }) => { ecran = { element: document.createElement('div'), contenu, fermer() {} }; return ecran; },
      enregistrerEcranDeFin: () => service,
      lancer: () => {},
    },
  });
  return { ecran, colonne: ecran.contenu.querySelector('.fin-colonne'), sequence: { finir } };
}

test('13. invitation : la feuille de la nuance ouverte quand la séquence finit retient l’invitation jusqu’à sa fermeture', async () => {
  const feuilles = [];
  const service = creerServiceDInvitation({
    etatDeLInstallation: () => ({ installee: false, moyen: 'bouton' }),
    lancerInstallationNative: () => Promise.resolve(),
    creerCarteInvitation: () => document.createElement('div'),
    ouvrirFiche: ({ libelle }) => { feuilles.push(libelle); return { fermer() {} }; },
  });
  service.demander();
  const nuances = [];
  const action = {
    texte: 'Nouvelle nuance',
    icone: 'loupe',
    ouvrir: ({ surFermee }) => ouvrirLaNuance({ index, idNiveau: REVELATION, surFermee, dependances: { ouvrirFiche: (a) => { nuances.push(a); return { fermer() {} }; } } }),
  };
  const scene = ouvrirLEcran({ action, service: service.enregistrerEcranDeFin() });
  scene.colonne.querySelector('.fin-action').click();
  assert.equal(nuances.length, 1);
  assert.equal(nuances[0].libelle, 'Nouvelle nuance');
  // Un second toucher pendant que la feuille est ouverte ne rouvre rien.
  scene.colonne.querySelector('.fin-action').click();
  assert.equal(nuances.length, 1);
  scene.sequence.finir();
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(feuilles, [], 'l’invitation attend la fermeture de la feuille');
  nuances[0].surFermeture();
  assert.deepEqual(feuilles, ['Installe MicroSwipe']);
  nuances[0].surFermeture();
  assert.equal(feuilles.length, 1, 'une seule fois');
});
