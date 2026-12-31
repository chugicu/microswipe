// Synchroniseur du téléphone : mise en file des réponses et des signalements, envoi par paquets, renvois, base de l'ELO (lot-309.md § 6.4 à § 6.7). Stockage, réseau et horloge viennent des dépendances.
import {
  DELAI_MAX_REQUETE_MS, DELAI_SUITE_DE_CHAINE_S, PAQUETS_MAX_PAR_CHAINE, REFUS_GARDES, TAILLE_PAQUET,
} from './constantes.js';
import {
  calculerEstimation, choisirPaquet, decisionApresErreur, delaiDeRenvoi, filtrerEvenement, genererInstallation, interpreterReponse,
} from './logique.js';

const OCTETS_DE_L_INSTALLATION = 10;
const estReponse = (enregistrement) => enregistrement.type === 'reponse';

export function creerSynchroniseur(dependances) {
  const d = dependances;
  const { depot } = d;
  const evenements = new EventTarget();
  const emettre = (nom, detail) => evenements.dispatchEvent(detail === undefined ? new Event(nom) : new CustomEvent(nom, { detail }));

  // Réponses pas encore écrites : vide, sauf le temps d'une écriture ou quand le stockage est en panne.
  let enMemoire = [];
  let stockageEnPanne = false;
  // Les écritures passent l'une après l'autre : la file garde l'ordre joué même après un second essai.
  let ecritures = Promise.resolve();
  let envoiEnCours = null;
  let renvoi = null;
  let nbEchecs = 0;
  // Lot 310 : dû depuis une ouverture ou une connexion, jusqu'à une réponse réussie qui le portait ; un échec ou un envoi déjà en cours ne le perd pas.
  let etatCompletDu = false;
  let estimateur = (valeurDeBase) => valeurDeBase;

  function aLaSuite(travail) {
    const suite = ecritures.then(travail);
    ecritures = suite.catch(() => {});
    return suite;
  }

  const initialiser = () => depot.initialiserInstallation(() => genererInstallation(d.octetsAleatoires(OCTETS_DE_L_INSTALLATION)));

  function demarrer() {
    return aLaSuite(async () => {
      const rendu = await initialiser();
      await depot.ecrireMeta('blocage', null);
      return rendu;
    });
  }

  async function ecrireAvecSecondEssai(champs) {
    try {
      await depot.ajouterALaFile(champs);
    } catch {
      // L'installation manque si le stockage était déjà en panne au démarrage.
      await initialiser().catch(() => {});
      await depot.ajouterALaFile(champs);
    }
  }

  // À appeler dans `aLaSuite`. S'arrête au premier échec pour ne pas changer l'ordre.
  async function viderLaMemoire() {
    while (enMemoire.length > 0) {
      try {
        await ecrireAvecSecondEssai(enMemoire[0]);
      } catch (erreur) {
        if (!stockageEnPanne) console.error('Réponse non enregistrée :', erreur);
        stockageEnPanne = true;
        return;
      }
      enMemoire = enMemoire.slice(1);
    }
    stockageEnPanne = false;
  }

  // En mémoire d'abord, puis en base à la suite des écritures déjà demandées : réponses et signalements gardent leur ordre d'arrivée.
  async function ranger(champs) {
    await aLaSuite(() => {
      enMemoire.push(champs);
      return viderLaMemoire();
    });
    emettre('file-changee');
    return enMemoire.includes(champs) ? { misEnFile: false, raison: 'stockage_indisponible' } : { misEnFile: true };
  }

  async function mettreEnFile(evenement) {
    const raison = filtrerEvenement(evenement);
    if (raison !== null) return { misEnFile: false, raison };
    const compte = d.compteCourant();
    if (compte === null) return { misEnFile: false, raison: 'sans_compte' };
    const { modeTest, ...reponse } = evenement;
    return ranger({ ...reponse, compte, type: 'reponse', dateTelephone: d.maintenant(), versionContenu: d.versionContenuLocale() });
  }

  // Lot 311 : jamais appelée en mode test ni en jeu fictif (c'est l'appelant qui n'y montre aucun lien).
  async function mettreSignalementEnFile({ question, message, reponseProposee }) {
    const compte = d.compteCourant();
    if (compte === null) return { misEnFile: false, raison: 'sans_compte' };
    return ranger({ compte, type: 'signalement', question, message, reponseProposee });
  }

  function planifierLEnvoi(secondes) {
    if (renvoi !== null) d.annuler(renvoi);
    renvoi = d.planifier(() => {
      renvoi = null;
      return synchroniser();
    }, secondes);
  }

  function echec() {
    nbEchecs += 1;
    planifierLEnvoi(delaiDeRenvoi(nbEchecs));
    return { etat: 'echec' };
  }

  async function noterLesRefus(refus) {
    console.warn('Réponses refusées par le serveur :', refus);
    const avant = (await depot.lireMeta('refus')) ?? { total: 0, derniers: [] };
    await depot.ecrireMeta('refus', {
      total: avant.total + refus.length,
      derniers: [...avant.derniers, ...refus].slice(-REFUS_GARDES),
    });
  }

  // Un paquet : rend l'état final de l'envoi, ou `null` si la chaîne peut continuer.
  async function envoyerUnPaquet() {
    if (!d.estEnLigne()) return { etat: 'hors_ligne' };
    const idCompte = d.sessionCourante()?.idCompte ?? null;
    if (idCompte === null) return { etat: 'sans_session' };
    if ((await depot.lireMeta('blocage')) !== null) return { etat: 'bloque' };

    const paquet = choisirPaquet(await depot.lireTeteDeFile(idCompte, TAILLE_PAQUET));
    const vide = paquet.numeros.length === 0;
    const etatComplet = etatCompletDu;
    if (vide && !etatComplet) return { etat: 'vide' };
    const installation = vide ? await depot.lireMeta('installation') : paquet.installation;

    // Stockage encore jamais ouvert : un message sans installation serait refusé.
    if (installation === null) return { etat: 'vide' };

    // Le module d'appel lit la session au départ : si elle a changé pendant ces lectures, le paquet partirait sous un autre compte.
    if (d.sessionCourante()?.idCompte !== idCompte) return { etat: 'sans_session' };
    let reponse;
    try {
      const corps = { installation, elements: paquet.elements };
      if (etatComplet) corps.etatComplet = true;
      reponse = await d.appelerServeur('synchroniser', corps, { delaiMaxMs: DELAI_MAX_REQUETE_MS });
    } catch {
      return echec();
    }
    if (!reponse.ok) {
      const decision = decisionApresErreur(reponse.erreur);
      if (decision === 'renvoyer') return echec();
      if (decision === 'session') {
        d.signalerSessionInvalide();
        return { etat: 'sans_session' };
      }
      console.error('Synchronisation bloquée :', reponse.erreur);
      await depot.ecrireMeta('blocage', { erreur: reponse.erreur, date: d.maintenant() });
      return { etat: 'bloque' };
    }

    const { numerosASupprimer, refus, elo, versionContenu, progression, rencontres } = interpreterReponse(paquet, reponse);
    if (numerosASupprimer.length > 0) await depot.supprimerDeLaFile(numerosASupprimer);
    if (refus.length > 0) await noterLesRefus(refus);
    if (elo !== null) {
      await depot.ecrireMeta(`elo:${idCompte}`, {
        valeur: elo.valeur, provisoire: elo.provisoire, reponsesComptees: elo.reponsesComptees ?? null, recuLe: reponse.recuLe,
      });
    }
    if (versionContenu > d.versionContenuLocale()) d.demanderRechargementDuContenu();
    // Rien de confirmé : continuer renverrait le même paquet en boucle.
    if (!vide && numerosASupprimer.length === 0) return echec();
    nbEchecs = 0;
    if (renvoi !== null) d.annuler(renvoi);
    renvoi = null;
    if (etatComplet) etatCompletDu = false;
    emettre('file-changee');
    emettre('sync-terminee', { compte: idCompte, progression, rencontres });
    return vide ? { etat: 'ok' } : null;
  }

  async function envoyerLaFile() {
    try {
      for (let partis = 0; partis < PAQUETS_MAX_PAR_CHAINE; partis += 1) {
        if (enMemoire.length > 0) {
          await aLaSuite(viderLaMemoire);
          emettre('file-changee');
        }
        await ecritures;
        const fini = await envoyerUnPaquet();
        if (fini !== null) return fini.etat === 'vide' && partis > 0 ? { etat: 'ok' } : fini;
      }
      const idCompte = d.sessionCourante()?.idCompte ?? null;
      if (idCompte !== null && (await depot.lireTeteDeFile(idCompte, 1)).length > 0) planifierLEnvoi(DELAI_SUITE_DE_CHAINE_S);
      return { etat: 'ok' };
    } catch (erreur) {
      // Stockage en échec : la file est au pire renvoyée, le serveur écarte les doublons.
      console.error('Synchronisation interrompue :', erreur);
      return echec();
    }
  }

  function synchroniser({ memeSiVide = false } = {}) {
    if (memeSiVide) etatCompletDu = true;
    if (envoiEnCours === null) {
      envoiEnCours = Promise.resolve(d.avecVerrouOnglets(() => envoyerLaFile())).finally(() => {
        envoiEnCours = null;
      });
    }
    return envoiEnCours;
  }

  function etatDeLaFile() {
    return aLaSuite(async () => {
      const compte = d.compteCourant();
      const gardees = enMemoire.filter((champs) => champs.compte === compte && estReponse(champs)).length;
      let enBase = 0;
      try {
        if (compte !== null) enBase = await depot.compterFile(compte);
      } catch {
        // stockage illisible : seules les réponses en mémoire sont connues
      }
      return { enAttente: enBase + gardees, stockageEnPanne };
    });
  }

  async function lireElo() {
    const compte = d.compteCourant();
    if (compte === null) return null;
    return calculerEstimation(await depot.lireMeta(`elo:${compte}`), (await depot.lireFile(compte)).filter(estReponse), estimateur);
  }

  return {
    demarrer,
    mettreEnFile,
    mettreSignalementEnFile,
    synchroniser,
    etatDeLaFile,
    lireElo,
    definirEstimateur: (fn) => {
      estimateur = fn;
    },
    evenements,
  };
}
