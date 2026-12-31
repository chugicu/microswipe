// Démarrage du mode test (lot 213) : ligne « Admin » de Profil et ses écrans, carte du mode test, options de partie, bannière, bloc Admin de la fiche, sortie.
// Les droits viennent du fournisseur remplaçable (acces.js) ; ce fichier n'en vérifie aucun autrement.
import { creerEcranDuRecalcul } from '../admin/recalcul-elo/ecran.js';
import { TEXTES_DU_RECALCUL } from '../admin/recalcul-elo/modele.js';
import { definirSourceDeLaCarte } from '../carte/source.js';
import { definirComplementDeFiche, fermerLaFiche } from '../fiche/fiche-du-niveau.js';
import { surLiberation } from '../contenu/rechargement.js';
import { annoncer } from '../design/annonce.js';
import { ouvrirDialogue } from '../design/dialogue.js';
import { ouvrirFiche } from '../design/fiche.js';
import { appelerServeur } from '../reseau/appel-serveur.js';
import { evenementsDuJeu, quitterLaPartie, reprendreLaPartie, suspendreLaPartie } from '../jeu/ecran/ecran-de-jeu.js';
import { definirFournisseurDOptions } from '../jeu/ecran/lancement.js';
import { registreDesMecaniques } from '../jeu/ecran/mecaniques.js';
import { preparerNiveauPourLeJeu } from '../jeu/ecran/regles-ecran.js';
import { optionsDuNiveau } from '../jeu/moteur/partie.js';
import { creerLame } from '../design/lame.js';
import { creerEcranDeLExport } from '../export/ecran.js';
import { TEXTES_DE_L_EXPORT } from '../export/regles.js';
import { creerBlocDesSauvegardes } from '../sauvegardes/bloc.js';
import { lireLongueur } from '../design/mouvement.js';
import { ajouterLigneProfil } from '../ecrans/profil.js';
import { fermerLEcranEnfant, ouvrirEcranEnfant, ouvrirOnglet } from '../navigation/routeur.js';
import { demarrerProgression } from '../progression/demarrage.js';
import { construireChemin, mondeDuNiveau } from '../progression/regles.js';
import { preparerPourLeChemin } from '../progression/suivi.js';
import { nuancesDuNiveau, TYPE_REVELATION } from '../revelation/regles.js';
import { texte } from '../jeu/moteur/lecture.js';
import { lireDroits } from './acces.js';
import { creerBanniere } from './banniere.js';
import { creerEcranAdmin, creerIconeAdmin } from './ecran-admin.js';
import { modeTestDuJeu } from './mode-test.js';
import { creerOutils } from './outils/outils.js';
import {
  calculerEtatDeLaCarteDeTest, lignesDuBlocAdmin, optionsDePartieDeTest, resumeDuNiveauPourAdmin, texteEtatDeLaQuestion, TEXTES_DU_MODE_TEST,
} from './regles.js';

export const ID_ENTREE_ADMIN = 'admin';
// Place de la ligne « Admin » dans Profil (proposé) : après les lignes 10, 20 et 30 (installation, 309, 402), avant la ligne de vérification (90).
export const ORDRE_LIGNE_ADMIN = 80;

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
      // Une correction des outils redessine la carte comme une entrée ou une sortie (lot 315).
      const noms = ['mode-test-change', 'contenu-de-test-change'];
      noms.forEach((nom) => modeTest.evenements.addEventListener(nom, fn));
      return () => noms.forEach((nom) => modeTest.evenements.removeEventListener(nom, fn));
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
export function lignesDeLaFiche(demande) {
  return lignesTouchablesDeLaFiche(demande).map((l) => l.texte);
}

// Les mêmes lignes, avec la question qu'un appui ouvre dans les outils (lot 315).
export function lignesTouchablesDeLaFiche({ index, etat, idNiveau, registre, depart = index, archivees = new Map() }) {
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
  // La composition de l'index a perdu les questions archivées : celle de départ les nomme.
  const archiveesDuNiveau = (depart.compositionParNiveau.get(texte(idNiveau)) ?? []).map((l) => texte(l.Question)).filter((id) => archivees.has(id));
  return lignesDuBlocAdmin({
    resume, codes, presente: (id) => index.questionsParId.has(id), archivees: [...new Set(archiveesDuNiveau)],
  });
}

