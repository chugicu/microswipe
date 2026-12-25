// Règles pures de la fin de niveau (lot-207.md § 6.2 à § 6.7) : textes, explication et source, re-test, modèle de l'écran de fin, séquence et revue.
// Aucun accès à la page ; le hasard, l'horloge et la lecture des jetons viennent de l'appelant.

import { appliquerReTest } from '../moteur/conduite.js';
import { POURCENT } from '../moteur/constantes.js';
import { texte } from '../moteur/lecture.js';
import { preparerNiveau } from '../moteur/niveau.js';
import { questionsARetester } from '../moteur/partie.js';
import { emetteurDuJeu } from '../moteur/evenements.js';
import { modeleDeLaFiche } from '../../fiche/regles-fiche.js';
import { ORDRE_DE_REMPLISSAGE } from '../../design/etoiles.js';
import { formater } from '../ecran/regles-ecran.js';
import { aspectDeColonie } from '../../carte/regles-carte.js';
import { placerColonies } from '../../carte/regles-strie.js';
import { contenuDeLaCarte, lireReglagesDuSwipe } from '../swipe/regles-swipe.js';

export const TEXTES_DE_LA_FIN = Object.freeze({
  touchePourContinuer: 'Touche pour continuer',
  source: '{source}, p. {page}',
  intercalaireTitre: 'Tes erreurs reviennent',
  intercalaireTexte: '{n} questions à revoir. Hors score : ton résultat ne change pas.',
  intercalaireTexteUn: 'Une question à revoir. Hors score : ton résultat ne change pas.',
  intercalaireBouton: "C'est parti",
  consigneReTest: 'Re-test · hors score',
  libelleEcranFin: 'Fin du niveau : {titre}',
  libelleEcranFinSansTitre: 'Fin du niveau',
  score: '{p} %',
  bonnesReponses: '{n} bonnes réponses sur {t}',
  bonnesReponsesUn: '{n} bonne réponse sur {t}',
  bossReussi: 'Boss réussi',
  bossPasEncore: 'Pas encore',
  reTest: 'Re-test : {j} sur {t} justes',
  reTestUn: 'Re-test : {j} sur 1 juste',
  etoiles: '{n} étoiles sur 3',
  etoilesUn: '{n} étoile sur 3',
  continuer: 'Continuer',
  rejouer: 'Rejouer',
  revoir: 'Revoir les explications',
  revueTitre: 'Explications',
  revueQuestion: 'Question {r}',
  revueJuste: 'Juste',
  revueFaux: 'Faux',
  revuePartielle: 'En partie',
});

const aPropriete = (objet, cle) => objet !== null && typeof objet === 'object' && Object.prototype.hasOwnProperty.call(objet, cle);

// --- Explication et source (§ 6.3) ---

// Seule la colonne `Explication` de la question compte : jamais une colonne de fait (décision 3).
export function explicationDe({ ligne } = {}) {
  if (!ligne || !aPropriete(ligne, 'Explication')) return null;
  const t = texte(ligne.Explication);
  return t === '' ? null : t;
}

// Une mention par fait, dans l'ordre, sans doublon ; jamais une page sans son référentiel.
export function sourcesDe({ question, index }) {
  const mentions = [];
  const vues = new Set();
  for (const fait of question?.faits ?? []) {
    const lignes = index?.faitsParCle?.get(`${fait.onglet}:${fait.identifiant}`);
    const ligne = lignes ? lignes[0] : undefined;
    if (!ligne) continue;
    const idSource = texte(ligne.Source);
    if (idSource === '') continue;
    const ligneDeSource = index?.sourcesParId?.get(idSource);
    if (!ligneDeSource) continue;
    const nom = texte(ligneDeSource.Source);
    if (nom === '') continue;
    const version = texte(ligneDeSource.Version);
    const source = version === '' ? nom : `${nom} ${version}`;
    // `Page`, à défaut `Pages CASFM` ; aucune autre colonne n'est lue.
    const page = aPropriete(ligne, 'Page') && texte(ligne.Page) !== '' ? texte(ligne.Page) : texte(ligne['Pages CASFM']);
    const cle = `${source}\u0000${page}`;
    if (vues.has(cle)) continue;
    vues.add(cle);
    mentions.push({ source, page });
  }
  return mentions;
}

