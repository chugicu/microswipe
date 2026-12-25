// Suivi de la progression (lot 208 § 6.8) : lignes en mémoire, écriture en arrière-plan, état de la carte, déblocage et demande d'invitation. Aucun accès à la page.
import { evenementsDeLIndex, indexEnCours } from '../contenu/index-en-cours.js';
import { etatDeLInstallation as etatDeLInstallationReel } from '../coquille/installation.js';
import { doitInviterApresPartie } from '../coquille/regles.js';
import { registreDesMecaniques } from '../jeu/ecran/mecaniques.js';
import { preparerNiveauPourLeJeu } from '../jeu/ecran/regles-ecran.js';
import { emetteurDuJeu } from '../jeu/moteur/evenements.js';
import { optionsDuNiveau } from '../jeu/moteur/partie.js';
import { creerErreurDeJeu } from '../jeu/moteur/lecture.js';
import { compteCourant } from '../compte/session.js';
import { fusionnerLignes } from '../etat/regles.js';
import { appliquerFinDePartie, calculerEtatDeLaCarte, ceQueLaPartieDebloque, construireChemin, mondeDuNiveau, optionsDePartie, peutJouer } from './regles.js';

// « Jouable » pour le chemin = ce que le lancement accepterait : une mécanique sans écran rend le niveau non jouable (décision 16).
export function preparerPourLeChemin(index, idNiveau, registre) {
  try {
    const p = preparerNiveauPourLeJeu(index, idNiveau, registre);
    return { jouable: p.niveauPrepare.jouable === true && p.mecaniquesSansEcran.length === 0, questions: p.niveauPrepare.questions };
  } catch {
    return { jouable: false, questions: [] };
  }
}

export function creerProgression(dependances = {}) {
  const d = {
    emetteur: emetteurDuJeu,
    compteCourant,
    maintenant: () => new Date().toISOString(),
    lireIndex: indexEnCours,
    ecouterIndex: (fn) => {
      evenementsDeLIndex.addEventListener('index-change', fn);
      return () => evenementsDeLIndex.removeEventListener('index-change', fn);
    },
    preparer: (index, idNiveau) => preparerPourLeChemin(index, idNiveau, registreDesMecaniques()),
    etatDeLInstallation: etatDeLInstallationReel,
    demanderInvitation: () => {},
    ...dependances,
  };
  const evenements = new EventTarget();
  let lignes = new Map();
  let charge = false;
  let cheminGarde = null; // { index, chemin }
  let deblocage = null; // { partie, sorte }

  const signaler = () => evenements.dispatchEvent(new Event('progression-changee'));

  function cheminDe(index) {
    if (cheminGarde === null || cheminGarde.index !== index) cheminGarde = { index, chemin: construireChemin(index, (id) => d.preparer(index, id)) };
    return cheminGarde.chemin;
  }
  const etatDe = (index) => calculerEtatDeLaCarte(cheminDe(index), lignes);
  function etatDeLaCarte() {
    const index = d.lireIndex();
    return index && charge ? etatDe(index) : null;
  }

  async function chargerLesLignes() {
    try {
      const lues = await d.depot.lireLignes(d.compteCourant());
      lignes = new Map(lues.map((l) => [l.niveau, l]));
    } catch (erreur) {
      console.error(erreur);
      lignes = new Map();
    }
    charge = true;
  }
  const pret = chargerLesLignes();

  async function ecrire(ligne) {
    try {
      await d.depot.ecrireLigne(ligne);
    } catch {
      try {
        await d.depot.ecrireLigne(ligne);
      } catch (erreur) {
        console.error(erreur);
      }
    }
  }

  function inviter() {
    try {
      let parties = 0;
      for (const l of lignes.values()) parties += l.tentatives;
      const { installee, moyen } = d.etatDeLInstallation();
      if (doitInviterApresPartie(parties, installee) && moyen !== 'aucun') d.demanderInvitation();
    } catch (erreur) {
      console.error(erreur);
    }
  }

  function traiter(fin) {
    const nouvelle = appliquerFinDePartie(lignes.get(fin.niveau) ?? null, fin, d.compteCourant(), d.maintenant());
    if (nouvelle === null) return;
    const avant = etatDeLaCarte();
    lignes = new Map(lignes).set(fin.niveau, nouvelle);
    const apres = etatDeLaCarte();
    deblocage = { partie: fin.partie, sorte: avant && apres ? ceQueLaPartieDebloque(avant, apres, fin.niveau) : null };
    signaler();
    ecrire(nouvelle);
    inviter();
  }

  // Lot 310 : lignes du serveur, « le meilleur des deux ». Ce n'est pas une fin de partie : ni déblocage, ni invitation.
  async function appliquerLignesDuServeur(lignesDuServeur) {
    await pret;
    const compte = d.compteCourant();
    const changees = [];
    const nouvelles = new Map(lignes);
    for (const duServeur of lignesDuServeur) {
      const locale = nouvelles.get(duServeur.niveau) ?? null;
      const fusionnee = fusionnerLignes(locale, duServeur, compte);
      if (fusionnee === locale) continue;
      nouvelles.set(duServeur.niveau, fusionnee);
      changees.push(fusionnee);
    }
    if (changees.length === 0) return 0;
    lignes = nouvelles;
    signaler();
    changees.forEach(ecrire);
    return changees.length;
  }

  // Une fin reçue avant le chargement attend, puis passe dans l'ordre d'arrivée.
  let file = pret;
  const desabonner = d.emetteur.abonnerAuxFinsDePartie((fin) => {
    file = file.then(() => {
      try {
        traiter(fin);
      } catch (erreur) {
        console.error(erreur);
      }
    });
  });

  const source = {
    lire() {
      const etat = etatDeLaCarte();
      return etat ? { index: d.lireIndex(), etat, apparence: 'normale', etoilesVisibles: true } : null;
    },
    ecouter(fn) {
      evenements.addEventListener('progression-changee', fn);
      const retirer = d.ecouterIndex(fn);
      return () => {
        evenements.removeEventListener('progression-changee', fn);
        retirer();
      };
    },
  };

  function fournisseurDOptions({ index, idNiveau, idPartie, aleatoire }) {
    if (!peutJouer(etatDe(index), idNiveau)) throw creerErreurDeJeu('niveau_verrouille');
    return optionsDePartie(mondeDuNiveau(cheminDe(index), idNiveau), idNiveau, optionsDuNiveau(index, idPartie), aleatoire);
  }

  return {
    pret,
    charge: () => charge,
    cheminDe,
    etatDe,
    etatDeLaCarte,
    source,
    fournisseurDOptions,
    appliquerLignesDuServeur,
    deblocageDe: (idPartie) => (deblocage && deblocage.partie === idPartie ? deblocage.sorte : null),
    async recharger() {
      await chargerLesLignes();
      signaler();
    },
    evenements,
    arreter() {
      desabonner();
    },
  };
}
