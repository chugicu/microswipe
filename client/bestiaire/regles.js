// Règles pures du bestiaire (lot-210.md § 6.2 à § 6.7) : configuration, espèces d'une question, ordre du parcours, étagères, fioles stables, notions d'une fiche.
// Aucun nom d'onglet ni de colonne de faits ici : ils viennent des clés `bestiaire.*` des réglages du paquet.
import { formater } from '../jeu/ecran/regles-ecran.js';
import { lireChamps, lireEntier, lireListe, lireReferences, texte } from '../jeu/moteur/lecture.js';
import { contenuDeLaCarte, lireReglagesDuSwipe } from '../jeu/swipe/regles-swipe.js';
import { lireReglagesDuTri } from '../jeu/tri/regles-tri.js';

export const TEXTES_DU_BESTIAIRE = Object.freeze({
  familleSansNom: 'Famille {n}',
  fioleVide: 'Espèce pas encore rencontrée',
  fiolePleine: '{nom}, voir la fiche',
  especesDuNiveau: 'Les espèces de ce niveau',
  ficheSansNotion: 'Ses notions apparaîtront au fil du jeu.',
  libelleFiche: 'Fiche de {nom}',
  legendeProvisoire: 'Dessin provisoire : il se précisera au fil du jeu.',
  legendeVraie: 'Vue au microscope.',
});

export const CLES_DU_BESTIAIRE = Object.freeze({
  onglet: 'bestiaire.onglet',
  nom: 'bestiaire.colonne_nom',
  famille: 'bestiaire.colonne_famille',
  lien: 'bestiaire.colonne_lien',
  dessin: 'bestiaire.dessin',
});

export const MODES_DU_BESTIAIRE = Object.freeze(['campagne']);

// Codes des dessins au microscope (§ 6.17) et couleurs du Gram : les seules valeurs que la clé `bestiaire.dessin` peut citer.
export const CODES_DE_DESSIN = Object.freeze(['cocci', 'cocci-amas', 'cocci-chainette', 'diplocoque', 'bacille', 'coccobacille', 'spirale']);
export const COULEURS_DU_GRAM = Object.freeze(['positif', 'negatif']);

export const TYPES_DE_FIOLE = 5;
export const COULEURS_DE_LIQUIDE = 8;

const SEPARATEUR_DES_REPONSES = ' · ';
const OBLIGATOIRES = ['onglet', 'nom', 'famille', 'lien'];

const aPropriete = (objet, cle) => objet !== null && typeof objet === 'object' && Object.prototype.hasOwnProperty.call(objet, cle);
const estObjetSimple = (valeur) => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);

function gelerEnProfondeur(valeur) {
  if (valeur !== null && typeof valeur === 'object' && !(valeur instanceof Map) && !Object.isFrozen(valeur)) {
    Object.freeze(valeur);
    for (const enfant of Object.values(valeur)) gelerEnProfondeur(enfant);
  }
  return valeur;
}

// Table valeur → code, lue d'un objet JSON ; `null` si une entrée n'est pas permise. Une Map : une valeur du contenu peut valoir « __proto__ ».
function lireTable(objet, permises) {
  if (!estObjetSimple(objet)) return null;
  const table = new Map();
  for (const [valeur, code] of Object.entries(objet)) {
    if (typeof code !== 'string' || !permises.includes(code)) return null;
    table.set(texte(valeur), code);
  }
  return table;
}

function lireDessin(brut) {
  if (typeof brut !== 'string' || texte(brut) === '') return null;
  let lu;
  try {
    lu = JSON.parse(brut);
  } catch {
    return null;
  }
  if (!estObjetSimple(lu) || lu.v !== 1 || !estObjetSimple(lu.gram) || !estObjetSimple(lu.forme)) return null;
  const colonneGram = typeof lu.gram.colonne === 'string' ? texte(lu.gram.colonne) : '';
  const colonneForme = typeof lu.forme.colonne === 'string' ? texte(lu.forme.colonne) : '';
  if (colonneGram === '' || colonneForme === '') return null;
  const couleurs = lireTable(lu.gram.couleurs, COULEURS_DU_GRAM);
  const dessins = lireTable(lu.forme.dessins, CODES_DE_DESSIN);
  if (couleurs === null || dessins === null) return null;
  return Object.freeze({ gram: Object.freeze({ colonne: colonneGram, couleurs }), forme: Object.freeze({ colonne: colonneForme, dessins }) });
}