export function texteDesSources(sources) {
  return (sources ?? [])
    .map(({ source, page }) => (texte(page) === '' ? source : formater(TEXTES_DE_LA_FIN.source, { source, page })))
    .join(' · ');
}

// --- Re-test (§ 6.5) ---

// Jamais au boss, quel que soit `reTestAutorise` (décision 12).
export function reTestsDeLaPartie(etat) {
  if (!etat || etat.type === 'boss') return [];
  return questionsARetester(etat);
}

// Même forme que le déroulé de la partie (lot 204), sur la liste `ids` ; la partie elle-même ne change jamais.
export function creerDerouleDuReTest(etat, ids, appliquer = appliquerReTest, emetteur = emetteurDuJeu) {
  let courant = etat;
  const joues = [];
  const resultats = [];
  const idCourant = () => ids.find((id) => !joues.includes(id)) ?? null;
  const questionDe = (id) => (id === null ? null : courant.questions.find((q) => q.id === id) ?? null);
  return {
    questionCourante: () => questionDe(idCourant()),
    questionApres: () => {
      const i = ids.indexOf(idCourant());
      return i < 0 ? null : questionDe(ids[i + 1] ?? null);
    },
    rang: () => Math.min(joues.length + 1, ids.length),
    total: () => ids.length,
    appliquer(saisie) {
      const id = idCourant();
      const resultat = appliquer(courant, id, saisie, emetteur);
      courant = resultat.etat;
      joues.push(id);
      resultats.push({ question: questionDe(id), resultat: resultat.correction.resultat });
      return { correction: resultat.correction, fin: null, etat: courant };
    },
    etat: () => courant,
    aRepondu: () => false,
    resultats: () => resultats.map((r) => ({ ...r })),
  };
}

export function bilanDuReTest(resultats) {
  if (!Array.isArray(resultats) || resultats.length === 0) return null;
  return { justes: resultats.filter((r) => r.resultat === 1).length, total: resultats.length };
}

// --- Modèle de l'écran de fin (§ 6.6) ---

const unOuPlus = (n) => n <= 1;

// La gélose de la fin : vue schématique du monde (même strie et mêmes colonies que la carte), statique.
// Colonies faites jusqu'au niveau joué (courant), cercles pointillés pour les suivantes, boss au bout. null si le niveau n'est dans aucun monde.
const NIVEAUX_MAX_DU_SCHEMA = 12;

export function schemaDuMonde({ etat, idNiveau }) {
  const mondes = Array.isArray(etat?.mondes) ? etat.mondes : [];
  const numero = mondes.findIndex((m) => m.niveaux.some((n) => n.niveau === idNiveau));
  if (numero < 0) return null;
  const niveaux = mondes[numero].niveaux.slice(0, NIVEAUX_MAX_DU_SCHEMA);
  const rang = niveaux.findIndex((n) => n.niveau === idNiveau) + 1;
  if (rang < 1) return null;
  const { d, points } = placerColonies(niveaux.length, (numero + 1) % 2 === 0);
  return Object.freeze({
    d,
    trace: rang === points.length ? 1 : (rang - 1) / (points.length - 1),
    points: Object.freeze(points.map((p, i) => Object.freeze({
      x: p.x,
      y: p.y,
      etat: i === rang - 1 ? 'courant' : i < rang - 1 ? 'fait' : 'avenir',
      boss: i === points.length - 1,
      aspect: i === points.length - 1 ? 'boss' : aspectDeColonie(i + 1, niveaux[i]?.type),
    }))),
  });
}

