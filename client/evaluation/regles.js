// Textes, constantes et règles pures du pré-test et du post-test (lot-313.md § 6.9 et § 6.10). Aucune page, aucune heure, aucun stockage.

export const TEXTES_DE_L_EVALUATION = Object.freeze({
  chargement: 'Chargement…',
  titrePre: 'Avant de jouer : le pré-test',
  textePre: '{n} questions, pour mesurer ton point de départ. Tes réponses ne sont pas corrigées, et ton résultat ne te sera pas montré.',
  textePreUn: '{n} question, pour mesurer ton point de départ. Tes réponses ne sont pas corrigées, et ton résultat ne te sera pas montré.',
  titrePost: 'Le post-test',
  textePost: '{n} questions, déjà posées au pré-test, pour mesurer ce que tu as appris. Tes réponses ne sont pas corrigées ; tes scores s\'affichent à la fin.',
  textePostUn: '{n} question, déjà posée au pré-test, pour mesurer ce que tu as appris. Tes réponses ne sont pas corrigées ; tes scores s\'affichent à la fin.',
  delai: 'À faire au plus tard le {date}.',
  delaiDepasse: 'La date limite est passée : fais-le pour continuer à jouer.',
  position: 'Tu en es à la question {r} sur {t}.',
  boutonCommencer: 'Commencer',
  boutonReprendre: 'Reprendre',
  lienPlusTard: 'Plus tard',
  envoi: 'Envoi de tes réponses…',
  titreEnvoiRate: 'Pas encore envoyé',
  texteEnvoiRate: 'Tes réponses sont gardées sur ce téléphone. Vérifie ta connexion, puis réessaie.',
  titreFinPre: 'Merci',
  texteFinPre: 'Tes réponses sont enregistrées. À toi de jouer.',
  boutonFinPre: 'Jouer',
  titreFinPost: 'Post-test terminé',
  boutonFinPost: 'Continuer',
  lignePre: 'Pré-test',
  lignePost: 'Post-test',
  score: '{p} %',
  testChange: 'Le test a été mis à jour : il te reste {n} questions.',
  testChangeUn: 'Le test a été mis à jour : il te reste {n} question.',
  horsLigne: 'Ce test demande une connexion à Internet.',
  erreurServeur: 'Le serveur ne répond pas comme prévu. Réessaie dans un moment.',
  contenuPasPret: 'Les questions ne sont pas encore sur ce téléphone. Vérifie ta connexion, puis réessaie.',
  boutonReessayer: 'Réessayer',
  ligneProfil: 'Post-test : au plus tard le {date}',
});

// Lignes du magasin `preferences`.
export const CLE_ETAT = 'evaluation';
export const CLE_REPONSES = 'evaluation-reponses';
export const ORDRE_LIGNE_EVALUATION = 15;
export const DELAI_DE_RELANCE_MS = 12 * 3600 * 1000;

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
// Rejets du module d'appel : la demande n'a pas atteint le serveur ou n'en est pas revenue.
const REJETS_HORS_LIGNE = ['reseau', 'delai', 'adresse_absente'];

export function formaterEvaluation(modele, valeurs = {}) {
  return modele.replace(/\{(\w+)\}/g, (tout, nom) => (Object.prototype.hasOwnProperty.call(valeurs, nom) ? String(valeurs[nom]) : tout));
}

// Forme au singulier (`…Un`) pour une seule question.
export function texteDuNombre(cle, n) {
  return formaterEvaluation(TEXTES_DE_L_EVALUATION[n === 1 ? `${cle}Un` : cle], { n });
}

// Faux seulement quand la dernière réponse connue, pour ce compte, ne bloquait pas le jeu.
export function doitAttendre(ligne, compte) {
  return !(ligne && ligne.compte === compte && ligne.bloquant === false);
}

// Copie de l'index où le niveau de test, absent des paquets, est ajouté comme un niveau ordinaire.
export function indexDuTest(index, niveau, ids) {
  const id = String(niveau.ID);
  const niveauxParId = new Map(index.niveauxParId);
  niveauxParId.set(id, { ...niveau, Type: 'normal', 'Simplifié': 'non' });
  const compositionParNiveau = new Map(index.compositionParNiveau);
  compositionParNiveau.set(id, ids.map((question, i) => ({ ID: `${id}-${i + 1}`, Niveau: id, Question: question, Ordre: String(i + 1) })));
  return { ...index, niveauxParId, compositionParNiveau, compositionPrevue: { ...index.compositionPrevue, [id]: ids.length } };
}

export function reponsesReprises(enregistrement, { compte, mode, niveau, ids }) {
  const e = enregistrement;
  if (!e || e.compte !== compte || e.mode !== mode || e.niveau !== niveau || !Array.isArray(e.reponses)) return [];
  return e.reponses.filter((r) => ids.includes(r.question));
}

// Déroulé de l'écran de jeu (lot 204) sur les questions pas encore répondues. Il ne corrige rien et n'émet aucun événement.
export function creerDerouleDuTest({ questions, reponses, partie, niveau, surReponse }) {
  const faites = new Set(reponses.map((r) => r.question));
  const restantes = questions.filter((q) => !faites.has(q.id));
  const dejaFaites = questions.length - restantes.length;
  let rang = 0;
  const etat = () => ({ partie, niveau, reponses: [] });
  const courante = () => restantes[rang] ?? null;
  return {
    questionCourante: courante,
    questionApres: () => restantes[rang + 1] ?? null,
    rang: () => Math.min(dejaFaites + rang + 1, questions.length),
    total: () => questions.length,
    appliquer({ reponse, temps, reponsesProposees }) {
      const question = courante();
      rang += 1;
      surReponse({ question: question.id, reponse, temps, reponsesProposees });
      return { correction: null, etat: etat(), fin: courante() === null ? { terminee: true } : null };
    },
    etat,
    aRepondu: () => false,
  };
}

export function messageDuRendu({ test, partie, reponses, ecartees, versionContenu }) {
  const parQuestion = new Map(reponses.map((r) => [r.question, r]));
  return {
    mode: test.mode,
    partie,
    niveau: test.niveau.ID,
    versionContenu,
    reponses: test.questions.filter((id) => parQuestion.has(id)).map((id) => parQuestion.get(id)),
    // Une question retirée du test depuis ne compte plus, sinon le serveur refuserait l'envoi.
    ecartees: ecartees.filter((e) => test.questions.includes(e.question)),
  };
}

// « 2027-04-20 » → « 20 avril ».
export function dateLisible(jour) {
  const [, mois, numero] = /^\d{4}-(\d{2})-(\d{2})$/.exec(jour);
  return `${Number(numero) === 1 ? '1er' : Number(numero)} ${MOIS[Number(mois) - 1]}`;
}

export function texteDeLErreur(codeOuRejet) {
  const code = typeof codeOuRejet === 'string' ? codeOuRejet : codeOuRejet?.code;
  return REJETS_HORS_LIGNE.includes(code) ? 'horsLigne' : 'erreurServeur';
}
