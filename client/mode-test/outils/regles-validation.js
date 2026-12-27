// Règles pures de la correction d'un fait et de la validation d'une question sur le téléphone (lot-316.md § 6.7).
// Ni page, ni réseau, ni stockage, ni heure, ni hasard : tout arrive par les paramètres.
import { TYPES_JOUABLES } from '../../jeu/moteur/constantes.js';
import { lireListe, lireReglagesDuNiveau, texte } from '../../jeu/moteur/lecture.js';
import { colonnesMontreesDe, registreDesMecaniques } from '../../jeu/ecran/mecaniques.js';
import { formater, preparerNiveauPourLeJeu } from '../../jeu/ecran/regles-ecran.js';
import { sourcesDe, texteDesSources } from '../../jeu/fin/regles-fin.js';
import { lireReglagesDuSwipe } from '../../jeu/swipe/regles-swipe.js';
import { etiquettesDuTri, lireReglagesDuTri } from '../../jeu/tri/regles-tri.js';
import {
  champValide, COLONNES_RESERVEES, couplesDe, effetSurLesInternes, indexModifie, motifsParNiveau, phrasesDesNiveaux, TEXTES_DES_OUTILS as T,
} from './regles-outils.js';

export const COLONNES_VUES_D_UNE_QUESTION = Object.freeze(['Énoncé', 'Réponse propre', 'Leurres', 'Explication', 'Mécanique', 'Fait', 'Champ']);
const COLONNES_DE_TEXTE_PROPRE = ['Réponse propre', 'Leurres', 'Explication'];
const LONGUEUR_MAX_DU_BOUTON = 40;
const STATUT_VALIDE = 'Validé';
const STATUT_A_CORRIGER = 'À corriger';

const aLeChamp = (objet, cle) => Object.prototype.hasOwnProperty.call(objet, cle);
export const cleDuFait = ({ onglet, identifiant }) => `${onglet}:${identifiant}`;
export const ligneDuFait = (index, fait) => index.faitsParCle.get(cleDuFait(fait))?.[0] ?? null;
const memeCouple = (a, b) => a.onglet === b.onglet && a.identifiant === b.identifiant && a.champ === b.champ;
const validable = (colonne) => colonne !== '' && colonne !== 'ID' && !COLONNES_RESERVEES.includes(colonne) && !colonne.includes(';');
// Même mise au propre que le serveur.
export const valeurSaisie = (brut) => String(brut ?? '').replace(/\r\n?/g, '\n').trim().replace(/\s*\n\s*/g, ' ');

// Les niveaux où le jeu pose vraiment la question, mondes invisibles compris.
export function niveauxQuiPosent(index, id, registre = registreDesMecaniques()) {
  const poses = [];
  for (const niveau of index.niveaux) {
    const idNiveau = texte(niveau.ID);
    if (!TYPES_JOUABLES.includes(texte(niveau.Type))) continue;
    if (!(index.compositionParNiveau.get(idNiveau) ?? []).some((l) => texte(l.Question) === id)) continue;
    const question = preparerNiveauPourLeJeu(index, idNiveau, registre).niveauPrepare.questions.find((q) => q.id === id);
    if (question && registre.has(question.mecanique)) poses.push({ niveau, question });
  }
  return poses;
}

// `null` si la mécanique d'un de ces niveaux ne dit pas ce qu'elle montre.
function colonnesDesPoses(index, id, poses) {
  const ligne = index.questionsParId.get(id);
  const colonnes = new Set();
  for (const { niveau, question } of poses) {
    const montrees = colonnesMontreesDe(question.mecanique, { question, ligne, niveau, index });
    if (montrees === null) return null;
    montrees.forEach((entree) => colonnes.add(entree));
  }
  return colonnes;
}

export function questionsTouchees(index, couple) {
  return [...index.questionsParId].filter(([, ligne]) => couplesDe(ligne).some((c) => memeCouple(c, couple))).map(([id]) => id);
}

// Les autres questions posées dans un niveau où elles montrent cette colonne de ce fait : la colonne ne sera plus servie.
export function questionsQuiMontrent(index, couple, registre = registreDesMecaniques()) {
  const touchees = new Set(questionsTouchees(index, couple));
  const entree = `${couple.onglet}:${couple.champ}`;
  return [...index.questionsParId].filter(([id, ligne]) => !touchees.has(id)
    && couplesDe(ligne).some((c) => cleDuFait(c) === cleDuFait(couple))
    && colonnesDesPoses(index, id, niveauxQuiPosent(index, id, registre))?.has(entree)).map(([id]) => id);
}

