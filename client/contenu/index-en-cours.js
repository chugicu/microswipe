// Index du paquet « internes » en cours (lot 202 § 6.3) : seul endroit du client qui appelle indexerPaquet sur le paquet en cours ; la carte et les lots 208, 213 et 402 le lisent ici.
import { indexerPaquet } from '../jeu/moteur/lecture.js';

export const evenementsDeLIndex = new EventTarget();

let fournies = null; // dépendances de test, ou null
let abonne = null; // le contenu auquel on est abonné
let paquetMemorise = null;
let indexMemorise = null;
let demarre = false;

// contenuDuJeu (lot 107) est chargé à la demande : son module touche la page, et celui-ci doit rester importable sous Node.
let fournisseur = () => null;
const contenu = () => (fournies && fournies.contenu) || fournisseur();

// Les paquets rendus par lirePaquet sont gelés : même objet = même contenu, donc même index.
function lireLePaquet() {
  const source = contenu();
  if (!source) return null;
  try {
    return source.lirePaquet('internes') ?? null;
  } catch (erreur) {
    return null;
  }
}

function recalculer() {
  const paquet = lireLePaquet();
  if (paquet === paquetMemorise) return;
  paquetMemorise = paquet;
  indexMemorise = paquet === null ? null : indexerPaquet(paquet);
  evenementsDeLIndex.dispatchEvent(new Event('index-change'));
}

// Le contenu peut ne pas exister au démarrage : on s'abonne dès qu'il est là.
function abonner() {
  const source = contenu();
  if (!source || source === abonne || !source.evenements) return;
  abonne = source;
  source.evenements.addEventListener('contenu-change', recalculer);
}

export function demarrerIndexEnCours(dependances) {
  if (demarre) return;
  demarre = true;
  fournies = dependances ?? null;
  abonner();
  if (!fournies) {
    import('./demarrage.js').then((module) => {
      fournisseur = module.contenuDuJeu;
      abonner();
      recalculer();
    }).catch((erreur) => console.error(erreur));
  }
}

export function indexEnCours() {
  if (!demarre) return null;
  abonner();
  recalculer();
  return indexMemorise;
}

// Pour les tests : remet le module à zéro (jamais appelé par l'appli).
export function reinitialiserLIndexPourLesTests() {
  if (abonne && abonne.evenements) abonne.evenements.removeEventListener('contenu-change', recalculer);
  fournies = null;
  fournisseur = () => null;
  abonne = null;
  paquetMemorise = null;
  indexMemorise = null;
  demarre = false;
}
