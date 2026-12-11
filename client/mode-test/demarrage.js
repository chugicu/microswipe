// Démarrage du mode test (lot 213) : entrée « Admin », carte du mode test, options de partie, bannière, bloc Admin de la fiche, sortie.
// Les droits viennent du fournisseur remplaçable (acces.js) ; ce fichier n'en vérifie aucun autrement.
import { definirSourceDeLaCarte } from '../carte/source.js';
import { definirComplementDeFiche, fermerLaFiche } from '../fiche/fiche-du-niveau.js';
import { evenementsDuJeu, quitterLaPartie } from '../jeu/ecran/ecran-de-jeu.js';
import { definirFournisseurDOptions } from '../jeu/ecran/lancement.js';
import { registreDesMecaniques } from '../jeu/ecran/mecaniques.js';
import { preparerNiveauPourLeJeu } from '../jeu/ecran/regles-ecran.js';
import { optionsDuNiveau } from '../jeu/moteur/partie.js';
import { ajouterEntree, fermerLEcranEnfant, ouvrirOnglet } from '../navigation/routeur.js';
import { demarrerProgression } from '../progression/demarrage.js';
import { construireChemin, mondeDuNiveau } from '../progression/regles.js';
import { preparerPourLeChemin } from '../progression/suivi.js';
import { nuancesDuNiveau, TYPE_REVELATION } from '../revelation/regles.js';
import { texte } from '../jeu/moteur/lecture.js';
import { lireDroits } from './acces.js';
import { creerBanniere } from './banniere.js';
import { creerEcranAdmin, creerIconeAdmin } from './ecran-admin.js';
import { modeTestDuJeu } from './mode-test.js';
import {
  calculerEtatDeLaCarteDeTest, lignesDuBlocAdmin, optionsDePartieDeTest, resumeDuNiveauPourAdmin, texteEtatDeLaQuestion, TEXTES_DU_MODE_TEST,
} from './regles.js';

export const ID_ENTREE_ADMIN = 'admin';

// Source de la carte en mode test (lot 202 § 6.7) : paquet « admin », tout ouvert, apparence « test », sans étoiles.
export function creerSourceDeTest({ modeTest, preparer }) {
  let garde = null; // { index, chemin }
  const cheminDe = (index) => {
    if (garde === null || garde.index !== index) garde = { index, chemin: construireChemin(index, (id) => preparer(index, id)) };
    return garde.chemin;
  };
  return {
    cheminDe,
    lire() {
      const index = modeTest.indexAdmin();
      if (!index) return null;
      return { index, etat: calculerEtatDeLaCarteDeTest(cheminDe(index)), apparence: 'test', etoilesVisibles: false };
    },
    ecouter(fn) {
      modeTest.evenements.addEventListener('mode-test-change', fn);
      return () => modeTest.evenements.removeEventListener('mode-test-change', fn);
    },
  };
}

// Fournisseur d'options de l'unique lancement (lot 204) : en mode test, aucun contrôle de la progression réelle ; sinon celui du lot 208, inchangé.
export function creerFournisseurDuModeTest({ modeTest, sourceDeTest, fournisseurNormal }) {
  return (demande) => {
    if (!modeTest.estActif()) return fournisseurNormal(demande);
    const index = modeTest.indexAdmin();
    const { idNiveau, idPartie, aleatoire } = demande;
    return optionsDePartieDeTest(mondeDuNiveau(sourceDeTest.cheminDe(index), idNiveau), idNiveau, optionsDuNiveau(index, idPartie), aleatoire);
  };
}

