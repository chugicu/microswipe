// Lancement d'une partie depuis la fiche (lot-204.md § 6.7) : seul endroit du client qui crée une partie, et seul fichier du jeu qui tire du hasard.
// Les dépendances sont remplaçables pour que les tests le fassent tourner sans page.

import { annoncer } from '../../design/annonce.js';
import { lireLaSource } from '../../carte/source.js';
import { definirGardeDeRechargement, propositionDeRechargement } from '../../contenu/rechargement.js';
import { definirLancementDuNiveau, fermerLaFiche } from '../../fiche/fiche-du-niveau.js';
import { TEXTES_DE_LA_FICHE } from '../../fiche/regles-fiche.js';
import { appliquerReponse } from '../moteur/conduite.js';
import { texte } from '../moteur/lecture.js';
import { creerPartie, genererIdPartie, optionsDuNiveau } from '../moteur/partie.js';
import { ouvrirEcranDeJeu } from './ecran-de-jeu.js';
import { registreDesMecaniques } from './mecaniques.js';
import { creerDerouleDeLaPartie, preparerNiveauPourLeJeu, TEXTES_DU_JEU } from './regles-ecran.js';
import '../swipe/swipe.js';
import '../qcu/qcu.js';
import '../qcm/qcm.js';
import '../tri/tri.js';

const OCTETS_D_IDENTIFIANT = 9;

const fournisseurParDefaut = ({ index, idPartie }) => optionsDuNiveau(index, idPartie);
let fournisseur = fournisseurParDefaut;

// Lots 208 et 213 : fn({ index, idNiveau, idPartie, niveauPrepare, aleatoire }) → options de creerPartie, ou lève. Un second appel remplace le premier.
export function definirFournisseurDOptions(fn) {
  if (typeof fn === 'function') fournisseur = fn;
}

function dependancesReelles() {
  return {
    lireLaSource,
    fermerLaFiche,
    annoncer,
    registre: registreDesMecaniques,
    fournisseurDOptions: () => fournisseur,
    ouvrirEcranDeJeu,
    octets: () => crypto.getRandomValues(new Uint8Array(OCTETS_D_IDENTIFIANT)),
    aleatoire: () => Math.random(),
    reprendreLeRechargement: () => propositionDeRechargement().reprendre(),
  };
}

export function creerLancement(dependances = {}) {
  const d = { ...dependancesReelles(), ...dependances };
  let enCours = false;

  const pasPret = (erreur) => {
    if (erreur) console.error(erreur);
    d.fermerLaFiche(() => d.annoncer(TEXTES_DU_JEU.niveauPasPret));
  };

  // Marque une partie en cours (garde du rechargement et du contenu) jusqu'à `liberer`.
  function marquerUnePartie() {
    enCours = true;
    let libere = false;
    return () => {
      if (libere) return;
      libere = true;
      enCours = false;
      d.reprendreLeRechargement();
    };
  }

  function ouvrirLaPartie({ etat, index, contexte, sansEntree = false, intercalaire = null }) {
    const liberer = marquerUnePartie();
    return d.ouvrirEcranDeJeu({
      deroule: creerDerouleDeLaPartie(etat, appliquerReponse),
      index,
      contexte,
      modeTest: etat.modeTest,
      correction: 'immediate',
      sansEntree,
      intercalaire,
      aleatoire: d.aleatoire,
      liberer,
    });
  }

  // Lot 313 : un déroulé qui n'est pas une partie (pré-test, post-test) ; `creerPartie` n'est pas appelé.
  function ouvrirUnDeroule({ deroule, index, contexte, correction, sansEntree, quitterVersLaFin, surFin }) {
    const liberer = marquerUnePartie();
    return d.ouvrirEcranDeJeu({ deroule, index, contexte, correction, sansEntree, quitterVersLaFin, surFin, aleatoire: d.aleatoire, liberer });
  }

  function lancer({ niveau, monde, type } = {}) {
    const source = d.lireLaSource();
    if (source === null) {
      d.fermerLaFiche();
      return;
    }
    let prep;
    try {
      prep = preparerNiveauPourLeJeu(source.index, niveau, d.registre());
    } catch (erreur) {
      pasPret(erreur);
      return;
    }
    if (prep.mecaniquesSansEcran.length > 0) {
      d.fermerLaFiche(() => d.annoncer(TEXTES_DE_LA_FICHE.jeuBientot));
      return;
    }
    if (!prep.niveauPrepare.jouable) {
      pasPret(null);
      return;
    }
    let etat;
    try {
      const idPartie = genererIdPartie(d.octets());
      const options = d.fournisseurDOptions()({ index: source.index, idNiveau: niveau, idPartie, niveauPrepare: prep.niveauPrepare, aleatoire: d.aleatoire });
      etat = creerPartie(prep.niveauPrepare, options);
    } catch (erreur) {
      pasPret(erreur);
      return;
    }
    const ligne = source.index.niveauxParId.get(texte(niveau));
    const contexte = { niveau, monde, type, titre: texte(ligne ? ligne.Titre : '') };
    d.fermerLaFiche(() => ouvrirLaPartie({ etat, index: source.index, contexte, sansEntree: true }), { immediat: true });
  }

  return { lancer, ouvrirLaPartie, ouvrirUnDeroule, partieEnCours: () => enCours };
}

let instance = null;

// Branche le jeu sur la fiche et sur la garde du rechargement. Un second appel ne fait rien.
export function demarrerJeu() {
  if (instance !== null) return instance;
  instance = creerLancement();
  definirLancementDuNiveau((demande) => instance.lancer(demande));
  definirGardeDeRechargement(() => !instance.partieEnCours());
  return instance;
}

// Pour le lot 209 (reprise) : ouvrir une partie déjà créée, et savoir si une partie est ouverte.
export function ouvrirLaPartie(arguments_) {
  return demarrerJeu().ouvrirLaPartie(arguments_);
}

// Lot 313 : ouvrir l'écran de jeu sur un autre déroulé qu'une partie.
export function ouvrirUnDeroule(arguments_) {
  return demarrerJeu().ouvrirUnDeroule(arguments_);
}

export function partieEnCours() {
  return instance !== null && instance.partieEnCours();
}
