// Signalement d'une erreur par l'interne (lot-311.md § 6.11 à § 6.13) : le lien du bandeau « Faux » et de la revue, le formulaire, la pause et l'envoi par la file. Rien n'est stocké ici.
import { compteCourant } from '../compte/session.js';
import { origineDuContenu } from '../contenu/demarrage.js';
import { annoncer } from '../design/annonce.js';
import { ouvrirFiche } from '../design/fiche.js';
import { definirLienDeSignalement } from '../jeu/ecran/ecran-de-jeu.js';
import { titreDeLaQuestion } from '../jeu/fin/regles-fin.js';
import { definirLienDeLaRevue } from '../jeu/fin/revue.js';
import { demarrerSynchronisation } from '../sync/declencheurs.js';
import { creerFormulaireDeSignalement } from './formulaire.js';
import { peutSignaler, registreDesSignales, TEXTES_DU_SIGNALEMENT } from './regles.js';

const AUCUN_LIEN = () => null;

// `demarrerSynchronisation` rend l'instance déjà créée par l'appli, ou `null` en jeu fictif.
function dependancesReelles() {
  return { synchroniseur: demarrerSynchronisation(), origineDuContenu, compteCourant, annoncer, ouvrirFiche };
}

const dependancesInternes = () => ({ registre: registreDesSignales, creerFormulaire: creerFormulaireDeSignalement });

export function creerSignalement(dependances) {
  const d = { ...dependancesInternes(), ...dependances };
  const T = TEXTES_DU_SIGNALEMENT;

  // Un code seulement : jamais ce que l'interne a écrit.
  const noter = (erreur) => console.error('Signalement :', erreur?.code ?? erreur?.name ?? 'erreur');
  // Ni attendu, ni bloquant : le jeu continue pendant que la file s'écrit et part.
  const lancer = (travail) => {
    try {
      Promise.resolve(travail()).catch(noter);
    } catch (erreur) {
      noter(erreur);
    }
  };

  const autorise = ({ etat, contexte }) => peutSignaler({
    modeTest: etat?.modeTest === true || contexte?.modeTest === true, origine: d.origineDuContenu(), compte: d.compteCourant(),
  });

  function creerLien({ partie, question, surToucher }) {
    const lien = document.createElement('button');
    lien.type = 'button';
    lien.className = 'lien-signaler';
    lien.setAttribute('data-hors-appui', '');
    const majDuLien = () => {
      const signalee = d.registre.estSignalee(partie, question);
      lien.textContent = signalee ? T.signale : T.lien;
      lien.disabled = signalee;
      if (signalee) lien.removeAttribute('aria-label');
      else lien.setAttribute('aria-label', T.lienLecteur);
    };
    majDuLien();
    lien.addEventListener('click', () => {
      if (!lien.disabled) surToucher();
    });
    return { lien, majDuLien };
  }

  function envoyer({ partie, question, saisie, majDuLien }) {
    lancer(() => d.synchroniseur.mettreSignalementEnFile({ question, ...saisie }));
    lancer(() => d.synchroniseur.synchroniser());
    d.registre.marquer(partie, question);
    majDuLien();
  }

  // Pendant la partie : le lien de la tête du bandeau « Faux ».
  function lienPour({ question, ligne, index, contexte, etat, pause }) {
    if (!autorise({ etat, contexte })) return null;
    const { partie } = etat;
    let ouverte = false;
    const { lien, majDuLien } = creerLien({
      partie,
      question: question.id,
      surToucher() {
        if (ouverte) return;
        ouverte = true;
        // Safari ne donne pas le focus à un bouton touché : sans cela, la fiche ne saurait pas où le rendre.
        lien.focus();
        pause.suspendre();
        const reprendre = () => {
          if (!ouverte) return;
          ouverte = false;
          pause.reprendre();
        };
        try {
          const rang = etat.questions.findIndex((q) => q.id === question.id) + 1;
          let fiche = null;
          const formulaire = d.creerFormulaire({
            titreQuestion: titreDeLaQuestion({ question, ligne, index, etat, rang }),
            surEnvoyer(saisie) {
              envoyer({ partie, question: question.id, saisie, majDuLien });
              fiche.fermer();
              d.annoncer(T.merci);
            },
            surAnnuler: () => fiche.fermer(),
          });
          fiche = d.ouvrirFiche({ libelle: T.titre, contenu: formulaire.element, surFermeture: reprendre });
          formulaire.focaliser();
        } catch (erreur) {
          noter(erreur);
          reprendre();
        }
      },
    });
    return lien;
  }

  // Dans la revue, déjà une fiche : le formulaire se déplie sous l'entrée, sans pause (la partie est finie).
  function lienDeLaRevue({ entree, etat, contexte, deplier }) {
    if (!autorise({ etat, contexte })) return null;
    const { partie } = etat;
    const question = entree.idQuestion;
    let formulaire = null;
    const { lien, majDuLien } = creerLien({
      partie,
      question,
      surToucher() {
        if (formulaire?.element.isConnected) {
          formulaire.focaliser();
          return;
        }
        let replier = () => {};
        formulaire = d.creerFormulaire({
          titreQuestion: entree.titre,
          surEnvoyer(saisie) {
            envoyer({ partie, question, saisie, majDuLien });
            replier();
            d.annoncer(T.merci);
          },
          surAnnuler() {
            replier();
            lien.focus();
          },
        });
        replier = deplier(formulaire.element);
        formulaire.focaliser();
      },
    });
    return lien;
  }

  return { lienPour, lienDeLaRevue };
}

export function demarrerSignalement(dependances = dependancesReelles()) {
  // Jeu fictif : pas de synchroniseur, donc rien à signaler.
  if (!dependances.synchroniseur) return { arreter() {} };
  const { lienPour, lienDeLaRevue } = creerSignalement(dependances);
  definirLienDeSignalement(lienPour);
  definirLienDeLaRevue(lienDeLaRevue);
  return {
    arreter() {
      definirLienDeSignalement(AUCUN_LIEN);
      definirLienDeLaRevue(AUCUN_LIEN);
    },
  };
}
