// Écran de fin d'un niveau ou d'un boss (lot-207.md § 6.6) : scotch, boîte où la colonie pousse, étoiles, score, bilan, boutons et lien vers la revue.
// Il ne calcule rien : tout vient du modèle (`modeleDeLaFin`). Les dépendances sont remplaçables pour les tests.

import { lireLaSource } from '../../carte/source.js';
import { creerTrio } from '../../design/etoiles.js';
import { creerIcone } from '../../design/icones.js';
import { creerMedaillon } from '../../design/medaillon.js';
import { lireDuree, lireJeton, lireLongueur } from '../../design/mouvement.js';
import { creerObjet } from '../../design/objets.js';
import { creerScotch } from '../../design/scotch.js';
import { jouerSequence } from '../../design/sequence.js';
import { poserMilieu } from '../../design/milieux.js';
import { ouvrirEcranEnfant } from '../../navigation/routeur.js';
import { demarrerJeu } from '../ecran/lancement.js';
import { enregistrerEcranDeFin } from './invitation-fin.js';
import {
  creerActionsDeFin, etapesDeLaFin, JETONS_DE_LA_SEQUENCE, libelleDuTrio, modeleDeLaFin, modeleDeLaRevue, TEXTES_DE_LA_FIN,
} from './regles-fin.js';
import { ouvrirLaRevue } from './revue.js';

// Tracé de l'arc de strie, en unités d'un carré de 100 × 100 de la boîte (§ 6.6, proposé) ; c'est une donnée de dessin, pas une valeur de style.
const TRACE_DE_LA_STRIE = 'M 20 66 C 30 50, 44 74, 56 56';
const NS = 'http://www.w3.org/2000/svg';

const POSITIONS_DU_TRIO = Object.freeze({ gauche: 0, milieu: 1, droite: 2 });

function noeud(nom, classe, parent, contenu) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (parent) parent.append(e);
  if (contenu !== undefined) e.textContent = contenu;
  return e;
}

function dessinerLaStrie(parent) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('fin-strie');
  const trace = document.createElementNS(NS, 'path');
  trace.setAttribute('d', TRACE_DE_LA_STRIE);
  trace.setAttribute('fill', 'none');
  trace.setAttribute('stroke-linecap', 'round');
  trace.classList.add('fin-strie-trace');
  svg.append(trace);
  parent.append(svg);
}

// La boîte : le médaillon du lot 203 (bord de plastique, gélose), l'arc de strie, et au bout la colonie (au boss : le bouclier).
function creerLaBoite(modele) {
  const boite = noeud('div', 'fin-boite');
  const medaillon = creerMedaillon({ cas: modele.boss ? 'boss-ouvert' : 'colonie', milieu: modele.milieu, aspect: modele.aspect });
  medaillon.element.classList.add('fin-medaillon');
  boite.append(medaillon.element);
  const strie = noeud('span', 'fin-strie-cadre');
  dessinerLaStrie(strie);
  medaillon.element.insertBefore(strie, medaillon.centre);
  return { boite, colonie: medaillon.centre };
}

// Le trio : les étoiles vides sont là dès le début, les pleines sont un second trio posé dessus, qui apparaît étoile par étoile.
function creerLeTrio(modele) {
  const cadre = noeud('div', 'fin-trio');
  const libelle = libelleDuTrio(modele.etoiles);
  const fond = creerTrio({ nombre: 0, variante: 'fin', libelle });
  const pleines = creerTrio({ nombre: modele.etoiles, variante: 'fin' });
  pleines.removeAttribute('role');
  pleines.setAttribute('aria-hidden', 'true');
  pleines.classList.add('fin-trio-pleines');
  const colonnes = [...pleines.children];
  const attribuees = { gauche: false, milieu: false, droite: false };
  // creerTrio range [gauche, milieu, droite] : 1re, 3e et 2e étoile ; une étoile non gagnée reste invisible sur ce second trio.
  Object.entries(POSITIONS_DU_TRIO).forEach(([place, i]) => {
    const rang = place === 'gauche' ? 1 : place === 'droite' ? 2 : 3;
    attribuees[place] = modele.etoiles >= rang;
    if (!attribuees[place]) colonnes[i].classList.add('fin-etoile-absente');
  });
  cadre.append(fond, pleines);
  return {
    cadre,
    etoiles: { gauche: colonnes[0], milieu: colonnes[1], droite: colonnes[2] },
  };
}

function lireLesDurees() {
  const valeurs = {};
  for (const jeton of JETONS_DE_LA_SEQUENCE) {
    valeurs[jeton] = jeton.endsWith('echelle-depart') || jeton.endsWith('echelle-rebond') ? Number(lireJeton(jeton)) : jeton === '--fin-deplacement-score' ? lireLongueur(jeton) : lireDuree(jeton);
  }
  return valeurs;
}

