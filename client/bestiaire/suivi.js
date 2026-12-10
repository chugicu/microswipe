// Suivi du bestiaire (lot-210.md § 6.9) : écoute les réponses du jeu, garde en mémoire et dans le dépôt les espèces rencontrées et les niveaux joués. Aucun accès à la page.
import { indexEnCours } from '../contenu/index-en-cours.js';
import { emetteurDuJeu } from '../jeu/moteur/evenements.js';
import { texte } from '../jeu/moteur/lecture.js';
import { COMPTE_LOCAL } from '../progression/suivi.js';
import { ajouterNiveauJoue, especesDeLaQuestion, familleEstConnue, fusionnerRencontre, lireConfigurationDuBestiaire, MODES_DU_BESTIAIRE } from './regles.js';

export function creerBestiaire(dependances = {}) {
  const d = {
    emetteur: emetteurDuJeu,
    compteCourant: () => COMPTE_LOCAL,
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

  function traiter(evenement) {
    if (evenement.modeTest === true || !MODES_DU_BESTIAIRE.includes(evenement.mode)) return;
    const index = d.lireIndex();
    const config = index ? lireConfigurationDuBestiaire(index.reglages) : null;
    if (!index || !config) {
      console.info('Bestiaire : réponse ignorée (aucun paquet ou aucune configuration).');
      return;
    }
    const compte = d.compteCourant();
    const idNiveau = texte(evenement.niveau);
    const idQuestion = texte(evenement.question);
    const ecritures = [];
    if (idNiveau !== '') {
      const apres = ajouterNiveauJoue(niveaux, idNiveau);
      if (apres !== niveaux) {
        niveaux = apres;
        const ligne = { compte, niveaux: [...apres] };
        ecritures.push(() => d.depot.ecrireNiveaux(ligne));
      }
    }
    for (const { espece, rang } of especesDeLaQuestion({ idQuestion, index, config })) {
      const avant = lignes.get(espece) ?? null;
      const apres = fusionnerRencontre({ ligne: avant, compte, espece, rencontre: { question: idQuestion, niveau: idNiveau, rang }, rencontreeLe: avant ? undefined : d.maintenant() });
      if (apres === avant) continue;
      lignes = new Map(lignes).set(espece, apres);
      ecritures.push(() => d.depot.ecrire(apres));
    }
    if (ecritures.length === 0) return;
    evenements.dispatchEvent(new Event('bestiaire-change'));
    ecritures.forEach(enfiler);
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
    const index = d.lireIndex();
    const config = index ? lireConfigurationDuBestiaire(index.reglages) : null;
    if (!index || !config) return false;
    return familleEstConnue({ famille: cle, debloquees: lignes, niveauxJoues: niveaux, index, config });
  }

  return {
    pret,
    debloquees: () => lignes,
    rencontresDe: (espece) => lignes.get(espece)?.rencontres ?? [],
    niveauxJoues: () => [...niveaux],
    familleConnue,
    evenements,
    // Pour les tests : promesse de la fin des traitements et des écritures déjà reçus.
    termine: () => suite.then(() => file),
    arreter: () => desabonner(),
  };
}
