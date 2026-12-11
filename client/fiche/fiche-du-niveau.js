// Branchement des fiches (lot 203 § 6.9) : au toucher d'un point de la carte, lit l'état de la source, ouvre la fiche et lui donne ses rappels.
// La fiche n'appelle jamais creerPartie : « Jouer » passe par le point de branchement du lancement (lot 204).
import { annoncer } from '../design/annonce.js';
import { ouvrirFiche } from '../design/fiche.js';
import { lireDuree, mouvementReduit } from '../design/mouvement.js';
import { definirActionDuNiveau, lireLaSource } from '../carte/source.js';
import { preparerNiveau } from '../jeu/moteur/niveau.js';
import { creerContenuDeFiche } from './dessin-fiche.js';
import { modeleDeLaFiche, TEXTES_DE_LA_FICHE } from './regles-fiche.js';
import './gestes-mimes.js';

let courante = null; // { fermer, apres: [] }
let demarree = false;

// Ferme la fiche ouverte (continuité comprise) ; `puis` s'exécute quand elle est retirée.
// Avec `immediat`, la fiche est retirée d'un coup, sans descente : le jeu qui suit prend la place sans laisser voir la carte.
export function fermerLaFiche(puis, { immediat = false } = {}) {
  if (!courante) {
    if (puis) puis();
    return;
  }
  if (puis) courante.apres.push(puis);
  if (immediat) courante.retirerSurLeChamp();
  else courante.fermer();
}

let lancement = ({ niveau, monde, type }) => {
  void niveau; void monde; void type;
  fermerLaFiche(() => annoncer(TEXTES_DE_LA_FICHE.jeuBientot));
};
let fichesEspeces = { disponible: () => false, ouvrir: () => {} };
let lienNuance = { libelle: '', disponible: () => false, ouvrir: () => {} };
let complement = () => null;

export function definirLancementDuNiveau(fn) {
  if (typeof fn === 'function') lancement = fn;
}

export function definirLienFichesEspeces({ disponible, ouvrir } = {}) {
  fichesEspeces = { disponible: typeof disponible === 'function' ? disponible : () => false, ouvrir: typeof ouvrir === 'function' ? ouvrir : () => {} };
}

// Lot 211 : lien « Revoir la nuance » ; par défaut masqué. Un second appel remplace le premier.
export function definirLienNuance({ libelle, disponible, ouvrir } = {}) {
  lienNuance = {
    libelle: typeof libelle === 'string' ? libelle : '',
    disponible: typeof disponible === 'function' ? disponible : () => false,
    ouvrir: typeof ouvrir === 'function' ? ouvrir : () => {},
  };
}

export function definirComplementDeFiche(fn) {
  if (typeof fn === 'function') complement = fn;
}

// L'objet du monde est masqué s'il recouvrirait un texte ou un bouton (mise en page compacte).
function ajusterLObjet(contenu) {
  const objet = contenu.querySelector('.fiche-objet');
  if (!objet) return;
  objet.hidden = false;
  const o = objet.getBoundingClientRect();
  const recouvre = [...contenu.querySelectorAll('h2, p, button, .fiche-regle, .conditions-cadre, .boss-enjeu, .boss-score, .fiche-trio')].some((e) => {
    if (e.closest('.fiche-cache')) return false;
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top;
  });
  objet.hidden = recouvre;
}

export function ouvrirFicheDuPoint({ niveau, monde, type, element } = {}) {
  let modele;
  let dessin;
  let source;
  try {
    source = lireLaSource();
    if (source === null) return;
    modele = modeleDeLaFiche({ etat: source.etat, index: source.index, idNiveau: niveau, preparer: (id) => preparerNiveau(source.index, id), apparence: source.apparence });
    if (modele === null) return;
    const rappels = {
      fermer: () => fermerLaFiche(),
      jouer: () => lancement({ niveau, monde, type: modele.type }),
      nuance: !modele.sombre && lienNuance.libelle !== '' && lienNuance.disponible(niveau) ? { libelle: lienNuance.libelle, ouvrir: () => lienNuance.ouvrir(niveau) } : null,
      fichesEspeces: !modele.sombre && fichesEspeces.disponible(niveau) ? () => fichesEspeces.ouvrir(niveau) : null,
      complement: () => complement({ modele, etat: source.etat, index: source.index, idNiveau: niveau, apparence: source.apparence }),
    };
    dessin = creerContenuDeFiche(modele, rappels);
  } catch (erreur) {
    console.error(erreur);
    return;
  }
  void type;
  let minuterie = null;
  let geste = null;
  let observateur = null;
  const etat = { apres: [] };
  const fiche = ouvrirFiche({
    libelle: modele.libelle,
    contenu: dessin.contenu,
    sombre: modele.sombre,
    continuite: { depuis: element, vers: () => dessin.centre, sinon: dessin.jouerApparition },
    surFermeture: () => {
      if (minuterie) clearTimeout(minuterie);
      if (geste) geste.arreter();
      if (observateur) observateur.disconnect();
      if (courante === etat) courante = null;
      etat.apres.forEach((f) => f());
    },
  });
  etat.fermer = fiche.fermer;
  etat.retirerSurLeChamp = fiche.retirerSurLeChamp;
  courante = etat;
  // Le geste mimé démarre quand la fiche a fini de monter ; en mouvement réduit il reste immobile.
  if (dessin.geste && !mouvementReduit()) {
    minuterie = setTimeout(() => { geste = dessin.geste.lancer(); }, lireDuree('--duree-longue'));
  }
  ajusterLObjet(dessin.contenu);
  observateur = new ResizeObserver(() => ajusterLObjet(dessin.contenu));
  observateur.observe(dessin.contenu);
}

// Un second appel ne fait rien.
export function demarrerFiche() {
  if (demarree) return;
  demarree = true;
  definirActionDuNiveau(ouvrirFicheDuPoint);
}