export function modeleDeLaFin({ fin, etat, contexte = {}, source = null, bilan = null, deblocage = null, action = null }) {
  if (!fin) return null;
  const T = TEXTES_DE_LA_FIN;
  const boss = etat?.type === 'boss';
  let fiche = null;
  if (source?.etat && source?.index) {
    try {
      fiche = modeleDeLaFiche({ etat: source.etat, index: source.index, idNiveau: contexte.niveau, preparer: (id) => preparerNiveau(source.index, id) });
    } catch {
      fiche = null;
    }
  }
  const titre = texte(fiche?.titre ?? contexte.titre);
  const bonnes = (fin.resultats ?? []).filter((r) => r.resultat === 1).length;
  const total = fin.questionsDeLaPartie;
  let detail;
  if (boss) detail = fin.reussi ? T.bossReussi : T.bossPasEncore;
  else detail = formater(unOuPlus(bonnes) ? T.bonnesReponsesUn : T.bonnesReponses, { n: bonnes, t: total });
  const index = source?.index;
  const revue = !!index && (etat?.questions ?? []).some((q) => explicationDe({ ligne: index.questionsParId.get(q.id) }) !== null);
  return Object.freeze({
    boss,
    scotch: fiche?.scotch ?? '',
    milieu: fiche?.milieu ?? 'neutre',
    objet: fiche?.objet ?? null,
    aspect: fiche?.medaillon?.aspect ?? null,
    schema: boss || !etat ? null : schemaDuMonde({ etat: source?.etat, idNiveau: contexte.niveau }),
    titre,
    etoiles: boss || etat?.modeTest === true ? null : fin.etoiles,
    score: formater(T.score, { p: Math.round(fin.score * POURCENT) }),
    detail,
    reTest: bilan ? formater(bilan.total === 1 ? T.reTestUn : T.reTest, { j: bilan.justes, t: bilan.total }) : null,
    deblocage: typeof deblocage === 'string' && deblocage !== '' ? deblocage : null,
    revue,
    // Lot 211 : l'action propre (bouton « Nouvelle nuance »), ou null ; elle n'est pas gelée (elle porte sa fonction `ouvrir`).
    action: action && typeof action === 'object' ? action : null,
    libelle: titre === '' ? T.libelleEcranFinSansTitre : formater(T.libelleEcranFin, { titre }),
  });
}

export function libelleDuTrio(nombre) {
  return formater(nombre <= 1 ? TEXTES_DE_LA_FIN.etoilesUn : TEXTES_DE_LA_FIN.etoiles, { n: nombre });
}

// --- Séquence (§ 6.6) : pure ; `durees` = valeurs en ms des jetons du § 6.1, `elements` = ce qui s'anime. ---

export const JETONS_DE_LA_SEQUENCE = Object.freeze([
  '--fin-fondu', '--fin-colonie-debut', '--fin-colonie-duree', '--fin-colonie-echelle-depart', '--fin-colonie-echelle-rebond',
  '--fin-etoile-gauche-debut', '--fin-etoile-droite-debut', '--fin-etoile-milieu-debut', '--fin-etoile-milieu-duree', '--fin-etoile-milieu-echelle-pic', '--fin-etoile-duree', '--fin-etoile-echelle-depart',
  '--fin-score-debut', '--fin-score-duree', '--fin-deblocage-debut', '--fin-deblocage-duree', '--fin-deplacement-score',
]);

const POINT_DU_REBOND = 0.7;