function blocAdmin(lignes, surQuestion) {
  const bloc = document.createElement('div');
  bloc.className = 'bloc-admin';
  const titre = document.createElement('p');
  titre.className = 'bloc-admin-titre';
  titre.textContent = TEXTES_DU_MODE_TEST.titreBlocAdmin;
  bloc.append(titre);
  for (const { texte: contenu, question } of lignes) {
    const ligne = document.createElement(question ? 'button' : 'p');
    ligne.className = 'bloc-admin-ligne';
    ligne.textContent = contenu;
    if (question) {
      ligne.type = 'button';
      ligne.addEventListener('click', () => surQuestion(question));
    }
    bloc.append(ligne);
  }
  return bloc;
}

let demarre = false;

// Les deux dépendances ne servent qu'à la page de vérification (lot 315) : sans argument, celles de l'appli.
export async function demarrerModeTest({ origineDuContenu: origineEssai, appelerServeur: serveur = appelerServeur } = {}) {
  if (demarre) return;
  demarre = true;
  const modeTest = modeTestDuJeu;
  const progression = demarrerProgression();
  // Chargé ici et non en tête : ce module touche à la page dès son import, et les tests Node importent celui-ci.
  let origine = () => null;
  if (!origineEssai) import('../contenu/demarrage.js').then((contenu) => { origine = contenu.origineDuContenu; });
  const origineDuContenu = () => (origineEssai ?? origine)();
  const sourceDeTest = creerSourceDeTest({ modeTest, preparer: (index, id) => preparerPourLeChemin(index, id, registreDesMecaniques()) });
  definirFournisseurDOptions(creerFournisseurDuModeTest({ modeTest, sourceDeTest, fournisseurNormal: progression.fournisseurDOptions }));

  definirComplementDeFiche(({ etat, index, idNiveau, apparence }) => {
    if (!modeTest.estActif() || apparence !== 'test' || index !== modeTest.indexAdmin()) return null;
    const lignes = lignesTouchablesDeLaFiche({
      index, etat, idNiveau, registre: registreDesMecaniques(), depart: modeTest.indexDeDepart(), archivees: modeTest.archiveesDeLaSession(),
    });
    // Rien n'est touchable en jeu fictif.
    const touchables = origineDuContenu() === 'serveur' ? lignes : lignes.map((l) => ({ ...l, question: null }));
    return blocAdmin(touchables, (question) => fermerLaFiche(() => outils.ouvrir({ question })));
  });

  const outils = creerOutils({
    modeTest, appelerServeur: serveur, origineDuContenu, ouvrirFiche, ouvrirDialogue, annoncer, suspendreLaPartie, reprendreLaPartie,
    registre: registreDesMecaniques,
  });

  // Sortie : la partie de test en cours est quittée sans confirmation (un re-test passe par l'écran de fin, seul à libérer le lancement),
  // puis l'écran enfant restant est fermé d'office ; rien n'est enregistré, la carte normale revient.
  function sortir() {
    outils.fermerSurLeChamp();
    quitterLaPartie({ confirmer: false });
    fermerLaFiche(null, { immediat: true });
    fermerLEcranEnfant();
    modeTest.quitter();
  }
  const banniere = creerBanniere({ surQuitter: sortir, surOutils: () => outils.ouvrir() });
  let questionAffichee = null;

  modeTest.evenements.addEventListener('mode-test-change', () => {
    if (modeTest.estActif()) {
      // L'écran Admin, ouvert par-dessus Profil, cède la place à la carte du mode test.
      fermerLEcranEnfant();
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
    questionAffichee = e.detail.question;
    ecrireLEtat();
    outils.noterQuestion(questionAffichee);
    // Aucun outil en jeu fictif : les identifiants fictifs existent aussi dans le vrai fichier Contenu.
    banniere.montrerOutils(origineDuContenu() === 'serveur');
  });
  evenementsDuJeu.addEventListener('partie-fermee', () => {
    questionAffichee = null;
    banniere.definirEtat('');
  });
  modeTest.evenements.addEventListener('contenu-de-test-change', () => {
    if (questionAffichee !== null) ecrireLEtat();
  });
  // Le bouton « Outils » reste sur l'écran de fin, jusqu'à sa sortie.
  surLiberation(() => {
    outils.oublierLaPartie();
    banniere.montrerOutils(false);
  });

  function ecrireLEtat() {
    banniere.definirEtat(texteEtatDeLaQuestion(questionAffichee, modeTest.indexAdmin()?.etatDesQuestions ?? null));
  }

  // La ligne « Admin » de Profil n'apparaît qu'avec le droit « contenu » ou « résultats » confirmé (lot 303 : refait à chaque connexion).
  // Décision de l'auteur du 11 décembre 2026 : un sous-menu de Profil, pas une entrée de la navigation du bas.
  const droits = await lireDroits();
  if (droits.contenu !== true && droits.resultats !== true) return;
  const ouvrirLEcranAdmin = ({ sansEntree = false } = {}) => {
    let ecran = null;
    const contenu = document.createElement('div');
    creerEcranAdmin({
      entrer: droits.contenu === true ? () => modeTest.entrer() : null,
      // Lot 403 : hors du mode test seulement.
      surRecalcul: droits.contenu === true && !modeTest.estActif() ? ouvrirLeRecalcul : null,
      surResultats: droits.resultats === true ? ouvrirLesResultats : null,
      surFermer: () => ecran?.fermer(),
      blocs: droits.contenu === true ? [() => creerBlocDesSauvegardes({ appelerServeur: serveur, ouvrirDialogue, annoncer })] : [],
    })(contenu);
    ecran = ouvrirEcranEnfant({ libelle: TEXTES_DU_MODE_TEST.entree, contenu, sansEntree });
  };
  // Un écran ouvert depuis Admin prend sa place ; sa croix et le Retour y ramènent (lot 314, décision de l'auteur).
  // `creer({ surFermer })` rend { racine, abandonner }.
  function ouvrirDepuisAdmin(libelle, creer) {
    const enModeTest = modeTest.estActif();
    const ecran = creer({
      surFermer: () => {
        ecran.abandonner();
        ouvrirLEcranAdmin({ sansEntree: true });
      },
    });
    ouvrirEcranEnfant({
      libelle,
      contenu: ecran.racine,
      // Différé : le routeur finit d'abord de fermer. La sortie du mode test ferme aussi l'écran, sans rouvrir Admin.
      surRetour: () => {
        ecran.abandonner();
        queueMicrotask(() => { if (modeTest.estActif() === enModeTest) ouvrirLEcranAdmin({ sansEntree: true }); });
      },
    });
  }
  const ouvrirLesResultats = () => ouvrirDepuisAdmin(TEXTES_DE_L_EXPORT.titre, ({ surFermer }) => creerEcranDeLExport({ appelerServeur: serveur, surFermer }));
  const ouvrirLeRecalcul = () => ouvrirDepuisAdmin(TEXTES_DU_RECALCUL.titre, ({ surFermer }) => (
    creerEcranDuRecalcul({ appelerServeur: serveur, ouvrirDialogue, surFermer })
  ));
  ajouterLigneProfil({
    id: ID_ENTREE_ADMIN,
    ordre: ORDRE_LIGNE_ADMIN,
    lire: () => ({ icone: 'chevron', texte: TEXTES_DU_MODE_TEST.entree, surAppui: ouvrirLEcranAdmin }),
    fabriquer: (valeur) => {
      const lame = creerLame(valeur);
      // La clé de labo n'est pas dans le jeu d'icônes commun : elle remplace l'icône posée par la lame.
      const icone = lame.querySelector('.lame-depoli svg');
      if (icone) icone.replaceWith(creerIconeAdmin(lireLongueur('--taille-icone-lame')));
      return lame;
    },
  });
}
