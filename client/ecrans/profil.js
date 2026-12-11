// Écran Profil (design system § 10 bis ; spec du lot 106 § 6.11) : une colonne de lames, ordonnées ; la ligne d'installation s'y change en carte d'invitation.
import { creerLame } from '../design/lame.js';
import { creerCarteInvitation } from '../design/invitation.js';
import { ordonnerLignes, ligneDInstallation } from '../navigation/regles.js';

let lignes = [];
let colonne = null;
let invitationOuverte = false;
let dependances = null;
const ID_INSTALLATION = 'installation';

// `fabriquer(valeur)` (lot 213, facultatif) dessine la lame à la place de creerLame (la ligne « Admin » y pose son icône).
export function ajouterLigneProfil({ id, ordre, lire, fabriquer = null }) {
  lignes = ordonnerLignes([...lignes, { id, ordre, lire, fabriquer }]);
  rafraichirProfil();
}

export function rafraichirProfil() {
  if (!colonne) return;
  // Lot 215 : une lame d'action qui avait le focus le garde quand les lames sont recréées.
  const focus = colonne.contains(document.activeElement) ? document.activeElement.dataset?.ligne : undefined;
  const elements = [];
  for (const ligne of lignes) {
    if (ligne.id === ID_INSTALLATION && invitationOuverte) {
      elements.push(carteDInvitation());
      continue;
    }
    const valeur = ligne.lire();
    if (!valeur) continue;
    const lame = (ligne.fabriquer ?? creerLame)(valeur);
    lame.dataset.ligne = ligne.id;
    elements.push(lame);
  }
  colonne.replaceChildren(...elements);
  if (focus && focus !== ID_INSTALLATION) colonne.querySelector(`[data-ligne="${focus}"]`)?.focus();
}

function carteDInvitation() {
  const { moyen } = dependances.etatDeLInstallation();
  if (moyen !== 'bouton' && moyen !== 'consignes') {
    invitationOuverte = false;
    return document.createComment('invitation sans moyen');
  }
  return creerCarteInvitation({
    moyen,
    surInstaller: () => {
      dependances.lancerInstallationNative().finally(() => {
        invitationOuverte = false;
        rafraichirProfil();
      });
    },
    surPlusTard: () => {
      // Rien n'est enregistré : la ligne revient et reprend le focus.
      invitationOuverte = false;
      rafraichirProfil();
      const lame = colonne.querySelector(`[data-ligne="${ID_INSTALLATION}"]`);
      if (lame) lame.focus();
    },
  });
}

function ouvrirLInvitation() {
  invitationOuverte = true;
  rafraichirProfil();
  const titre = colonne.querySelector('.carte-invitation-titre');
  if (titre) titre.focus();
}

// Fabrique de l'écran ; `deps` : { etatDeLInstallation, lancerInstallationNative, evenementsDInstallation }.
export function creerEcranProfil(deps) {
  dependances = deps;
  if (!lignes.some((l) => l.id === ID_INSTALLATION)) {
    lignes = ordonnerLignes([...lignes, {
      id: ID_INSTALLATION,
      ordre: 10,
      lire: () => {
        const ligne = ligneDInstallation(dependances.etatDeLInstallation());
        return ligne && { ...ligne, surAppui: ouvrirLInvitation };
      },
    }]);
  }
  deps.evenementsDInstallation.addEventListener('installation-changee', () => rafraichirProfil());
  return function ecranProfil(conteneur) {
    colonne = document.createElement('div');
    colonne.className = 'colonne-lames colonne-de-lecture';
    conteneur.append(colonne);
    rafraichirProfil();
  };
}
