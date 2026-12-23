// Tests 1 à 6 du lot 106 : ressort, paramètres, décision au relâchement, fiche tirée, séquences, pile du Retour.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pasDuRessort, simulerRessort } from '../../../client/design/ressort.js';
import { decisionAuRelachement, peutTirerLaFiche } from '../../../client/design/regles-fiche.js';
import { preparerSequence } from '../../../client/design/regles-sequence.js';
import { creerPileDeRetour } from '../../../client/design/retour.js';
import { jetonsDuCss } from './aides-css.js';

const jetons = Object.fromEntries(jetonsDuCss());
const nombre = (nom) => Number(jetons[nom]);
const parametres = (nom) => ({
  raideur: nombre(`--ressort-${nom}-raideur`),
  amortissement: nombre(`--ressort-${nom}-amortissement`),
  arretEcart: nombre('--ressort-arret-ecart'),
  arretVitesse: nombre('--ressort-arret-vitesse'),
});

test('1. ressort', () => {
  const doux = parametres('doux');
  const entree = Object.freeze({ position: 0, vitesse: 0 });
  pasDuRessort(entree, 100, doux, 16);
  assert.deepEqual(entree, { position: 0, vitesse: 0 });
  const { positions, duree } = simulerRessort({ position: 0, vitesse: 0 }, 100, doux, 16);
  assert.equal(positions.at(-1), 100);
  assert.ok(duree > 0);
  const repos = pasDuRessort({ position: 0, vitesse: 0 }, 100, doux, 16);
  assert.ok(repos.vitesse > 0 || repos.position > 0);
  const final = pasDuRessort({ position: 99.9, vitesse: 0 }, 100, { ...doux, arretEcart: 5 }, 16);
  assert.deepEqual(final, { position: 100, vitesse: 0, auRepos: true });
  const lent = pasDuRessort({ position: 0, vitesse: 0 }, 100, doux, 16);
  const rapide = pasDuRessort({ position: 0, vitesse: 1 }, 100, doux, 16);
  assert.ok(rapide.position > lent.position);
  assert.deepEqual(pasDuRessort({ position: 50, vitesse: 0 }, 50, doux, 16), { position: 50, vitesse: 0, auRepos: true });
  assert.throws(() => simulerRessort({ position: 0, vitesse: 0 }, 100, { ...doux, amortissement: 0 }, 16), { code: 'ressort_sans_fin' });
});

test('2. paramètres lus dans les jetons', () => {
  assert.deepEqual([nombre('--ressort-vif-raideur'), nombre('--ressort-vif-amortissement')], [420, 32]);
  assert.deepEqual([nombre('--ressort-doux-raideur'), nombre('--ressort-doux-amortissement')], [260, 24]);
  assert.deepEqual([nombre('--ressort-arret-ecart'), nombre('--ressort-arret-vitesse')], [0.5, 0.01]);
  assert.deepEqual([nombre('--fiche-seuil-distance'), nombre('--fiche-seuil-vitesse')], [0.3, 0.5]);
  const vif = simulerRessort({ position: 0, vitesse: 0 }, 100, parametres('vif'), 4).duree;
  const doux = simulerRessort({ position: 0, vitesse: 0 }, 100, parametres('doux'), 4).duree;
  assert.ok(vif < doux, `${vif} < ${doux}`);
});

test('3. decisionAuRelachement', () => {
  const d = (deplacement, vitesse) => decisionAuRelachement({ deplacement, vitesse, hauteur: 700, seuilDistance: 0.3, seuilVitesse: 0.5 });
  assert.equal(d(203, 0.4), 'revenir');
  assert.equal(d(211, 0.1), 'fermer');
  assert.equal(d(70, 0.6), 'fermer');
  assert.equal(d(70, -0.6), 'revenir');
  assert.equal(d(-20, 0.6), 'revenir');
  assert.equal(d(0, 0), 'revenir');
});

test('4. peutTirerLaFiche', () => {
  for (const surPoignee of [false, true]) for (const defilementEnHaut of [false, true]) for (const versLeBas of [false, true]) {
    assert.equal(peutTirerLaFiche({ surPoignee, defilementEnHaut, versLeBas }), versLeBas && (surPoignee || defilementEnHaut));
  }
});

test('5. preparerSequence', () => {
  const etape = (debut, duree, images = [{ opacity: 0 }, { opacity: 1 }]) => ({ debut, duree, images });
  const options = { maximum: 2500, seuilPassable: 400 };
  const r = preparerSequence([etape(0, 400), etape(300, 420), etape(650, 420)], options);
  assert.deepEqual({ ...r }, { dureeTotale: 1070, passable: true });
  assert.ok(Object.isFrozen(r));
  assert.equal(preparerSequence([etape(0, 300)], options).passable, false);
  assert.equal(preparerSequence([etape(0, 400)], options).passable, false);
  assert.deepEqual({ ...preparerSequence([], options) }, { dureeTotale: 0, passable: false });
  assert.throws(() => preparerSequence([etape(0, 100, [{ width: 1 }])], options), { code: 'sequence_mal_formee' });
  assert.throws(() => preparerSequence([etape(-1, 100)], options), { code: 'sequence_mal_formee' });
  assert.throws(() => preparerSequence('x', options), { code: 'sequence_mal_formee' });
  assert.throws(() => preparerSequence([etape(0, 2600)], options), { code: 'sequence_trop_longue' });
  assert.doesNotThrow(() => preparerSequence([etape(0, 100, [{ transform: 'none', offset: 0, easing: 'linear' }])], options));
});

