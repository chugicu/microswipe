// Médaillon de la fiche (lot 203 § 6.4, design system § 9.15) : un rond au bord de plastique, une gélose (ou la paillasse sombre) et un centre visé par la continuité.
import { creerIcone } from './icones.js';
import { poserMilieu } from './milieux.js';
import { lireDuree, lireJeton, lireNombre, mouvementReduit } from './mouvement.js';

export const CAS_DE_MEDAILLON = Object.freeze(['colonie', 'jamais-joue', 'revelation', 'boss-ouvert', 'boss-verrouille']);

function noeud(classe, parent, nom = 'span') {
  const e = document.createElement(nom);
  e.className = classe;
  if (parent) parent.append(e);
  return e;
}

// Le centre d'une icône est un petit bloc de la taille de l'icône : c'est lui que la continuité vise.
function centreIcone(classe, nomIcone, taille, trait) {
  const centre = noeud(`medaillon-centre medaillon-icone ${classe}`);
  centre.style.setProperty('--taille-icone-medaillon', `${taille}px`);
  centre.append(creerIcone(nomIcone, taille, trait));
  return centre;
}

function creerCentre(cas, aspect) {
  switch (cas) {
    case 'colonie': return noeud(`medaillon-centre point-corps colonie colonie-${aspect ?? 'lisse'}`);
    case 'jamais-joue': return noeud('medaillon-centre point-corps verrou');
    case 'revelation': return centreIcone('medaillon-loupe', 'loupe', 36, 2.4);
    case 'boss-ouvert': return centreIcone('medaillon-bouclier', 'bouclier', 40, 2);
    default: return centreIcone('medaillon-cadenas', 'cadenas', 36, 2);
  }
}

// → { element, centre, jouerApparition() } ; `apparition` lance l'apparition à l'image suivante (le médaillon est alors dans la page).
export function creerMedaillon({ cas, milieu, aspect, apparition = false } = {}) {
  if (!CAS_DE_MEDAILLON.includes(cas)) {
    const e = new Error('medaillon_inconnu');
    e.code = 'medaillon_inconnu';
    throw e;
  }
  const boss = cas === 'boss-ouvert' || cas === 'boss-verrouille';
  const element = noeud(`medaillon medaillon-${cas}`, null, 'div');
  element.dataset.cas = cas;
  element.setAttribute('aria-hidden', 'true');
  noeud('medaillon-fond', element);
  const interieur = noeud(boss ? 'medaillon-interieur medaillon-interieur-boss' : 'medaillon-interieur gelose', element);
  if (!boss) poserMilieu(interieur, milieu);
  const centre = creerCentre(cas, aspect);
  element.append(centre);

  let animation = null;
  function jouerApparition() {
    if (animation) animation.cancel();
    if (mouvementReduit()) { animation = null; return; }
    animation = element.animate(
      [{ transform: `scale(${lireNombre('--echelle-apparition-medaillon')})` }, { transform: 'scale(1)' }],
      { duration: lireDuree('--duree-apparition-medaillon'), delay: lireDuree('--delai-apparition-medaillon'), easing: lireJeton('--courbe-rebond'), fill: 'backwards' },
    );
  }
  if (apparition) requestAnimationFrame(jouerApparition);
  return { element, centre, jouerApparition };
}