// Lignes du bloc Admin d'une fiche : identifiants, nombres et codes seulement.
export function lignesDeLaFiche({ index, etat, idNiveau, registre }) {
  const prep = preparerNiveauPourLeJeu(index, idNiveau, registre);
  const niveauPrepare = { ...prep.niveauPrepare, ecartees: [...prep.niveauPrepare.ecartees, ...prep.ecarteesParLeJeu] };
  const resume = resumeDuNiveauPourAdmin(niveauPrepare, index.etatDesQuestions);
  const codes = [];
  const mondeDuBoss = (etat?.mondes ?? []).find((m) => m.boss?.niveau === idNiveau);
  if (mondeDuBoss) codes.push(...mondeDuBoss.anomalies);
  const ligne = index.niveauxParId.get(texte(idNiveau));
  if (ligne && texte(ligne.Type) === TYPE_REVELATION) {
    const { motif } = nuancesDuNiveau({ index, idNiveau });
    if (motif) codes.push(motif);
  }
  return lignesDuBlocAdmin({ resume, codes });
}

function blocAdmin(lignes) {
  const bloc = document.createElement('div');
  bloc.className = 'bloc-admin';
  const titre = document.createElement('p');
  titre.className = 'bloc-admin-titre';
  titre.textContent = TEXTES_DU_MODE_TEST.titreBlocAdmin;
  bloc.append(titre);
  for (const l of lignes) {
    const p = document.createElement('p');
    p.className = 'bloc-admin-ligne';
    p.textContent = l;
    bloc.append(p);
  }
  return bloc;
}

let demarre = false;

export async function demarrerModeTest() {
  if (demarre) return;
  demarre = true;
  const modeTest = modeTestDuJeu;
  const progression = demarrerProgression();
  const sourceDeTest = creerSourceDeTest({ modeTest, preparer: (index, id) => preparerPourLeChemin(index, id, registreDesMecaniques()) });
  definirFournisseurDOptions(creerFournisseurDuModeTest({ modeTest, sourceDeTest, fournisseurNormal: progression.fournisseurDOptions }));

  definirComplementDeFiche(({ etat, index, idNiveau, apparence }) => {
    if (!modeTest.estActif() || apparence !== 'test' || index !== modeTest.indexAdmin()) return null;
    return blocAdmin(lignesDeLaFiche({ index, etat, idNiveau, registre: registreDesMecaniques() }));
  });

  // Sortie : la partie de test en cours est quittée sans confirmation (un re-test passe par l'écran de fin, seul à libérer le lancement),
  // puis l'écran enfant restant est fermé d'office ; rien n'est enregistré, la carte normale revient.
  function sortir() {
    quitterLaPartie({ confirmer: false });
    fermerLaFiche(null, { immediat: true });
    fermerLEcranEnfant();
    modeTest.quitter();
  }
  const banniere = creerBanniere({ surQuitter: sortir });

  modeTest.evenements.addEventListener('mode-test-change', () => {
    if (modeTest.estActif()) {
      banniere.montrer();
      definirSourceDeLaCarte(sourceDeTest);
    } else {
      banniere.cacher();
      definirSourceDeLaCarte(progression.source);
    }
    ouvrirOnglet('carte');
  });

  // Seconde ligne de la bannière : l'état de la question affichée, vide hors d'une question.
  evenementsDuJeu.addEventListener('question-affichee', (e) => {
    if (e.detail?.modeTest !== true || !modeTest.estActif()) return;
    banniere.definirEtat(texteEtatDeLaQuestion(e.detail.question, modeTest.indexAdmin()?.etatDesQuestions ?? null));
  });
  evenementsDuJeu.addEventListener('partie-fermee', () => banniere.definirEtat(''));

  // L'entrée « Admin » n'apparaît qu'une fois le droit « contenu » confirmé (lot 303 : refait à chaque connexion).
  const droits = await lireDroits();
  if (droits.contenu !== true) return;
  ajouterEntree({
    id: ID_ENTREE_ADMIN,
    libelle: TEXTES_DU_MODE_TEST.entree,
    icone: creerIconeAdmin(),
    fabrique: creerEcranAdmin({ entrer: () => modeTest.entrer() }),
  });
}