test('6. pile du Retour', () => {
  const faire = () => {
    const j = { empiler: 0, reculer: 0, retours: null };
    const pile = creerPileDeRetour({ empiler: () => { j.empiler += 1; }, reculer: () => { j.reculer += 1; }, ecouter: (fn) => { j.retours = fn; } });
    return { j, pile };
  };
  // deux entrées, un retour : seul le haut ferme, avec parRetour
  let { j, pile } = faire();
  const appels = [];
  pile.ajouter((o) => { appels.push(['a', o]); });
  pile.ajouter((o) => { appels.push(['b', o]); });
  assert.equal(j.empiler, 2);
  assert.equal(pile.nombre(), 2);
  j.retours();
  assert.deepEqual(appels, [['b', { parRetour: true }]]);
  assert.equal(pile.nombre(), 1);
  // retirer() du haut : reculer, et le retour provoqué n'appelle rien
  ({ j, pile } = faire());
  let n = 0;
  const retirer = pile.ajouter(() => { n += 1; });
  retirer();
  assert.equal(j.reculer, 1);
  j.retours();
  assert.equal(n, 0);
  retirer(); // deux fois : sans effet
  assert.equal(j.reculer, 1);
  // « garder » : entrée remise, empiler rappelé
  ({ j, pile } = faire());
  let garde = 0;
  pile.ajouter(() => { garde += 1; return 'garder'; });
  j.retours();
  assert.equal(garde, 1);
  assert.equal(j.empiler, 2);
  assert.equal(pile.nombre(), 1);
  j.retours();
  assert.equal(garde, 2);
  // retirer() d'une entrée du bas : pas de reculer, le retour qui la vise est ignoré
  ({ j, pile } = faire());
  const sorties = [];
  const retirerBas = pile.ajouter(() => sorties.push('bas'));
  pile.ajouter(() => sorties.push('haut'));
  retirerBas();
  assert.equal(j.reculer, 0);
  j.retours();
  j.retours();
  assert.deepEqual(sorties, ['haut']);
  // pile vide : rien
  ({ j, pile } = faire());
  assert.doesNotThrow(() => j.retours());
  assert.equal(pile.nombre(), 0);
});

// Navigateur simulé : le recul arrive plus tard, et un cran posé avant son arrivée est perdu avec lui (observé dans Chromium).
test('6 bis. un écran en remplace un autre : aucun cran perdu', () => {
  const faire = () => {
    const nav = { position: 0, cible: null, poses: 0, retours: null };
    const pile = creerPileDeRetour({
      empiler: () => { nav.position += 1; nav.poses += 1; },
      reculer: () => { nav.cible = nav.position - 1; },
      ecouter: (fn) => { nav.retours = fn; },
    });
    const arriver = () => {
      while (nav.cible !== null) {
        nav.position = nav.cible;
        nav.cible = null;
        nav.retours();
      }
    };
    const retourDeLInterne = () => { nav.position -= 1; nav.retours(); arriver(); };
    return { nav, pile, arriver, retourDeLInterne };
  };
  // jeu → re-test → écran de fin, puis « Continuer » : on est revenu au départ, pas avant
  let { nav, pile, arriver, retourDeLInterne } = faire();
  let retirer = pile.ajouter(() => {});
  for (let i = 0; i < 2; i += 1) {
    retirer();
    retirer = pile.ajouter(() => {});
    arriver();
    assert.equal(nav.position, 1);
    assert.equal(pile.nombre(), 1);
  }
  retirer();
  arriver();
  assert.equal(nav.position, 0);
  // même remplacement, puis Retour : l'écran se ferme, une seule fois
  ({ nav, pile, arriver, retourDeLInterne } = faire());
  let fermetures = 0;
  pile.ajouter(() => {})();
  pile.ajouter(() => { fermetures += 1; });
  arriver();
  retourDeLInterne();
  assert.equal(fermetures, 1);
  assert.equal(nav.position, 0);
  // ouvert puis fermé avant l'arrivée du recul : ni cran posé, ni recul de trop
  ({ nav, pile, arriver, retourDeLInterne } = faire());
  pile.ajouter(() => {})();
  pile.ajouter(() => {})();
  arriver();
  assert.equal(nav.position, 0);
  assert.equal(nav.poses, 1);
  // Retour sur un cran resté d'avant un rechargement : pile vide, rien n'est reposé
  ({ nav, pile, arriver, retourDeLInterne } = faire());
  nav.position = 2;
  retourDeLInterne();
  assert.equal(nav.poses, 0);
  assert.equal(nav.position, 1);
  pile.ajouter(() => {});
  assert.equal(nav.position, 2);
});
