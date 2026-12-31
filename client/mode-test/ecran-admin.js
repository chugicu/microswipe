// Écran Admin (lot 213 § 6.4 ; design system § 13.1) : l'entrée dans le mode test, « Recalcul de l'ELO » (lot 403), « Résultats des tests » (lot 314) et les blocs d'autres lots (317 : sauvegardes), ouvert depuis la ligne « Admin » de Profil, et l'icône de cette ligne.
// Les lots 315, 316 et 501 le complètent.
import { TEXTES_DU_RECALCUL } from '../admin/recalcul-elo/modele.js';
import { TEXTES_DE_L_EXPORT } from '../export/regles.js';
import { creerIcone } from '../design/icones.js';
import { creerLame } from '../design/lame.js';
import { lireLongueur } from '../design/mouvement.js';
import { TEXTES_DU_MODE_TEST } from './regles.js';

const NS = 'http://www.w3.org/2000/svg';
// Même taille que la croix de l'écran de jeu.
const TAILLE_ICONE_FERMER = 18;

// Clé de labo, trait 1,8 px comme les autres icônes de la navigation (choix de l'auteur du 11 décembre 2026 ; tracé « (proposé) », le lot 501 peut le remplacer).
export const TRACE_ICONE_ADMIN = '<circle cx="7.5" cy="12" r="4.3"/><circle cx="7.5" cy="12" r="1.5" opacity=".55"/><path d="M11.8 12H21M17 12v3.2M20 12v2.4"/>';

export function creerIconeAdmin(taille = lireLongueur('--taille-icone-onglet')) {
  const svg = document.createElementNS(NS, 'svg');
  for (const [cle, valeur] of Object.entries({
    viewBox: '0 0 24 24', width: taille, height: taille, fill: 'none', stroke: 'currentColor',
    'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false',
  })) svg.setAttribute(cle, String(valeur));
  svg.innerHTML = TRACE_ICONE_ADMIN;
  return svg;
}

// Message affiché pour chaque code de rejet de entrer() ; un code inconnu prend celui du paquet.
export function messageDuRefus(code) {
  return code === 'droit_refuse' ? TEXTES_DU_MODE_TEST.droitRefuse : TEXTES_DU_MODE_TEST.paquetIndisponible;
}

// entrer() → promesse ; rejet portant `code`. La réussite est traitée par l'appelant (la carte du mode test s'affiche).
// `surFermer` (facultatif) : l'écran, ouvert par-dessus Profil, n'a pas de barre ; un bouton « Fermer » en haut, comme celui de l'écran de jeu.
// Chaque entrée dépend de son droit : `entrer` et `surRecalcul` nuls sans le droit « contenu », `surResultats` nul sans le droit « résultats ».
// `blocs` : fonctions qui rendent chacune un élément, posées en fin de colonne : un bloc qui arrive après sa réponse ne déplace rien au-dessus de lui.
export function creerEcranAdmin({ entrer = null, surFermer = null, surRecalcul = null, surResultats = null, blocs = [] }) {
  return (conteneur) => {
    if (typeof surFermer === 'function') {
      const barre = document.createElement('div');
      barre.className = 'ecran-admin-barre';
      const fermer = document.createElement('button');
      fermer.type = 'button';
      fermer.className = 'bouton-icone';
      fermer.setAttribute('aria-label', TEXTES_DU_MODE_TEST.fermer);
      fermer.append(creerIcone('fermer', TAILLE_ICONE_FERMER));
      fermer.addEventListener('click', () => surFermer());
      barre.append(fermer);
      conteneur.append(barre);
    }
    const colonne = document.createElement('div');
    colonne.className = 'colonne-de-lecture ecran-admin';
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'bouton-principal';
    bouton.textContent = TEXTES_DU_MODE_TEST.boutonEntrer;
    const encadre = document.createElement('p');
    encadre.className = 'encadre-erreur';
    encadre.setAttribute('role', 'alert');
    encadre.hidden = true;
    bouton.addEventListener('click', () => {
      if (bouton.disabled) return;
      bouton.disabled = true;
      encadre.hidden = true;
      Promise.resolve()
        .then(() => entrer())
        .catch((erreur) => {
          encadre.textContent = messageDuRefus(erreur?.code);
          encadre.hidden = false;
        })
        .finally(() => { bouton.disabled = false; });
    });
    if (typeof entrer === 'function') colonne.append(bouton, encadre);
    if (typeof surRecalcul === 'function') {
      const lame = creerLame({ icone: 'elo', texte: TEXTES_DU_RECALCUL.titre, surAppui: surRecalcul });
      lame.dataset.entree = 'recalcul-elo';
      colonne.append(lame);
    }
    if (typeof surResultats === 'function') {
      const lame = creerLame({ icone: 'partager', texte: TEXTES_DE_L_EXPORT.entreeAdmin, surAppui: surResultats });
      lame.dataset.entree = 'resultats';
      colonne.append(lame);
    }
    for (const bloc of blocs) colonne.append(bloc());
    conteneur.append(colonne);
  };
}