export function lireConfigurationDuBestiaire(reglages) {
  try {
    if (!estObjetSimple(reglages)) return null;
    const configuration = {};
    for (const role of OBLIGATOIRES) {
      const valeur = aPropriete(reglages, CLES_DU_BESTIAIRE[role]) ? texte(reglages[CLES_DU_BESTIAIRE[role]]) : '';
      if (valeur === '') return null;
      configuration[role] = valeur;
    }
    configuration.dessin = aPropriete(reglages, CLES_DU_BESTIAIRE.dessin) ? lireDessin(reglages[CLES_DU_BESTIAIRE.dessin]) : null;
    return Object.freeze(configuration);
  } catch {
    return null;
  }
}

const especesParIdDe = (index) => (index && index.especesParId instanceof Map ? index.especesParId : new Map());

// La seule ligne d'un fait ; aucune ou plusieurs → null (comme le moteur, lot 201).
function ligneDuFait(index, onglet, identifiant) {
  const lignes = index.faitsParCle.get(`${onglet}:${identifiant}`);
  return lignes && lignes.length === 1 ? lignes[0] : null;
}

export function especesDeLaQuestion({ idQuestion, index, config }) {
  try {
    const question = index.questionsParId.get(texte(idQuestion));
    if (!question) return [];
    const references = lireReferences(question.Fait);
    if (references === null) return [];
    const especes = especesParIdDe(index);
    const resultat = [];
    const vus = new Set();
    const ajouter = (espece, rang) => {
      const cle = `${rang}:${espece}`;
      if (!especes.has(espece) || vus.has(cle)) return;
      vus.add(cle);
      resultat.push(Object.freeze({ espece, rang }));
    };
    references.forEach(({ onglet, identifiant }, rang) => {
      if (onglet === config.onglet) {
        ajouter(identifiant, rang);
        return;
      }
      const ligne = ligneDuFait(index, onglet, identifiant);
      if (!ligne || !aPropriete(ligne, config.lien)) return;
      for (const espece of lireListe(texte(ligne[config.lien]))) ajouter(espece, rang);
    });
    return resultat;
  } catch {
    return [];
  }
}

export function especesDuNiveau({ idNiveau, index, config }) {
  const especes = [];
  for (const ligne of index.compositionParNiveau.get(texte(idNiveau)) ?? []) {
    for (const { espece } of especesDeLaQuestion({ idQuestion: ligne.Question, index, config })) {
      if (!especes.includes(espece)) especes.push(espece);
    }
  }
  return especes;
}

// Tri stable par Ordre croissant ; un Ordre illisible passe après les autres, dans l'ordre du paquet.
function trierParOrdre(lignes) {
  return lignes
    .map((ligne, position) => ({ ligne, position, ordre: lireEntier(ligne.Ordre) }))
    .sort((a, b) => {
      if (a.ordre === null && b.ordre === null) return a.position - b.position;
      if (a.ordre === null) return 1;
      if (b.ordre === null) return -1;
      return a.ordre - b.ordre || a.position - b.position;
    })
    .map(({ ligne }) => ligne);
}

export function ordreDuParcours({ index, config }) {
  const ordre = new Map();
  const noter = (espece) => {
    if (!ordre.has(espece)) ordre.set(espece, ordre.size);
  };
  for (const monde of trierParOrdre(index.mondes)) {
    const idMonde = texte(monde.ID);
    const niveaux = trierParOrdre(index.niveaux.filter((niveau) => texte(niveau.Monde) === idMonde));
    for (const niveau of niveaux) {
      for (const ligne of index.compositionParNiveau.get(texte(niveau.ID)) ?? []) {
        for (const { espece } of especesDeLaQuestion({ idQuestion: ligne.Question, index, config })) noter(espece);
      }
    }
  }
  for (const espece of especesParIdDe(index).keys()) noter(espece);
  return ordre;
}

const COLLATION = { sensitivity: 'base', numeric: true };

// `a` et `b` : { nom, espece }. À nom égal, l'identifiant départage.
export function comparerNoms(a, b) {
  const parNom = a.nom.localeCompare(b.nom, 'fr', COLLATION);
  if (parNom !== 0) return parNom;
  if (a.espece === b.espece) return 0;
  return a.espece < b.espece ? -1 : 1;
}

