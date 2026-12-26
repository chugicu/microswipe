// Déroulement du pré-test et du post-test sur le téléphone (lot-313.md § 6.11). Toutes les dépendances sont en paramètre ; le serveur seul corrige.
import {
  CLE_ETAT, CLE_REPONSES, DELAI_DE_RELANCE_MS, ORDRE_LIGNE_EVALUATION, TEXTES_DE_L_EVALUATION as T,
  creerDerouleDuTest, dateLisible, doitAttendre, formaterEvaluation, indexDuTest, messageDuRendu, reponsesReprises, texteDeLErreur, texteDuNombre,
} from './regles.js';

const INTERVALLE_DE_LA_CARTE_MS = 500;
const MOTIF_SANS_ECRAN = 'mecanique_sans_ecran';

export function creerEvaluation(dependances) {
  const d = {
    attendre: (ms) => new Promise((suite) => setTimeout(suite, ms)),
    synchroniser: null,
    ajouterLigneProfil: () => {},
    rafraichirProfil: () => {},
    ...dependances,
  };
  let du = null; // test dû, tel que le serveur l'a donné
  let derniereReponseA = null;
  let pageOuverte = false;
  let demandeEnCours = false;
  let generation = 0; // une réponse plus ancienne que la dernière demande est ignorée
  let preparation = null; // { test, index, questions, ecartees, partie, reponses }

  const compte = () => d.compteCourant();
  const noter = (code) => console.error(`evaluation : ${code}`);

  // La copie locale n'est qu'un confort pour l'ouverture ; les réponses, elles, sont relues avant l'envoi.
  async function lire(cle) {
    try {
      return await d.lirePreference(cle);
    } catch {
      return undefined;
    }
  }
  async function ecrire(ligne) {
    try {
      await d.ecrirePreference(ligne);
    } catch {
      noter('ecriture_locale');
    }
  }

  const majProfil = () => d.rafraichirProfil();

  function fermerLaPage() {
    if (!pageOuverte) return;
    pageOuverte = false;
    d.pages.fermer();
  }
  function ouvrir(afficher) {
    pageOuverte = true;
    afficher();
  }

  function plusTard() {
    fermerLaPage();
    d.regler();
  }

  // ---- Demande au serveur ----

  // Rend { test } ou { erreur } ; écrit la ligne qui dit s'il faudra attendre à la prochaine ouverture.
  async function demander() {
    const pour = compte();
    const rang = ++generation;
    let reponse;
    demandeEnCours = true;
    try {
      reponse = await d.appelerServeur('lireEvaluation');
    } catch (erreur) {
      return { erreur: texteDeLErreur(erreur) };
    } finally {
      demandeEnCours = false;
    }
    if (rang !== generation) return { perimee: true };
    if (reponse?.ok !== true) return { erreur: texteDeLErreur(reponse?.erreur) };
    derniereReponseA = d.maintenant();
    du = reponse.test ?? null;
    await ecrire({ cle: CLE_ETAT, compte: pour, bloquant: du?.bloquant === true });
    majProfil();
    return { test: du };
  }

  // ---- Pages ----

  async function compteDesReponses(test) {
    const garde = await lire(CLE_REPONSES);
    return reponsesReprises(garde, { compte: compte(), mode: test.mode, niveau: test.niveau.ID, ids: test.questions });
  }

  // Toutes les questions jouables ont une réponse gardée : le test est fini, il ne reste qu'à l'envoyer.
  async function testComplet(test) {
    const garde = await lire(CLE_REPONSES);
    const reponses = await compteDesReponses(test);
    if (reponses.length === 0) return false;
    const faites = new Set(reponses.map((r) => r.question));
    const ecartees = new Set((garde.ecartees ?? []).map((e) => e.question));
    return test.questions.every((id) => faites.has(id) || ecartees.has(id));
  }

  async function introduction({ change = false } = {}) {
    const test = du;
    if (!test) return;
    const reponses = await compteDesReponses(test);
    const pre = test.mode === 'pré-test';
    const total = test.questions.length;
    const restantes = total - reponses.length;
    const lignes = [texteDuNombre(pre ? 'textePre' : 'textePost', total)];
    if (change) lignes.unshift(texteDuNombre('testChange', restantes));
    if (!pre) lignes.push(test.bloquant ? T.delaiDepasse : formaterEvaluation(T.delai, { date: dateLisible(test.cloture) }));
    if (reponses.length > 0) lignes.push(formaterEvaluation(T.position, { r: Math.min(reponses.length + 1, total), t: total }));
    ouvrir(() => d.pages.introduction({
      titre: pre ? T.titrePre : T.titrePost,
      lignes,
      bouton: reponses.length > 0 ? T.boutonReprendre : T.boutonCommencer,
      surCommencer: () => commencer(),
      surPlusTard: test.bloquant ? null : plusTard,
      surDeconnexion: test.bloquant ? d.deconnecter : null,
    }));
  }

  function erreur(cle, surReessayer, titre = null) {
    const bloquant = du === null || du.bloquant === true;
    ouvrir(() => d.pages.erreur({
      titre,
      texte: T[cle],
      surReessayer,
      surPlusTard: bloquant ? null : plusTard,
      surDeconnexion: bloquant ? d.deconnecter : null,
    }));
  }

  // Après une réponse à une demande attendue : introduction, envoi direct, ou le jeu.
  async function presenter(test, { change = false } = {}) {
    if (test === null) {
      fermerLaPage();
      d.regler();
      return;
    }
    if (await testComplet(test)) {
      await commencer({ apresChangement: change });
      return;
    }
    await introduction({ change });
  }

  async function demanderAuPremierPlan(options) {
    ouvrir(() => d.pages.chargement());
    const retour = await demander();
    if (retour.perimee) return;
    if (retour.erreur) {
      erreur(retour.erreur, () => demanderAuPremierPlan(options));
      return;
    }
    await presenter(retour.test, options);
  }

  // L'introduction ne s'affiche que sur la carte, sans rien d'ouvert ; une erreur ne montre rien.
  async function demanderEnArrierePlan() {
    const retour = await demander();
    if (retour.perimee || retour.erreur || retour.test === null) return;
    const rang = generation;
    while (!d.carteLibre()) {
      await d.attendre(INTERVALLE_DE_LA_CARTE_MS);
      if (rang !== generation || du === null) return;
    }
    if (!pageOuverte) await introduction();
  }

  // ---- Déroulé ----

  async function preparer(test) {
    let index = d.indexEnCours();
    if (!index || index.versionContenu !== test.versionContenu) {
      try {
        await d.chargerLeContenu();
      } catch {
        noter('contenu');
      }
      index = d.indexEnCours();
      if (!index || index.versionContenu !== test.versionContenu) return { erreur: 'contenuPasPret' };
    }
    const indexAvecLeTest = indexDuTest(index, test.niveau, test.questions);
    const prep = d.preparerNiveau(indexAvecLeTest, test.niveau.ID);
    const sansEcran = prep.niveauPrepare.questions.filter((q) => prep.mecaniquesSansEcran.includes(q.mecanique));
    const questions = prep.niveauPrepare.questions.filter((q) => !prep.mecaniquesSansEcran.includes(q.mecanique));
    const ecartees = [
      ...prep.niveauPrepare.ecartees,
      ...prep.ecarteesParLeJeu,
      ...sansEcran.map((q) => ({ question: q.id, motif: MOTIF_SANS_ECRAN })),
    ].map(({ question, motif }) => ({ question, motif }));
    if (questions.length === 0) return { erreur: 'erreurServeur' };
    return { index: indexAvecLeTest, questions, ecartees };
  }

  // `apresChangement` : envoi lancé tout seul après un `evaluation_changee` ; un second refus ne relance rien.
  async function commencer({ apresChangement = false } = {}) {
    const test = du;
    if (!test) return;
    const prep = await preparer(test);
    if (prep.erreur) {
      erreur(prep.erreur, () => commencer());
      return;
    }
    const garde = await lire(CLE_REPONSES);
    const reponses = await compteDesReponses(test);
    // La partie ne change plus jusqu'à l'envoi.
    const partie = reponses.length > 0 ? garde.partie : d.genererPartie();
    preparation = { test, partie, reponses: [...reponses], ecartees: prep.ecartees, apresChangement };
    const pour = compte();
    const enCours = preparation;
    const deroule = creerDerouleDuTest({
      questions: prep.questions,
      reponses,
      partie,
      niveau: test.niveau.ID,
      surReponse: (r) => {
        enCours.reponses.push({ ...r, dateTelephone: d.dateIso() });
        ecrire({
          cle: CLE_REPONSES, compte: pour, mode: test.mode, niveau: test.niveau.ID, partie,
          reponses: [...enCours.reponses], ecartees: enCours.ecartees,
        });
      },
    });
    if (deroule.questionCourante() === null) {
      await envoyer();
      return;
    }
    pageOuverte = false;
    d.ouvrirUnDeroule({
      deroule,
      index: prep.index,
      contexte: { niveau: test.niveau.ID, titre: test.niveau.Titre, type: 'normal' },
      correction: 'aucune',
      sansEntree: true,
      quitterVersLaFin: true,
      surFin: ({ fin, fermerLEcran, liberer }) => {
        fermerLEcran({ dUnCoup: true });
        liberer();
        if (fin === null) introduction();
        else envoyer();
      },
    });
  }

  const effacerLesReponses = () => ecrire({ cle: CLE_REPONSES });

  async function envoyer() {
    const { test, partie, reponses, ecartees } = preparation;
    ouvrir(() => d.pages.envoi());
    let reponse;
    try {
      reponse = await d.appelerServeur('rendreEvaluation', messageDuRendu({ test, partie, reponses, ecartees, versionContenu: test.versionContenu }));
    } catch {
      reponse = null;
    }
    if (reponse?.ok === true) {
      await effacerLesReponses();
      du = null;
      await ecrire({ cle: CLE_ETAT, compte: compte(), bloquant: false });
      majProfil();
      // Pour l'ELO, que le serveur vient peut-être de fixer.
      d.synchroniser?.({ memeSiVide: true });
      afficherLaFin(test.mode, reponse.bilan);
      return;
    }
    if (reponse?.erreur === 'evaluation_deja_rendue') {
      await effacerLesReponses();
      await demanderAuPremierPlan();
      return;
    }
    if (reponse?.erreur === 'evaluation_changee' && !preparation.apresChangement) {
      await demanderAuPremierPlan({ change: true });
      return;
    }
    erreur('texteEnvoiRate', () => envoyer(), T.titreEnvoiRate);
  }

  function afficherLaFin(mode, bilan) {
    // Nouvelle demande une fois la page fermée : une seconde échéance peut être due.
    const continuer = () => {
      plusTard();
      demanderEnArrierePlan();
    };
    if (mode === 'pré-test') {
      ouvrir(() => d.pages.finDuPreTest({ surContinuer: continuer }));
      return;
    }
    const score = (valeur) => formaterEvaluation(T.score, { p: Math.round(valeur * 100) });
    const scores = [];
    if (bilan?.avant !== null && bilan?.avant !== undefined) scores.push({ libelle: T.lignePre, score: score(bilan.avant) });
    scores.push({ libelle: T.lignePost, score: score(bilan.apres) });
    ouvrir(() => d.pages.finDuPostTest({ scores, surContinuer: continuer }));
  }

  // ---- Ouverture ----

  function ligneDeProfil() {
    d.ajouterLigneProfil({
      id: 'evaluation',
      ordre: ORDRE_LIGNE_EVALUATION,
      lire: () => (du && du.bloquant === false
        ? { icone: 'envoi', texte: formaterEvaluation(T.ligneProfil, { date: dateLisible(du.cloture) }), surAppui: () => introduction() }
        : null),
    });
  }

  async function demarrer() {
    if (d.origineDuContenu() === 'fictif') {
      d.regler();
      return;
    }
    ligneDeProfil();
    const ligne = await lire(CLE_ETAT);
    if (doitAttendre(ligne, compte())) {
      await demanderAuPremierPlan();
      // Un test non bloquant laisse jouer : la reprise attend seulement que l'introduction soit refermée (plusTard).
      return;
    }
    d.regler();
    await demanderEnArrierePlan();
  }

  function auPremierPlan() {
    if (d.origineDuContenu() === 'fictif' || demandeEnCours || pageOuverte) return;
    if (derniereReponseA !== null && d.maintenant() - derniereReponseA <= DELAI_DE_RELANCE_MS) return;
    demanderEnArrierePlan();
  }

  return { demarrer, auPremierPlan, test: () => du };
}