const comparer = (a, b) => a.localeCompare(b, 'fr', { numeric: true, sensitivity: 'base' });
const trier = (valeurs) => [...new Set(valeurs.map(texte).filter((v) => v !== ''))].sort(comparer);

export function valeursConnues(index, onglet, champ) {
  const tables = index.niveaux.flatMap((niveau) => Object.keys(lireReglagesDuNiveau(niveau['Réglages']).correspondances[`${onglet}:${champ}`] ?? {}));
  const lues = trier(tables);
  const presentes = [];
  for (const [cle, lignes] of index.faitsParCle) {
    if (cle.slice(0, cle.indexOf(':')) === onglet) presentes.push(...lignes.map((l) => l[champ]));
  }
  if (texte(index.reglages?.['bestiaire.onglet']) === onglet) presentes.push(...index.especes.map((l) => l[champ]));
  return { lues, autres: trier(presentes).filter((v) => !lues.includes(v)) };
}

// La réponse telle que le jeu la montre dans ce niveau : des lignes de texte.
function reponseDuNiveau(index, { niveau, question }) {
  if (question.mecanique === 'swipe') {
    const reglages = lireReglagesDuSwipe(niveau['Réglages']);
    const direction = reglages.lisible ? reglages.directions.find((d) => d.reponse === question.attendu[0]) : null;
    return [direction?.libelle ?? question.attendu[0]];
  }
  if (question.mecanique === 'tri') {
    const reglagesTri = lireReglagesDuTri(niveau['Réglages']);
    const etiquettes = reglagesTri.lisible ? etiquettesDuTri({ question, reglagesTri, index }).textes : undefined;
    return question.attendu.map((valeur, rang) => (etiquettes ? `${etiquettes[rang]} → ${valeur}` : valeur));
  }
  return [...question.attendu];
}

function reponsesDesPoses(index, poses) {
  const toutes = poses.map((pose) => ({ titre: texte(pose.niveau.Titre) || texte(pose.niveau.ID), lignes: reponseDuNiveau(index, pose) }));
  const toutesEgales = new Set(toutes.map((r) => JSON.stringify(r.lignes))).size === 1;
  return toutesEgales ? [{ titre: '', lignes: toutes[0].lignes }] : toutes;
}

// `Page`, ou `Pages CASFM` si `Page` est vide : le même choix que sourcesDe.
const colonneDeLaPage = (ligne) => (texte(ligne.Page) !== '' ? 'Page' : 'Pages CASFM');

export function ceQueLaQuestionMontre(index, id, registre = registreDesMecaniques()) {
  const ligne = index.questionsParId.get(id);
  if (!ligne) return null;
  const poses = niveauxQuiPosent(index, id, registre);
  if (poses.length === 0) return null;
  const montrees = colonnesDesPoses(index, id, poses);
  if (montrees === null) return null;
  const couples = couplesDe(ligne);
  const faits = [];
  const alertes = [];
  const alerter = (porteur) => {
    if (texte(porteur.Statut) === STATUT_A_CORRIGER) alertes.push(texte(porteur['Commentaire du validateur']));
  };
  alerter(ligne);
  for (const fait of new Map(couples.map((c) => [cleDuFait(c), c])).values()) {
    const porteur = ligneDuFait(index, fait);
    if (!porteur) return null;
    alerter(porteur);
    const testees = couples.filter((c) => cleDuFait(c) === cleDuFait(fait)).map((c) => c.champ);
    const demandees = [...montrees].filter((e) => e.startsWith(`${fait.onglet}:`)).map((e) => e.slice(fait.onglet.length + 1));
    const colonnes = {};
    for (const colonne of [...demandees, ...testees, 'Source', colonneDeLaPage(porteur)]) {
      if (!validable(colonne) || !aLeChamp(porteur, colonne)) continue;
      if (texte(porteur[colonne]) === '' && !testees.includes(colonne)) continue;
      colonnes[colonne] = String(porteur[colonne]);
    }
    faits.push({ fait: cleDuFait(fait), colonnes });
  }
  const question = Object.fromEntries(COLONNES_VUES_D_UNE_QUESTION.map((nom) => [nom, String(ligne[nom] ?? '')]));
  return {
    vu: { question, faits },
    reponses: reponsesDesPoses(index, poses),
    sources: sourcesDe({ question: poses[0].question, index }),
    alertes: [...new Set(alertes)],
  };
}

