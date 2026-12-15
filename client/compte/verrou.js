// Verrou par le téléphone (lot-303.md § 6.8) : quand verrouiller, garder déverrouillé, proposer le verrou. S'appuie uniquement sur unlock.js, copie exacte du fichier commun aux trois applis.
import {
  disableUnlock, enableUnlock, markOffered, needsUnlock, offerWanted, platformAvailable, touchUnlock, unlockEnabled, verifyUnlock,
} from './unlock.js';
import { TEXTES_DU_COMPTE } from './regles.js';

const INTERVALLE_DE_GARDE_MS = 60000;

// Tout ce qui touche la page ou le téléphone arrive par `d` (tests : doublures).
export function creerVerrou(dependances = {}) {
  const d = {
    session: null, // { compteCourant(), sessionCourante() }
    unlock: { disableUnlock, enableUnlock, markOffered, needsUnlock, offerWanted, platformAvailable, touchUnlock, unlockEnabled, verifyUnlock },
    ecran: null, // { afficherLeVerrou(), retirerLeVerrou() } fournis par ecrans.js
    ouvrirDialogue: null,
    annoncer: null,
    ...dependances,
  };
  let verrouAffiche = false;

  const requis = () => {
    const compte = d.session.compteCourant();
    return compte !== null && d.unlock.needsUnlock(compte);
  };

  function verifier() {
    if (verrouAffiche || !requis()) return false;
    verrouAffiche = true;
    d.ecran.afficherLeVerrou({
      tenter: tenter,
    });
    return true;
  }

  // Appelée par l'écran : tentative silencieuse puis bouton. Rend vrai quand le téléphone reconnaît son propriétaire.
  async function tenter() {
    const compte = d.session.compteCourant();
    if (compte === null) return false;
    const reussi = await d.unlock.verifyUnlock(compte);
    if (reussi) {
      verrouAffiche = false;
      d.ecran.retirerLeVerrou();
    }
    return reussi;
  }

  // « Garder déverrouillé » : repousse l'échéance, sauf pendant que le verrou est affiché et sauf sans session
  // (sinon le `pagehide` du rechargement qui suit la déconnexion réécrit `cr:unlockAt` juste après son effacement).
  function garder() {
    if (!verrouAffiche && d.session.sessionCourante()) d.unlock.touchUnlock();
  }

  function surVisibilite(etat) {
    if (etat === 'hidden') garder();
    else verifier();
  }

  async function proposer() {
    const courante = d.session.sessionCourante();
    if (!courante || !(await d.unlock.platformAvailable())) return false;
    const compte = courante.compte;
    if (!d.unlock.offerWanted(compte.id)) return false;
    d.unlock.markOffered(compte.id);
    d.ouvrirDialogue({
      titre: TEXTES_DU_COMPTE.titreProposition,
      texte: TEXTES_DU_COMPTE.texteProposition,
      action: { libelle: TEXTES_DU_COMPTE.boutonActiver, surAppui: () => activer() },
      secondaire: { libelle: TEXTES_DU_COMPTE.boutonPlusTard, surAppui: () => {} },
    });
    return true;
  }

  async function activer() {
    const courante = d.session.sessionCourante();
    if (!courante) return false;
    const { id, identifiant, prenom } = courante.compte;
    try {
      await d.unlock.enableUnlock({ id, username: identifiant, prenom }, 'MicroSwipe');
      d.annoncer(TEXTES_DU_COMPTE.verrouActive);
      return true;
    } catch {
      d.annoncer(TEXTES_DU_COMPTE.activationAnnulee);
      return false;
    }
  }

  function desactiver() {
    d.unlock.disableUnlock();
  }

  return {
    verifier,
    tenter,
    garder,
    surVisibilite,
    proposer,
    activer,
    desactiver,
    verrouAffiche: () => verrouAffiche,
    disponible: () => d.unlock.platformAvailable(),
    actif: () => {
      const compte = d.session.compteCourant();
      return compte !== null && d.unlock.unlockEnabled(compte);
    },
    INTERVALLE_DE_GARDE_MS,
  };
}
