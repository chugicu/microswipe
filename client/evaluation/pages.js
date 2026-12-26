// Pages du pré-test et du post-test (lot-313.md § 6.12) : des écrans enfants, l'un remplace l'autre d'un coup. Les actions arrivent par les paramètres.
import { TEXTES_DU_COMPTE } from '../compte/regles.js';
import { ouvrirEcranEnfant } from '../navigation/routeur.js';
import { TEXTES_DE_L_EVALUATION as T } from './regles.js';

function element(nom, classe, texte) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}

function bouton(classe, texte, surAppui) {
  const b = element('button', classe, texte);
  b.type = 'button';
  b.addEventListener('click', surAppui);
  return b;
}

export function creerPagesDeLEvaluation({ ouvrirEcran = ouvrirEcranEnfant } = {}) {
  let courante = null;

  // `surRetour` nul : le Retour ne ferme pas la page.
  function afficher({ titre = null, libelle = titre ?? T.titrePre, elements, surRetour = null }) {
    const racine = element('div', 'evaluation paillasse-claire');
    const bloc = element('div', 'colonne-de-lecture compte-bloc evaluation-bloc');
    let entete = null;
    if (titre !== null) {
      entete = element('h1', 'compte-titre', titre);
      entete.tabIndex = -1;
      bloc.append(entete);
    }
    bloc.append(...elements);
    racine.append(bloc);
    courante = ouvrirEcran({
      libelle,
      contenu: racine,
      sansEntree: true,
      surRetour: () => {
        // La page reste jusqu'à ce que l'action la ferme ou la remplace.
        surRetour?.();
        return 'garder';
      },
    });
    entete?.focus();
  }

  const texte = (contenu) => element('p', 'evaluation-texte', contenu);

  function attente(contenu) {
    const ligne = texte(contenu);
    ligne.setAttribute('role', 'status');
    afficher({ libelle: contenu, elements: [ligne] });
  }

  // « Plus tard » ou « Me déconnecter », selon que la page bloque.
  function liens(surPlusTard, surDeconnexion) {
    const bloc = element('div', 'compte-liens');
    if (surPlusTard) bloc.append(bouton('lien-action compte-lien', T.lienPlusTard, surPlusTard));
    if (surDeconnexion) bloc.append(bouton('lien-action compte-lien', TEXTES_DU_COMPTE.lienDeconnexion, surDeconnexion));
    return bloc;
  }

  return {
    chargement: () => attente(T.chargement),
    envoi: () => attente(T.envoi),

    introduction({ titre, lignes, bouton: libelle, surCommencer, surPlusTard, surDeconnexion }) {
      let parti = false;
      const principal = bouton('bouton-principal compte-bouton', libelle, () => {
        // Un double appui n'ouvre pas deux fois le test.
        if (parti) return;
        parti = true;
        surCommencer();
      });
      afficher({ titre, elements: [...lignes.map(texte), principal, liens(surPlusTard, surDeconnexion)], surRetour: surPlusTard });
    },

    erreur({ titre, texte: contenu, surReessayer, surPlusTard, surDeconnexion }) {
      const ligne = texte(contenu);
      ligne.setAttribute('role', 'status');
      const reessayer = bouton('bouton-secondaire compte-bouton', T.boutonReessayer, surReessayer);
      afficher({ titre, libelle: titre ?? contenu, elements: [ligne, reessayer, liens(surPlusTard, surDeconnexion)], surRetour: surPlusTard });
    },

    finDuPreTest({ surContinuer }) {
      afficher({
        titre: T.titreFinPre,
        elements: [texte(T.texteFinPre), bouton('bouton-principal compte-bouton', T.boutonFinPre, surContinuer)],
        surRetour: surContinuer,
      });
    },

    finDuPostTest({ scores, surContinuer }) {
      const liste = element('dl', 'evaluation-scores');
      for (const { libelle, score } of scores) {
        const ligne = element('div', 'evaluation-score');
        ligne.append(element('dt', null, libelle), element('dd', 'chiffres', score));
        liste.append(ligne);
      }
      afficher({
        titre: T.titreFinPost,
        elements: [liste, bouton('bouton-principal compte-bouton', T.boutonFinPost, surContinuer)],
        surRetour: surContinuer,
      });
    },

    fermer() {
      courante?.fermer();
      courante = null;
    },
  };
}