const dependancesReelles = () => ({
  lireLaSource,
  jouerSequence,
  lancer: (demande) => demarrerJeu().lancer(demande),
  ouvrirEcranEnfant,
  ouvrirLaRevue,
});

// → { fermer() } ; `liberer` n'est appelé qu'une fois, en quittant l'écran de fin (Continuer, Retour ou Rejouer).
export function ouvrirEcranDeFin({ fin, etat, contexte = {}, bilan = null, deblocage = null, liberer = () => {}, source, dependances = {} }) {
  const d = { ...dependancesReelles(), ...dependances };
  const laSource = source === undefined ? d.lireLaSource() : source;
  const modele = modeleDeLaFin({ fin, etat, contexte, source: laSource, bilan, deblocage });
  if (modele === null) throw new Error('fin_absente');

  // --- Mise en page ---

  const racine = noeud('div', 'ecran-fin paillasse-claire');
  if (modele.objet) {
    const objet = noeud('span', 'fin-objet', racine);
    objet.setAttribute('aria-hidden', 'true');
    objet.append(creerObjet(modele.objet));
  }
  const colonne = noeud('div', 'colonne-de-lecture fin-colonne', racine);
  colonne.tabIndex = -1;

  let scotch = null;
  if (modele.scotch !== '') {
    scotch = creerScotch({ texte: modele.scotch, angle: parseFloat(lireJeton('--angle-scotch-fiche')) });
    scotch.classList.add('fin-scotch');
    scotch.tabIndex = -1;
    colonne.append(scotch);
  }

  const { boite, colonie } = creerLaBoite(modele);
  colonne.append(boite);
  const trio = modele.etoiles === null ? null : creerLeTrio(modele);
  if (trio) colonne.append(trio.cadre);

  const bloc = noeud('div', 'fin-resultat', colonne);
  noeud('p', 'fin-score chiffres', bloc, modele.score);
  noeud('p', 'fin-detail', bloc, modele.detail);
  if (modele.reTest) noeud('p', 'fin-retest', bloc, modele.reTest);

  let blocDeblocage = null;
  if (modele.deblocage) {
    blocDeblocage = noeud('div', 'fin-deblocage', colonne);
    blocDeblocage.append(creerScotch({ texte: modele.deblocage }));
  }

  const zoneDesActions = noeud('div', 'fin-actions', colonne);
  const continuer = noeud('button', 'bouton-principal fin-continuer', zoneDesActions);
  continuer.type = 'button';
  continuer.append(creerIcone('fleche', 18), document.createTextNode(TEXTES_DE_LA_FIN.continuer));
  const rejouer = noeud('button', 'bouton-secondaire fin-rejouer', zoneDesActions, TEXTES_DE_LA_FIN.rejouer);
  rejouer.type = 'button';
  let revoir = null;
  if (modele.revue) {
    revoir = noeud('button', 'lien-action fin-revoir', colonne, TEXTES_DE_LA_FIN.revoir);
    revoir.type = 'button';
  }

  // --- Invitation à installer : servie quand la séquence est finie (§ 6.8) ---

  const service = enregistrerEcranDeFin();
  let revueOuverte = null;

  // --- Écran ---

  let ecran = null;
  const actions = creerActionsDeFin({ liberer, lancer: d.lancer, contexte, fermerEcran: () => ecran.fermer(), service });
  ecran = d.ouvrirEcranEnfant({ libelle: modele.libelle, contenu: racine, surRetour: actions.retour, sansEntree: true });
  ecran.element.classList.add('ecran-de-fin');

  continuer.addEventListener('click', actions.continuer);
  rejouer.addEventListener('click', actions.rejouer);

  if (revoir) {
    revoir.addEventListener('click', () => {
      if (revueOuverte) return;
      const entrees = modeleDeLaRevue({ etat, index: laSource.index, resultats: fin.resultats });
      revueOuverte = d.ouvrirLaRevue({
        entrees,
        surFermeture: () => {
          revueOuverte = null;
          service.revueFermee();
        },
      });
      service.revueOuverte();
    });
  }

  // --- Séquence ---

  try {
    const sequence = d.jouerSequence(etapesDeLaFin(modele, {
      elements: { ecran: racine, colonie, etoiles: trio ? trio.etoiles : null, score: bloc, deblocage: blocDeblocage },
      valeurs: lireLesDurees(),
    }));
    sequence.termine.then(() => service.sequenceTerminee());
  } catch (erreur) {
    // Séquence trop longue ou mal formée : l'écran reste dans son état final, sans animation.
    console.error(erreur);
    service.sequenceTerminee();
  }

  (scotch ?? colonne).focus();

  return { element: ecran.element, fermer: actions.continuer, modele };
}