const coupure = (cle) => cle.indexOf(':');
const faitDeLaCle = (cle) => ({ onglet: cle.slice(0, coupure(cle)), identifiant: cle.slice(coupure(cle) + 1) });

export function resteAValider(index, id, registre = registreDesMecaniques()) {
  const montre = ceQueLaQuestionMontre(index, id, registre);
  if (montre === null) return false;
  if (texte(index.questionsParId.get(id).Statut) !== STATUT_VALIDE) return true;
  return montre.vu.faits.some(({ fait, colonnes }) => {
    const porteur = ligneDuFait(index, faitDeLaCle(fait));
    return Object.keys(colonnes).some((colonne) => !champValide(porteur, colonne));
  });
}

// `vues` : les questions de la partie dans l'ordre du jeu ; on repart de `apres` et on revient au début.
export function prochaineAValider({ vues, index, apres = null, passees = new Set(), registre = registreDesMecaniques() }) {
  const rang = vues.indexOf(apres);
  const suite = [...vues.slice(rang + 1), ...vues.slice(0, rang + 1)];
  return suite.find((id) => id !== apres && !passees.has(id) && resteAValider(index, id, registre)) ?? null;
}

// L'index tel qu'il sera une fois la question validée.
export function indexApresValidation(index, id, registre = registreDesMecaniques()) {
  const montre = ceQueLaQuestionMontre(index, id, registre);
  if (montre === null) return index;
  const faits = new Map();
  for (const { fait, colonnes } of montre.vu.faits) {
    const porteur = ligneDuFait(index, faitDeLaCle(fait));
    if (texte(porteur.Statut) === STATUT_VALIDE) continue;
    faits.set(fait, { ...porteur, 'Champs validés': [...new Set([...lireListe(porteur['Champs validés']), ...Object.keys(colonnes)])].join(';') });
  }
  const ligne = { ...index.questionsParId.get(id), Statut: STATUT_VALIDE };
  return indexModifie(index, { questions: new Map([[id, { ligne }]]), faits });
}

const estServie = (index, id) => index.etatDesQuestions?.[id]?.servie === true;

export function quiReviennent(index, id, registre = registreDesMecaniques()) {
  const apres = indexApresValidation(index, id, registre);
  return [...index.questionsParId.keys()].filter((autre) => autre !== id && !estServie(index, autre) && estServie(apres, autre));
}

// Les codes qui disent pourquoi aucun niveau ne pose la question.
export function motifsNullePart(index, id, registre = registreDesMecaniques()) {
  const duJeu = [...motifsParNiveau(index, id, registre).values()].filter((motif) => motif !== null);
  return [...new Set([...duJeu, ...(index.etatDesQuestions?.[id]?.motifs ?? [])])];
}

export function resumeDeLaCorrection({ index, couple, apres, registre = registreDesMecaniques() }) {
  const touchees = questionsTouchees(index, couple);
  const montrent = questionsQuiMontrent(index, couple, registre);
  const porteur = ligneDuFait(index, couple);
  const corrige = indexModifie(index, { faits: new Map([[cleDuFait(couple), { ...porteur, [couple.champ]: apres }]]) });
  return {
    touchees,
    montrent,
    aRelire: touchees.filter((id) => COLONNES_DE_TEXTE_PROPRE.some((c) => texte(index.questionsParId.get(id)[c]) !== '')),
    plusPosees: touchees.filter((id) => niveauxQuiPosent(index, id, registre).length > 0 && niveauxQuiPosent(corrige, id, registre).length === 0),
    effet: effetSurLesInternes(index, [...touchees, ...montrent]),
  };
}

// Phrase au singulier (clé suivie de « Une ») ou au pluriel ; rien pour zéro.
const phraseDuNombre = (cle, n) => (n === 0 ? null : formater(T[n === 1 ? `${cle}Une` : cle], { n }));