export function normaliser(t) {
  return texte(t)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// FNV-1a sur 32 bits, appliqué aux points de code.
export function empreinte(t) {
  let h = 2166136261;
  for (const caractere of String(t)) {
    h ^= caractere.codePointAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function fiolesDeLaFamille(especes) {
  const fioles = [];
  especes.forEach((espece, position) => {
    const h = empreinte(espece);
    let type = (h % TYPES_DE_FIOLE) + 1;
    let couleur = ((h >>> 8) % COULEURS_DE_LIQUIDE) + 1;
    if (position > 0) {
      const gauche = fioles[position - 1];
      while (type === gauche.type) type = (type % TYPES_DE_FIOLE) + 1;
      while (couleur === gauche.couleur) couleur = (couleur % COULEURS_DE_LIQUIDE) + 1;
    }
    fioles.push(Object.freeze({ type, couleur }));
  });
  return fioles;
}

// Nom et famille d'une espèce, si les deux colonnes sont servies et remplies ; sinon null (aucune fiole, choix 13).
function affichage(ligne, config) {
  if (!aPropriete(ligne, config.nom) || !aPropriete(ligne, config.famille)) return null;
  const nom = texte(ligne[config.nom]);
  const famille = texte(ligne[config.famille]);
  return nom === '' || famille === '' ? null : { nom, famille };
}

export function estAffichable({ espece, index, config }) {
  const ligne = especesParIdDe(index).get(espece);
  return Boolean(ligne && affichage(ligne, config));
}

export function modeleDesEtageres({ index, config, debloquees, familleConnue }) {
  const ordre = ordreDuParcours({ index, config });
  const familles = new Map(); // famille → { rang, especes: [{ espece, nom }] }
  for (const [espece, ligne] of especesParIdDe(index)) {
    const vu = affichage(ligne, config);
    if (!vu) continue;
    if (!familles.has(vu.famille)) familles.set(vu.famille, { rang: Infinity, especes: [] });
    const famille = familles.get(vu.famille);
    famille.rang = Math.min(famille.rang, ordre.get(espece) ?? Infinity);
    famille.especes.push({ espece, nom: vu.nom });
  }
  const etageres = [...familles.entries()]
    .map(([cle, f], position) => ({ cle, position, ...f }))
    .sort((a, b) => a.rang - b.rang || a.position - b.position)
    .map(({ cle, especes }, rang) => {
      const triees = [...especes].sort(comparerNoms);
      const fioles = fiolesDeLaFamille(triees.map((e) => e.espece));
      const nomConnu = familleConnue(cle) === true;
      return {
        cle,
        titre: nomConnu ? cle : formater(TEXTES_DU_BESTIAIRE.familleSansNom, { n: rang + 1 }),
        nomConnu,
        especes: triees.map(({ espece, nom }, i) => {
          const debloquee = debloquees.has(espece);
          return debloquee ? { espece, nom, debloquee, fiole: fioles[i] } : { espece, debloquee, fiole: fioles[i] };
        }),
      };
    });
  return gelerEnProfondeur(etageres);
}

// L'étagère et l'entrée d'une espèce dans un modèle d'étagères ; null si elle n'y est pas.
export function trouverLEspece(etageres, espece) {
  for (const etagere of etageres) {
    const entree = etagere.especes.find((e) => e.espece === espece);
    if (entree) return { etagere, entree };
  }
  return null;
}

// Le champ de la question au rang d'une rencontre, et la référence de ce rang.
function faitDeLaRencontre(index, rencontre) {
  const question = index.questionsParId.get(texte(rencontre.question));
  if (!question) return null;
  const references = lireReferences(question.Fait);
  if (references === null || !references[rencontre.rang]) return null;
  const champs = lireChamps(question.Champ, references.length);
  if (champs === null) return null;
  return { ...references[rencontre.rang], champ: champs[rencontre.rang] };
}

export function familleEstConnue({ famille, debloquees, niveauxJoues, index, config }) {
  try {
    const especes = especesParIdDe(index);
    for (const [espece, ligneDuBestiaire] of debloquees) {
      const ligne = especes.get(espece);
      if (!ligne || !aPropriete(ligne, config.famille) || texte(ligne[config.famille]) !== famille) continue;
      for (const rencontre of ligneDuBestiaire.rencontres ?? []) {
        const fait = faitDeLaRencontre(index, rencontre);
        if (fait && fait.onglet === config.onglet && fait.champ === config.famille) return true;
      }
    }
    const cherche = normaliser(famille);
    if (cherche === '') return false;
    for (const idNiveau of niveauxJoues) {
      const niveau = index.niveauxParId.get(texte(idNiveau));
      if (!niveau) continue;
      if (normaliser(niveau.Titre).includes(cherche)) return true;
      // Le titre d'un monde est sa colonne `Nom` (onglet Mondes).
      const monde = index.mondes.find((m) => texte(m.ID) === texte(niveau.Monde));
      if (monde && normaliser(monde.Nom).includes(cherche)) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function reponseDeLaRencontre(question, rang) {
  if (question.forme === 'unique') return question.attendu[0];
  if (question.forme === 'ensemble') return question.attendu.join(SEPARATEUR_DES_REPONSES);
  return question.attendu[rang];
}

// Ce que la question a montré du fait de rang `rang` : énoncé, carte du swipe, étiquette du Tri, puis nom du champ (choix 15).
function libelleDeLaRencontre({ question, rang, idNiveau, index }) {
  const ligne = index.questionsParId.get(question.id);
  const enonce = ligne ? texte(ligne['Énoncé']) : '';
  if (enonce !== '') return enonce;
  const fait = question.faits[rang];
  const niveau = index.niveauxParId.get(texte(idNiveau));
  if (question.mecanique === 'swipe' && niveau) {
    const reglagesSwipe = lireReglagesDuSwipe(niveau['Réglages']);
    if (reglagesSwipe.lisible) {
      const contenu = contenuDeLaCarte({ ligne, question: { ...question, faits: [fait] }, reglagesSwipe, index });
      if (contenu.lignes && contenu.lignes.length > 0) return contenu.lignes.join(SEPARATEUR_DES_REPONSES);
    }
  }
  if (question.mecanique === 'tri' && niveau) {
    const reglagesTri = lireReglagesDuTri(niveau['Réglages']);
    const entree = reglagesTri.lisible ? reglagesTri.etiquette.find((e) => e.onglet === fait.onglet) : undefined;
    const ligneFait = entree ? ligneDuFait(index, fait.onglet, fait.identifiant) : null;
    const valeur = ligneFait && aPropriete(ligneFait, entree.colonne) ? texte(ligneFait[entree.colonne]) : '';
    if (valeur !== '') return valeur;
  }
  return fait.champ;
}

// La question préparée d'une rencontre, si elle est encore dans le paquet et dans son niveau ; sinon null.
export function questionDeLaRencontre(rencontre, preparer) {
  let prepare;
  try {
    prepare = preparer(rencontre.niveau);
  } catch {
    return null;
  }
  const question = prepare && Array.isArray(prepare.questions) ? prepare.questions.find((q) => q.id === rencontre.question) : undefined;
  return question && question.faits[rencontre.rang] ? question : null;
}

export function notionsDeLEspece({ rencontres, index, preparer }) {
  const notions = [];
  for (const rencontre of rencontres ?? []) {
    try {
      const question = questionDeLaRencontre(rencontre, preparer);
      if (!question) continue;
      const reponse = reponseDeLaRencontre(question, rencontre.rang);
      if (typeof reponse !== 'string' || reponse === '') continue;
      const libelle = libelleDeLaRencontre({ question, rang: rencontre.rang, idNiveau: rencontre.niveau, index });
      if (notions.some((n) => n.libelle === libelle && n.reponse === reponse)) continue;
      notions.push(Object.freeze({ libelle, reponse }));
    } catch {
      // Une rencontre illisible ne donne aucune ligne.
    }
  }
  return Object.freeze(notions);
}

// Une rencontre de plus dans la ligne d'une espèce. Rend la même ligne si la rencontre y est déjà ; ne modifie rien de ce qu'elle reçoit.
export function fusionnerRencontre({ ligne, compte, espece, rencontre, rencontreeLe }) {
  const nouvelle = { question: rencontre.question, niveau: rencontre.niveau, rang: rencontre.rang };
  if (!ligne) return { compte, espece, rencontreeLe, rencontres: [nouvelle] };
  const deja = ligne.rencontres.some((r) => r.question === nouvelle.question && r.niveau === nouvelle.niveau && r.rang === nouvelle.rang);
  if (deja) return ligne;
  return { ...ligne, rencontres: [...ligne.rencontres.map((r) => ({ ...r })), nouvelle] };
}

// Les niveaux joués, triés et sans doublon ; rend le même tableau si le niveau y est déjà.
export function ajouterNiveauJoue(niveaux, idNiveau) {
  if (niveaux.includes(idNiveau)) return niveaux;
  return [...niveaux, idNiveau].sort();
}

export function especesAffichablesDuNiveau({ idNiveau, index, config, debloquees }) {
  const especes = especesParIdDe(index);
  return especesDuNiveau({ idNiveau, index, config })
    .filter((espece) => debloquees.has(espece))
    .map((espece) => ({ espece, vu: affichage(especes.get(espece), config) }))
    .filter(({ vu }) => vu !== null)
    .map(({ espece, vu }) => ({ espece, nom: vu.nom }))
    .sort(comparerNoms)
    .map(({ espece }) => espece);
}
