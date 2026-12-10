// Invitation à installer sur l'écran de fin (lot-207.md § 6.8) : le lot 208 la demande, l'écran de fin la sert dans une feuille une fois sa séquence finie.
// Rien n'est stocké ici : une demande vit le temps d'un écran de fin et s'oublie avec lui.

import { etatDeLInstallation, lancerInstallationNative } from '../../coquille/installation.js';
import { TEXTES_INSTALLATION } from '../../coquille/regles.js';
import { creerCarteInvitation } from '../../design/invitation.js';
import { ouvrirFiche } from '../../design/fiche.js';
import { evenementsDuJeu } from '../ecran/ecran-de-jeu.js';

const dependancesReelles = () => ({ etatDeLInstallation, lancerInstallationNative, creerCarteInvitation, ouvrirFiche });

// Un service par appli ; les tests en créent avec des doublures. `ecouter` branche l'oubli à l'ouverture d'une nouvelle partie.
export function creerServiceDInvitation(dependances = {}, { ecouter = null } = {}) {
  const d = { ...dependancesReelles(), ...dependances };
  let demande = false;
  let partieVue = null; // identifiant de la dernière partie ouverte (le re-test garde celui de la partie)
  let partieDeLaDemande = null;
  let ecranActuel = null; // { sequenceFinie, revueOuverte, actionOuverte, servie }

  function servir() {
    const ecran = ecranActuel;
    if (!ecran || ecran.servie) return;
    ecran.servie = true;
    demande = false;
    let etat;
    try {
      etat = d.etatDeLInstallation();
    } catch (erreur) {
      console.error(erreur);
      return;
    }
    if (etat.installee || etat.moyen === 'aucun') return;
    let feuille = null;
    const contenu = document.createElement('div');
    contenu.className = 'colonne-de-lecture invitation-fin';
    const fermer = () => { if (feuille) feuille.fermer(); };
    contenu.append(d.creerCarteInvitation({
      moyen: etat.moyen,
      surInstaller: () => Promise.resolve(d.lancerInstallationNative()).catch(() => {}).then(fermer),
      surPlusTard: fermer,
    }));
    feuille = d.ouvrirFiche({ libelle: TEXTES_INSTALLATION.titre, contenu });
  }

  function tenter() {
    if (demande && ecranActuel && ecranActuel.sequenceFinie && !ecranActuel.revueOuverte && !ecranActuel.actionOuverte) servir();
  }

  if (ecouter) {
    ecouter('partie-ouverte', (evenement) => {
      partieVue = evenement.detail.partie;
      if (demande && partieVue !== partieDeLaDemande) demande = false;
    });
  }

  return {
    // Appelée par le lot 208 ; ne lève jamais.
    demander() {
      try {
        demande = true;
        partieDeLaDemande = partieVue;
        tenter();
      } catch (erreur) {
        console.error(erreur);
      }
    },
    // Appelé à l'ouverture d'un écran de fin : rend ce qu'il faut pour le tenir au courant.
    enregistrerEcranDeFin() {
      const ecran = { sequenceFinie: false, revueOuverte: false, actionOuverte: false, servie: false };
      ecranActuel = ecran;
      return {
        sequenceTerminee() { ecran.sequenceFinie = true; if (ecranActuel === ecran) tenter(); },
        revueOuverte() { ecran.revueOuverte = true; },
        revueFermee() { ecran.revueOuverte = false; if (ecranActuel === ecran) tenter(); },
        // Lot 211 : la feuille ouverte par l'action de fin retient l'invitation comme la revue.
        actionOuverte() { ecran.actionOuverte = true; },
        actionFermee() { ecran.actionOuverte = false; if (ecranActuel === ecran) tenter(); },
        fermer() { if (ecranActuel === ecran) { ecranActuel = null; demande = false; } },
      };
    },
    demandeEnAttente: () => demande,
  };
}

const service = creerServiceDInvitation({}, { ecouter: (nom, fn) => evenementsDuJeu.addEventListener(nom, fn) });

export const demanderInvitation = () => service.demander();
export const enregistrerEcranDeFin = () => service.enregistrerEcranDeFin();