export function phrasesDeLaCorrection(resume, index) {
  return [
    phraseDuNombre('touche', resume.touchees.length),
    phraseDuNombre('montreesAussi', resume.montrent.length),
    phraseDuNombre('aRelire', resume.aRelire.length),
    phraseDuNombre('plusPoseesNullePart', resume.plusPosees.length),
    ...phrasesDesNiveaux(resume.effet, index),
  ].filter((phrase) => phrase !== null).join(' ');
}

export function libelleDuBoutonValider(sources) {
  if (sources.length !== 1) return T.valider;
  const libelle = formater(T.boutonValiderSource, { source: texteDesSources(sources) });
  return libelle.length <= LONGUEUR_MAX_DU_BOUTON ? libelle : T.valider;
}

const ligneDEcran = (libelle, valeur, gras = false) => ({ libelle, valeur: valeur === '' ? T.vide : valeur, gras });

// La source et la page du fait, telles que le jeu les écrit, ou à défaut telles que la ligne les porte.
function mentionDuFait(index, fait, colonnes) {
  const mention = texteDesSources(sourcesDe({ question: { faits: [fait] }, index }));
  if (mention !== '') return mention;
  return [colonnes.Source, colonnes.Page ?? colonnes['Pages CASFM']].map(texte).filter((v) => v !== '').join(', ') || T.sansSource;
}

// Tout ce que l'écran « Valider » affiche, dans l'ordre ; `null` si aucun niveau ne pose la question.
export function ecranDeValidation(index, id, registre = registreDesMecaniques()) {
  const montre = ceQueLaQuestionMontre(index, id, registre);
  if (montre === null) return null;
  const ligne = index.questionsParId.get(id);
  const couples = couplesDe(ligne);
  const lignes = [ligneDEcran('Énoncé', texte(ligne['Énoncé']))];
  for (const { titre, lignes: reponse } of montre.reponses) {
    lignes.push(ligneDEcran(titre === '' ? T.reponseDansLeJeu : formater(T.reponseDansLeNiveau, { titre }), reponse.join('\n'), true));
  }
  const leurres = lireListe(ligne.Leurres);
  if (leurres.length > 0) lignes.push(ligneDEcran('Leurres', leurres.join('\n')));
  lignes.push(ligneDEcran('Explication', texte(ligne.Explication)));
  const affichees = montre.reponses.flatMap((r) => r.lignes);
  const propres = lireListe(ligne['Réponse propre']);
  if (propres.length > 0 && !propres.every((p) => affichees.some((a) => a === p || a.endsWith(`→ ${p}`)))) {
    lignes.push(ligneDEcran('Réponse propre', texte(ligne['Réponse propre']), true));
  }
  const faits = montre.vu.faits.map(({ fait, colonnes }) => {
    const reference = faitDeLaCle(fait);
    const porteur = ligneDuFait(index, reference);
    const testees = couples.filter((c) => cleDuFait(c) === fait).map((c) => c.champ);
    const duFait = Object.entries(colonnes)
      .filter(([colonne]) => !['Source', 'Page', 'Pages CASFM'].includes(colonne))
      .map(([colonne, valeur]) => ligneDEcran(colonne, texte(valeur), testees.includes(colonne)));
    duFait.push(ligneDEcran(T.champSource, mentionDuFait(index, reference, colonnes)));
    const autres = Object.entries(porteur)
      .filter(([colonne, valeur]) => colonne !== 'ID' && !aLeChamp(colonnes, colonne) && texte(valeur) !== '')
      .map(([colonne, valeur]) => ligneDEcran(colonne, texte(valeur)));
    return { titre: `${reference.onglet} · ${reference.identifiant}`, lignes: duFait, autres };
  });
  const apres = indexApresValidation(index, id, registre);
  const reviennent = quiReviennent(index, id, registre).length;
  return {
    vu: montre.vu,
    alertes: montre.alertes.map((commentaire) => formater(T.noteACorriger, { commentaire }).trim()),
    lignes,
    faits,
    reviennentAussi: phraseDuNombre('reviennentAussi', reviennent) ?? '',
    resteHorsJeu: estServie(apres, id) ? '' : formater(T.resteHorsJeu, { motifs: (apres.etatDesQuestions?.[id]?.motifs ?? []).join(', ') }),
    libelleBouton: libelleDuBoutonValider(montre.sources),
  };
}
