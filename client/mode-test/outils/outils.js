// Déroulement des outils de correction du mode test (lot-315.md § 6.11) : fiche, choix de la question, envoi au serveur, brouillons en mémoire.
import { nettoyerSaisie } from '../../signalement/regles.js';
import { texte } from '../../jeu/moteur/lecture.js';
import { creerEcransDesOutils } from './ecrans-outils.js';
import {
  champsDeLaQuestion, changementsDepuis, DELAI_DES_OUTILS_MS, effetSurLesInternes, indexModifie, ligneApresCorrection, motifsParNiveau,
  nouveauxMotifs, perdSaValidation, phrasesDuDialogue, TEXTES_DES_OUTILS, texteDeLErreur,
} from './regles-outils.js';

const T = TEXTES_DES_OUTILS;

export function creerOutils(dependances) {
  const d = { creerEcrans: creerEcransDesOutils, ...dependances };
  const outils = [];
  const vues = []; // identifiants des questions vues dans la partie, la plus récente d'abord
  const brouillons = new Map(); // « question:écran » → saisie, oublié à la réussite et à la sortie
  let fiche = null; // { poignee, ecrans, question, choix }
  let envoiEnCours = false;
  let dialogue = null;
  let session = 0; // change à la sortie du mode test : une réponse attendue d'avant est ignorée

  const ajouterOutil = (outil) => {
    outils.push(outil);
    outils.sort((a, b) => a.ordre - b.ordre);
  };

  // --- La question choisie ---

  const archivee = (id) => d.modeTest.archiveesDeLaSession().get(id) ?? null;
  const ligneDe = (id) => archivee(id)?.ligne ?? d.modeTest.indexAdmin()?.questionsParId.get(id) ?? null;

  function outilsDe(id) {
    if (archivee(id)) return [{ id: 'retablir', libelle: T.retablir, ouvrir: () => retablir(id) }];
    const ligne = ligneDe(id);
    return outils.filter((o) => o.disponible(ligne));
  }

  // --- Écrans ---

  function montrerListe() {
    if (!fiche) return;
    const questions = fiche.choix
      .map((id) => ({ id, ligne: ligneDe(id), archivee: archivee(id) !== null }))
      .filter((q) => q.ligne !== null);
    fiche.ecrans.liste({
      questions,
      choisie: fiche.question,
      outils: outilsDe(fiche.question).map((o) => ({ id: o.id, libelle: o.libelle, ouvrir: o.ouvrir })),
      surChoix(id) {
        fiche.question = id;
        montrerListe();
      },
      surOutil: (outil) => outil.ouvrir(fiche.question),
    });
  }

  function montrerCorrection(id) {
    const ligne = ligneDe(id);
    if (!fiche || !ligne) return;
    const cle = `${id}:corriger`;
    fiche.ecrans.corriger({
      id,
      ...champsDeLaQuestion(ligne),
      brouillon: brouillons.get(cle),
      verifier: (saisie) => changementsDepuis(ligne, saisie),
      surSaisie: (saisie) => brouillons.set(cle, saisie),
      surEnregistrer: (saisie) => corriger(id, saisie),
      surRetour: montrerListe,
    });
    if (envoiEnCours) fiche.ecrans.occuper(true);
  }

  function montrerSuggestion(id) {
    if (!fiche) return;
    const cle = `${id}:suggerer`;
    fiche.ecrans.suggerer({
      id,
      brouillon: brouillons.get(cle),
      verifier: nettoyerSaisie,
      surSaisie: (saisie) => brouillons.set(cle, saisie),
      surEnvoyer: (saisie) => suggerer(id, saisie),
      surRetour: montrerListe,
    });
    if (envoiEnCours) fiche.ecrans.occuper(true);
  }

  // --- Envoi : une demande à la fois ---

  async function envoyer({ action, corps, cleBrouillon, reussie, annonce }) {
    if (envoiEnCours) return;
    envoiEnCours = true;
    const sessionDeDepart = session;
    const ficheDeDepart = fiche;
    ficheDeDepart?.ecrans.occuper(true);
    let reponse;
    let code = null;
    try {
      reponse = await d.appelerServeur(action, corps, { delaiMaxMs: DELAI_DES_OUTILS_MS });
      if (!reponse.ok) code = reponse.erreur;
    } catch (erreur) {
      code = erreur?.code ?? 'reseau';
    }
    if (sessionDeDepart !== session) return;
    envoiEnCours = false;
    if (code === null) {
      try {
        reussie(reponse);
      } catch (erreur) {
        code = erreur?.code ?? 'erreur_interne';
      }
    }
    if (code === null) {
      if (cleBrouillon) brouillons.delete(cleBrouillon);
      if (fiche && fiche === ficheDeDepart) fiche.poignee.fermer();
      else fiche?.ecrans.occuper(false);
      d.annoncer(annonce);
      return;
    }
    console.error('Outils :', code); // un code seulement : jamais la saisie
    fiche?.ecrans.occuper(false);
    if (fiche && fiche === ficheDeDepart) fiche.ecrans.erreur(texteDeLErreur(code));
    else d.annoncer(texteDeLErreur(code));
  }

  function ouvrirLeDialogue(options) {
    if (dialogue) return;
    const fermerApres = (fn) => () => {
      dialogue = null;
      fn?.();
    };
    dialogue = d.ouvrirDialogue({
      titre: options.titre,
      texte: options.texte,
      action: { libelle: options.libelle, surAppui: fermerApres(options.surAccord) },
      secondaire: { libelle: T.annuler, surAppui: fermerApres() },
      irreversible: options.irreversible === true,
    });
  }

  function corriger(id, saisie) {
    const ligne = ligneDe(id);
    const index = d.modeTest.indexAdmin();
    if (!ligne || !index || envoiEnCours) return;
    const { changements, erreurs } = changementsDepuis(ligne, saisie);
    if (changements.length === 0 || Object.keys(erreurs).length > 0) return;
    const demande = () => envoyer({
      action: 'corrigerQuestion',
      corps: { question: id, changements },
      cleBrouillon: `${id}:corriger`,
      reussie: (reponse) => d.modeTest.modifierQuestion(id, { ligne: reponse.ligne, archivee: false }),
      annonce: T.enregistre,
    });
    const effet = perdSaValidation(ligne, changements) ? effetSurLesInternes(index, id) : null;
    const apres = indexModifie(index, new Map([[id, { ligne: ligneApresCorrection(ligne, changements), archivee: false }]]));
    const motifs = nouveauxMotifs(motifsParNiveau(index, id, d.registre()), motifsParNiveau(apres, id, d.registre()));
    const phrases = phrasesDuDialogue({ action: 'corriger', effet, motifs, index });
    if (phrases === '') demande();
    else ouvrirLeDialogue({ titre: T.titreSortie, texte: phrases, libelle: T.enregistrer, surAccord: demande });
  }

  function suggerer(id, saisie) {
    const nettoyee = nettoyerSaisie(saisie);
    if (nettoyee === null) return;
    envoyer({
      action: 'suggererCorrection',
      corps: { question: id, ...nettoyee },
      cleBrouillon: `${id}:suggerer`,
      reussie: () => {},
      annonce: T.suggestionEnvoyee,
    });
  }

  function archiver(id) {
    const index = d.modeTest.indexAdmin();
    if (!index || envoiEnCours) return;
    const phrases = phrasesDuDialogue({ action: 'archiver', effet: effetSurLesInternes(index, id), index });
    ouvrirLeDialogue({
      titre: T.titreArchiver,
      texte: phrases,
      libelle: T.boutonArchiver,
      irreversible: true,
      surAccord: () => envoyer({
        action: 'archiverQuestion',
        corps: { question: id },
        reussie: (reponse) => d.modeTest.modifierQuestion(id, { ligne: reponse.ligne, archivee: true }),
        annonce: T.questionArchivee,
      }),
    });
  }

  function retablir(id) {
    const gardee = archivee(id);
    if (!gardee) return;
    envoyer({
      action: 'retablirQuestion',
      corps: { question: id, archiveLe: gardee.archiveLe },
      reussie: (reponse) => d.modeTest.modifierQuestion(id, { ligne: reponse.ligne, archivee: false }),
      annonce: T.questionRetablie,
    });
  }

  ajouterOutil({ id: 'corriger', ordre: 10, libelle: T.corriger, disponible: () => true, ouvrir: montrerCorrection });
  ajouterOutil({ id: 'suggerer', ordre: 30, libelle: T.suggerer, disponible: () => true, ouvrir: montrerSuggestion });
  ajouterOutil({ id: 'archiver', ordre: 40, libelle: T.archiver, disponible: () => true, ouvrir: archiver });

  // --- Ouverture et fermeture ---

  // Fiche déjà ouverte : rien. Une seconde fiche fermerait la première, dont la fermeture relancerait la partie.
  function ouvrir({ question } = {}) {
    if (fiche || d.origineDuContenu() !== 'serveur' || !d.modeTest.estActif()) return;
    const choix = vues.filter((id) => ligneDe(id) !== null);
    const voulue = question ? texte(question) : choix[0];
    if (!voulue || ligneDe(voulue) === null) return;
    if (!choix.includes(voulue)) choix.unshift(voulue);
    d.suspendreLaPartie();
    const ecrans = d.creerEcrans();
    const ouverte = { ecrans, question: voulue, choix, poignee: null };
    fiche = ouverte;
    montrerListe();
    ouverte.poignee = d.ouvrirFiche({
      libelle: T.titre,
      contenu: ecrans.element,
      surFermeture: () => {
        if (fiche === ouverte) fiche = null;
        if (ouverte.reprise) return;
        ouverte.reprise = true;
        d.reprendreLaPartie();
      },
    });
  }

  function noterQuestion(id) {
    const rang = vues.indexOf(id);
    if (rang >= 0) vues.splice(rang, 1);
    vues.unshift(id);
  }

  function oublierLaPartie() {
    vues.length = 0;
  }

  // Sortie du mode test : rien ne reste, ni fiche, ni dialogue, ni brouillon.
  function fermerSurLeChamp() {
    session += 1;
    envoiEnCours = false;
    brouillons.clear();
    oublierLaPartie();
    dialogue?.fermer();
    dialogue = null;
    const ouverte = fiche;
    if (!ouverte) return;
    fiche = null;
    ouverte.reprise = true;
    d.reprendreLaPartie();
    ouverte.poignee.retirerSurLeChamp();
  }

  return { ouvrir, noterQuestion, oublierLaPartie, fermerSurLeChamp, ajouterOutil };
}