export function etapesDeLaFin(modele, { elements = {}, valeurs }) {
  const v = valeurs;
  const etapes = [];
  if (elements.ecran) {
    etapes.push({ element: elements.ecran, debut: 0, duree: v['--fin-fondu'], images: [{ opacity: 0 }, { opacity: 1 }], courbe: 'courbe-sortie' });
  }
  if (elements.colonie) {
    etapes.push({
      element: elements.colonie,
      debut: v['--fin-colonie-debut'],
      duree: v['--fin-colonie-duree'],
      images: [
        { transform: `scale(${v['--fin-colonie-echelle-depart']})` },
        { transform: `scale(${v['--fin-colonie-echelle-rebond']})`, offset: POINT_DU_REBOND },
        { transform: 'scale(1)' },
      ],
      courbe: 'courbe-rebond',
    });
  }
  const nombre = modele?.etoiles ?? 0;
  ORDRE_DE_REMPLISSAGE.slice(0, nombre).forEach((place) => {
    const element = elements.etoiles?.[place];
    if (!element) return;
    if (place === 'milieu') {
      // Achèvement ultime : plus lente, elle grossit jusqu'au pic avant de revenir à sa taille.
      etapes.push({
        element,
        debut: v['--fin-etoile-milieu-debut'],
        duree: v['--fin-etoile-milieu-duree'],
        images: [
          { opacity: 0, transform: `scale(${v['--fin-etoile-echelle-depart']})` },
          { opacity: 1, transform: `scale(${v['--fin-etoile-milieu-echelle-pic']})`, offset: 0.6 },
          { opacity: 1, transform: 'scale(1)' },
        ],
        courbe: 'courbe-sortie',
      });
      return;
    }
    etapes.push({
      element,
      debut: v[`--fin-etoile-${place}-debut`],
      duree: v['--fin-etoile-duree'],
      images: [{ opacity: 0, transform: `scale(${v['--fin-etoile-echelle-depart']})` }, { opacity: 1, transform: 'scale(1)' }],
      courbe: 'courbe-rebond',
    });
  });
  const monte = (element, debut, duree) => ({
    element,
    debut,
    duree,
    images: [{ opacity: 0, transform: `translateY(${v['--fin-deplacement-score']}px)` }, { opacity: 1, transform: 'translateY(0)' }],
    courbe: 'courbe-sortie',
  });
  if (elements.score) etapes.push(monte(elements.score, v['--fin-score-debut'], v['--fin-score-duree']));
  if (elements.deblocage && modele?.deblocage) etapes.push(monte(elements.deblocage, v['--fin-deblocage-debut'], v['--fin-deblocage-duree']));
  return etapes;
}

// --- Revue des explications (§ 6.7) ---

export function titreDeLaQuestion({ question, ligne, index, etat, rang }) {
  const enonce = ligne && aPropriete(ligne, 'Énoncé') ? texte(ligne['Énoncé']) : '';
  if (enonce !== '') return enonce;
  if (question.mecanique === 'swipe') {
    const niveau = index.niveauxParId.get(texte(etat.niveau));
    const reglages = lireReglagesDuSwipe(niveau?.['Réglages']);
    const carte = reglages?.lisible ? contenuDeLaCarte({ ligne, question, reglagesSwipe: reglages, index }) : null;
    if (carte && Array.isArray(carte.lignes) && carte.lignes.length > 0) return carte.lignes.join(' · ');
  }
  return formater(TEXTES_DE_LA_FIN.revueQuestion, { r: rang });
}

export function modeleDeLaRevue({ etat, index, resultats }) {
  const entrees = [];
  (etat?.questions ?? []).forEach((question, i) => {
    const ligne = index.questionsParId.get(question.id);
    const explication = explicationDe({ ligne });
    if (explication === null) return;
    const rang = i + 1;
    const resultat = (resultats ?? []).find((r) => r.question === question.id)?.resultat ?? etat.reponses?.[i]?.resultat ?? 0;
    entrees.push(Object.freeze({
      rang,
      idQuestion: question.id,
      titre: titreDeLaQuestion({ question, ligne, index, etat, rang }),
      marque: resultat === 1 ? 'juste' : resultat <= 0 ? 'faux' : 'partielle',
      explication,
      sources: sourcesDe({ question, index }),
    }));
  });
  return entrees;
}

// --- Boutons de l'écran de fin (§ 6.6) : sans page, pour que la garde du rechargement se teste ---

// `liberer` n'est appelé qu'une fois, en quittant l'écran de fin ; Rejouer le libère avant de relancer le niveau.
export function creerActionsDeFin({ liberer, lancer, contexte = {}, fermerEcran, service }) {
  let libere = false;
  let ferme = false;
  const libererUneFois = () => {
    if (libere) return;
    libere = true;
    liberer();
  };
  return {
    continuer() {
      if (ferme) return;
      ferme = true;
      service.fermer();
      fermerEcran();
      libererUneFois();
    },
    // Par Retour, c'est le routeur qui ferme l'écran.
    retour() {
      ferme = true;
      service.fermer();
      libererUneFois();
    },
    rejouer() {
      service.fermer();
      libererUneFois();
      lancer({ niveau: contexte.niveau, monde: contexte.monde, type: contexte.type });
    },
  };
}
