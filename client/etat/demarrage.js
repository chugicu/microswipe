// État de l'interne reçu du serveur (lot-310.md § 6.8.5) : fusionné dans la progression et le bestiaire après chaque synchronisation, jamais pendant une partie ni pendant l'animation de la carte qui la suit.
import { demarrerBestiaire } from '../bestiaire/demarrage.js';
import { carteAuRepos, surCarteAuRepos } from '../carte/animations.js';
import { compteCourant } from '../compte/session.js';
import { origineDuContenu } from '../contenu/demarrage.js';
import { evenementsDeLIndex } from '../contenu/index-en-cours.js';
import { gardeDeRechargement, surLiberation } from '../contenu/rechargement.js';
import { demarrerProgression } from '../progression/demarrage.js';
import { demarrerSynchronisation } from '../sync/declencheurs.js';
import { decoderRencontres, doitAppliquer, lireLignesDuServeur } from './regles.js';

// Les trois démarrages rendent l'instance déjà créée par l'appli.
function dependancesReelles() {
  return {
    synchroniseur: demarrerSynchronisation(),
    progression: demarrerProgression(),
    bestiaire: demarrerBestiaire().bestiaire,
    origineDuContenu,
    compteCourant,
    peutAppliquer: () => gardeDeRechargement() && carteAuRepos(),
    surLiberation,
    surCarteAuRepos,
    ecouterIndex: (fn) => evenementsDeLIndex.addEventListener('index-change', fn),
  };
}

export function demarrerEtatDeLInterne(dependances = dependancesReelles()) {
  const d = dependances;
  // Jeu fictif : pas de synchroniseur, donc rien à recevoir.
  if (!d.synchroniseur) return { arreter() {} };

  let arrete = false;
  // Rien n'est stocké ici : une attente perdue à la fermeture revient du serveur à l'ouverture suivante.
  let compteEnAttente = null;
  let progressionEnAttente = null;
  let rencontresEnAttente = [];
  let file = Promise.resolve();

  const noter = (erreur) => console.error('État de l’interne non appliqué :', erreur?.code ?? erreur?.name ?? 'erreur');
  const signalerIgnorees = (nom, nombre) => {
    if (nombre > 0) console.warn(`État du serveur, ${nom} ignorées :`, nombre);
  };

  async function appliquer() {
    if (arrete || !d.peutAppliquer()) return;
    if (compteEnAttente !== d.compteCourant()) return;
    if (progressionEnAttente !== null) {
      const { lignes, ignorees } = lireLignesDuServeur(progressionEnAttente);
      progressionEnAttente = null;
      signalerIgnorees('lignes', ignorees);
      await d.progression.appliquerLignesDuServeur(lignes).catch(noter);
    }
    if (rencontresEnAttente.length > 0) {
      const prises = rencontresEnAttente;
      const { paires, ignorees } = decoderRencontres(prises);
      // `null` : pas encore de paquet de contenu ; elles attendent l'index suivant.
      if ((await d.bestiaire.ajouterRencontres(paires)) === null) return;
      const faites = new Set(prises);
      rencontresEnAttente = rencontresEnAttente.filter((r) => !faites.has(r));
      signalerIgnorees('rencontres', ignorees);
    }
  }

  // L'une après l'autre : deux réponses proches ne s'appliquent jamais en même temps.
  const essayer = () => {
    file = file.then(appliquer).catch(noter);
  };

  function recevoir(evenement) {
    const { compte = null, progression = null, rencontres = null } = evenement.detail ?? {};
    if (arrete || !doitAppliquer({ origine: d.origineDuContenu(), compteDuMessage: compte, compteCourant: d.compteCourant() })) return;
    if (compte !== compteEnAttente) {
      compteEnAttente = compte;
      progressionEnAttente = null;
      rencontresEnAttente = [];
    }
    if (progression !== null) progressionEnAttente = progression;
    if (rencontres !== null) rencontresEnAttente = [...new Set([...rencontresEnAttente, ...rencontres])];
    essayer();
  }

  d.synchroniseur.evenements.addEventListener('sync-terminee', recevoir);
  d.surLiberation(essayer);
  d.surCarteAuRepos(essayer);
  d.ecouterIndex(essayer);
  return {
    arreter() {
      arrete = true;
      d.synchroniseur.evenements.removeEventListener('sync-terminee', recevoir);
    },
  };
}
