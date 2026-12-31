// Dialogue commun de l'appli (design system § 9.11, § 7.6) : tout dialogue passe par ouvrirDialogue ; un seul à la fois, les suivants font la queue.
import { preparerDialogue } from './regles-dialogue.js';
import { memoriserLeFocus, pieger } from './piege-focus.js';
import { pileDeRetour } from './retour.js';
import { lireDuree } from './mouvement.js';
import { signalerAuSon } from '../son/signal.js';

let compteur = 0;
let courant = null;
const file = [];

function ouvrirVraiment(entree, enchaine = false, focusHerite = null) {
  courant = entree;
  const { options, prepare } = entree;
  signalerAuSon('dialogue');
  const identifiant = `dialogue-${++compteur}`;
  // Enchaîné, le focus reviendra là où il était avant le premier dialogue.
  const rendreLeFocus = focusHerite ?? memoriserLeFocus();

  const voile = document.createElement('div');
  // Enchaîné : le voile du dialogue d'avant était encore là ; il ne refait pas de fondu (pas de flash).
  voile.className = enchaine ? 'dialogue-voile enchaine' : 'dialogue-voile';
  const dialogue = document.createElement('div');
  dialogue.className = 'dialogue paillasse-claire';
  dialogue.setAttribute('role', 'dialog');
  dialogue.setAttribute('aria-modal', 'true');
  dialogue.setAttribute('aria-labelledby', `${identifiant}-titre`);
  dialogue.setAttribute('aria-describedby', `${identifiant}-texte`);
  dialogue.tabIndex = -1;

  // Titre sur un scotch posé à cheval sur le bord haut (piste B) ; l'ombre est celle de l'enveloppe.
  const enveloppe = document.createElement('div');
  enveloppe.className = 'dialogue-titre-enveloppe';
  const titre = document.createElement('h2');
  titre.id = `${identifiant}-titre`;
  titre.className = 'dialogue-titre scotch';
  titre.textContent = prepare.titre;
  enveloppe.append(titre);
  const texte = document.createElement('p');
  texte.id = `${identifiant}-texte`;
  texte.className = 'dialogue-texte';
  texte.textContent = prepare.texte;

  // Sans bouton secondaire : Échap et Retour déclenchent l'action.
  const secondaire = options.sansSecondaire === true ? options.action : options.secondaire ?? { libelle: prepare.boutons[1].libelle, surAppui: () => {} };
  const boutons = document.createElement('div');
  boutons.className = 'dialogue-boutons';
  const faire = (source) => () => fermer(source.surAppui);
  const action = bouton(options.irreversible === true ? 'bouton-danger' : 'bouton-principal', prepare.boutons[0].libelle, faire(options.action));
  boutons.append(action);
  if (prepare.boutons.length > 1) boutons.append(bouton('bouton-secondaire', prepare.boutons[1].libelle, faire(secondaire)));
  dialogue.append(enveloppe, texte, boutons);
  voile.append(dialogue);

  let ferme = false;
  // Retour = le bouton secondaire, même quand l'action est irréversible (comme Échap).
  const retirerDuRetour = pileDeRetour().ajouter(() => fermer(secondaire.surAppui));
  function fermer(rappel) {
    if (ferme) return;
    ferme = true;
    retirerDuRetour();
    window.removeEventListener('keydown', surTouche, true);
    // Les rappels partent au début de la fermeture : elle ne bloque rien.
    // Un dialogue attend : seul la carte s'en va, le voile reste pour le suivant.
    const suivi = file.length > 0;
    if (suivi) voile.classList.add('enchaine');
    voile.classList.add('se-ferme');
    voile.style.pointerEvents = 'none';
    let fini = false;
    const terminer = () => {
      if (fini) return;
      fini = true;
      courant = null;
      if (suivi && file.length > 0) {
        suivant(true, rendreLeFocus); // le nouveau voile entre avant que l'ancien parte
        voile.remove();
      } else {
        voile.remove();
        rendreLeFocus();
        suivant();
      }
    };
    voile.addEventListener('animationend', terminer, { once: true });
    // Filet de sécurité si animationend ne vient pas : la durée du fondu, plus une marge.
    setTimeout(terminer, lireDuree(suivi ? '--duree-longue' : '--duree-moyenne') + 160);
    if (typeof rappel === 'function') rappel();
  }
  entree.fermer = () => fermer();

  function surTouche(evenement) {
    if (evenement.key === 'Escape') {
      evenement.preventDefault();
      evenement.stopImmediatePropagation();
      fermer(secondaire.surAppui);
    } else if (evenement.key === 'Tab') {
      // Une fiche ouverte dessous ne doit pas reprendre le focus.
      evenement.stopImmediatePropagation();
      pieger(dialogue, evenement);
    }
  }
  window.addEventListener('keydown', surTouche, true);

  voile.addEventListener('click', (evenement) => {
    if (evenement.target === voile && prepare.fermerSurVoile) fermer(secondaire.surAppui);
  });

  document.body.append(voile);
  dialogue.focus();
  entree.element = voile;
}

function bouton(classe, libelle, surClic) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = classe;
  b.textContent = libelle;
  b.addEventListener('click', surClic);
  return b;
}

function suivant(enchaine = false, focusHerite = null) {
  if (courant || file.length === 0) return;
  ouvrirVraiment(file.shift(), enchaine, focusHerite);
}

// Rend { element, fermer() } ; l'élément est celui du voile, ou null tant que le dialogue attend son tour.
export function ouvrirDialogue(options) {
  const prepare = preparerDialogue(options);
  const entree = { options, prepare, element: null, fermer: null };
  const retour = {
    get element() { return entree.element; },
    fermer() {
      if (entree.fermer) entree.fermer();
      else {
        const i = file.indexOf(entree);
        if (i >= 0) file.splice(i, 1);
      }
    },
  };
  file.push(entree);
  suivant();
  return retour;
}
