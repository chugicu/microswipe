// Suivi du bestiaire (lot-210.md § 6.9) : écoute les réponses du jeu, garde en mémoire et dans le dépôt les espèces rencontrées et les niveaux joués. Aucun accès à la page.
import { indexEnCours } from '../contenu/index-en-cours.js';
import { emetteurDuJeu } from '../jeu/moteur/evenements.js';
import { texte } from '../jeu/moteur/lecture.js';
import { compteCourant } from '../compte/session.js';
import { ajouterNiveauJoue, especesDeLaQuestion, familleEstConnue, fusionnerRencontre, lireConfigurationDuBestiaire, MODES_DU_BESTIAIRE } from './regles.js';

export function creerBestiaire(dependances = {}) {
  const d = {
    emetteur: emetteurDuJeu,
    compteCourant,
    lireIndex: indexEnCours,
    maintenant: () => new Date().toISOString(),
    ...dependances,
  };
  const evenements = new EventTarget();
  let lignes = new Map(); // espèce → ligne
  let niveaux = [];

  const pret = (async () => {
    try {
      const compte = d.compteCourant();
      const [lues, ligneDesNiveaux] = await Promise.all([d.depot.lireDuCompte(compte), d.depot.lireNiveaux(compte)]);
      lignes = new Map(lues.map((l) => [l.espece, l]));
      niveaux = ligneDesNiveaux && Array.isArray(ligneDesNiveaux.niveaux) ? [...ligneDesNiveaux.niveaux] : [];
    } catch (erreur) {
      console.error(erreur);
      lignes = new Map();
      niveaux = [];
    }
  })();

  // Écritures en file, chacune essayée deux fois ; un échec ne remonte jamais vers le jeu (la mémoire reste juste).
  async function essayerDeux(action) {
    try {
      await action();
    } catch {
      try {
        await action();
      } catch (erreur) {
        console.error(erreur);
      }
    }
  }
  let file = pret;
  const enfiler = (action) => {
    file = file.then(() => essayerDeux(action));
  };

  function lireConfiguration() {
    const index = d.lireIndex();
    const config = index ? lireConfigurationDuBestiaire(index.reglages) : null;
    return index && config ? { index, config } : null;
  }

  // Ajoute des rencontres : le niveau rejoint les niveaux joués même si la question ne donne aucune espèce. Rend le nombre de lignes changées.
  function noterLesRencontres(paires, { index, config }) {
    const compte = d.compteCourant();
    const niveauxAvant = niveaux;
    const especesChangees = new Set();
    lignes = new Map(lignes);
    for (const { question, niveau } of paires) {
      if (niveau !== '') niveaux = ajouterNiveauJoue(niveaux, niveau);
      for (const { espece, rang } of especesDeLaQuestion({ idQuestion: question, index, config })) {
        const avant = lignes.get(espece) ?? null;
        const apres = fusionnerRencontre({ ligne: avant, compte, espece, rencontre: { question, niveau, rang }, rencontreeLe: avant ? undefined : d.maintenant() });
        if (apres === avant) continue;
        lignes.set(espece, apres);
        especesChangees.add(espece);
      }
    }
    const ecritures = [];
    if (niveaux !== niveauxAvant) {
      const ligne = { compte, niveaux: [...niveaux] };
      ecritures.push(() => d.depot.ecrireNiveaux(ligne));
    }
    for (const espece of especesChangees) {
      const ligne = lignes.get(espece);
      ecritures.push(() => d.depot.ecrire(ligne));
    }
    if (ecritures.length > 0) evenements.dispatchEvent(new Event('bestiaire-change'));
    ecritures.forEach(enfiler);
    return ecritures.length;
  }

  function traiter(evenement) {
    if (evenement.modeTest === true || !MODES_DU_BESTIAIRE.includes(evenement.mode)) return;
    const configuration = lireConfiguration();
    if (configuration === null) {
      console.info('Bestiaire : réponse ignorée (aucun paquet ou aucune configuration).');
      return;
    }
    noterLesRencontres([{ question: texte(evenement.question), niveau: texte(evenement.niveau) }], configuration);
  }

  // Lot 310 : rencontres rendues par le serveur ; `null` tant qu'il n'y a ni paquet ni configuration.
  async function ajouterRencontres(paires) {
    await pret;
    const configuration = lireConfiguration();
    return configuration === null ? null : noterLesRencontres(paires, configuration);
  }

  // Une réponse reçue avant la première lecture attend, puis passe dans l'ordre d'arrivée.
  let suite = pret;
  const desabonner = d.emetteur.abonnerAuxReponses((evenement) => {
    suite = suite.then(() => {
      try {
        traiter(evenement);
      } catch (erreur) {
        console.error(erreur);
      }
    });
  });

  function familleConnue(cle) {
    const configuration = lireConfiguration();
    return configuration !== null && familleEstConnue({ famille: cle, debloquees: lignes, niveauxJoues: niveaux, ...configuration });
  }

  return {
    pret,
    debloquees: () => lignes,
    rencontresDe: (espece) => lignes.get(espece)?.rencontres ?? [],
    niveauxJoues: () => [...niveaux],
    familleConnue,
    ajouterRencontres,
    evenements,
    // Pour les tests : promesse de la fin des traitements et des écritures déjà reçus.
    termine: () => suite.then(() => file),
    arreter: () => desabonner(),
  };
}
