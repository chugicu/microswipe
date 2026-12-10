// Règles pures de la carte (lot 202 § 6.5) : textes, libellés, aspects, objet du monde et modèle de la carte à dessiner depuis un état et un index.
// Aucun monde, niveau ni texte de contenu n'est écrit ici : tout vient de l'état (lot 208) et de l'index du paquet (lot 201).
import { lireEntier, texte } from '../jeu/moteur/lecture.js';
import { MILIEUX } from '../design/milieux.js';
import { OBJETS_DE_PAILLASSE } from '../design/objets.js';
import { placerColonies } from './regles-strie.js';

export const TEXTES_DE_LA_CARTE = Object.freeze({
  tousLesMondes: 'Tous les mondes',
  monde: 'Monde {n}',
  mondeEtNom: 'Monde {n} · {nom}',
  mondeMaitrise: 'Monde {n} · maîtrisé',
  suffixeInvisible: ' · invisible',
  couvercle: 'Réussis le boss du monde {n} pour l\'ouvrir.',
  couvercleSansNumero: 'Réussis le boss du monde précédent pour l\'ouvrir.',
  pastilleMaitrise: '★ Maîtrisé',
  pastilleEnCours: '★ {etoiles} · en cours',
  pastilleOuvert: 'Ouvert',
  // Avec le total d'étoiles du monde (3 par niveau), quand la source montre les étoiles.
  pastilleMaitriseTotal: '★ {etoiles} / {total} · Maîtrisé',
  pastilleEnCoursTotal: '★ {etoiles} / {total} · en cours',
  pastilleOuvertTotal: '★ {etoiles} / {total} · Ouvert',
  pastilleFerme: 'Fermé',
  niveauVerrouilleAnnonce: 'Réussis le niveau précédent',
  niveauPasPretAnnonce: "Ce niveau n'est pas encore prêt.",
  jouer: 'Jouer',
  etoilesDuBoss: '★ {etoiles} / {requises}',
  scoreDuBoss: '{pourcentage} %',
  niveau: 'Niveau {k}',
  boss: 'Boss',
  etatReussi: 'réussi',
  etatOuvert: 'ouvert',
  etatVerrouille: 'verrouillé',
  etatMondeMaitrise: 'maîtrisé',
  etatMondeEnCours: 'en cours, {etoiles}',
  etatMondeOuvert: 'ouvert',
  etatMondeFerme: 'fermé',
});

export const LIBELLES_DES_MECANIQUES = Object.freeze({ swipe: 'Swipe', qcu: 'QCU', qcm: 'QCM', tri: 'Tri', intrus: 'Intrus' });
const LIBELLE_DE_SECOURS = 'Jeu';

export function libelleDeMecanique(valeur) {
  return typeof valeur === 'string' && Object.hasOwn(LIBELLES_DES_MECANIQUES, valeur) ? LIBELLES_DES_MECANIQUES[valeur] : LIBELLE_DE_SECOURS;
}

export const ASPECTS = Object.freeze(['lisse', 'muqueuse', 'rugueuse']);

// L'aspect suit le rang du niveau dans son monde, jamais la mécanique (design system § 10.3).
export function aspectDeColonie(rang, type) {
  if (type === 'boss') return 'boss';
  return ASPECTS[(rang - 1) % ASPECTS.length];
}

// Décision 12 : l'objet suit la colonne Ordre du monde (pas son rang), sauf Ordre illisible.
export function objetDuMonde(ordre, rang) {
  const lu = lireEntier(ordre);
  const n = lu !== null && lu >= 1 ? lu : rang;
  return OBJETS_DE_PAILLASSE[(n - 1) % OBJETS_DE_PAILLASSE.length].nom;
}

const NIVEAUX_MAX = 12;
const POURCENT = 100;
const remplir = (modele, valeurs) => modele.replace(/\{(\w+)\}/g, (_, cle) => String(valeurs[cle]));
const pluriel = (n, mot) => `${n} ${mot}${n >= 2 ? 's' : ''}`;
const nombreDEtoiles = (n) => pluriel(n, 'étoile');

function pourcentage(meilleurScore) {
  return Math.round(meilleurScore * POURCENT);
}

// « Niveau 4 : Titre, réussi, 2 étoiles » ; le titre seulement hors du verrouillé, s'il existe.
function libelleDuNiveau({ k, titre, etat, etoiles, test }) {
  let libelle = remplir(TEXTES_DE_LA_CARTE.niveau, { k });
  if (etat !== 'verrouille' && titre) libelle += ` : ${titre}`;
  libelle += `, ${etatEnTexte(etat)}`;
  if (etat === 'reussi' && !test) libelle += `, ${nombreDEtoiles(etoiles)}`;
  return libelle;
}

function libelleDuBoss({ titre, etat, score, test }) {
  let libelle = TEXTES_DE_LA_CARTE.boss;
  if (etat !== 'verrouille' && titre) libelle += ` : ${titre}`;
  libelle += `, ${etatEnTexte(etat)}`;
  if (etat === 'reussi' && !test && score !== null) libelle += `, ${remplir(TEXTES_DE_LA_CARTE.scoreDuBoss, { pourcentage: score })}`;
  return libelle;
}

function etatEnTexte(etat) {
  if (etat === 'reussi') return TEXTES_DE_LA_CARTE.etatReussi;
  if (etat === 'ouvert') return TEXTES_DE_LA_CARTE.etatOuvert;
  return TEXTES_DE_LA_CARTE.etatVerrouille;
}

// Dessin et accompagnement d'un point (tableau du § 6.5, règle 7) ; `courant` : c'est le niveau courant de la carte.
function dessinDuPoint({ boss, etat, type, courant, test }) {
  if (boss) {
    if (etat === 'reussi') return test ? 'boss-ouvert-test' : 'boss-reussi';
    if (etat === 'ouvert') return test ? 'boss-ouvert-test' : 'boss-ouvert';
    return 'boss-verrou';
  }
  if (etat === 'reussi') return 'colonie';
  if (etat === 'ouvert') return test ? 'ouvert-test' : courant ? 'courant' : 'ouvert';
  // Lot 211 : une révélation verrouillée ne se distingue pas d'un autre niveau (le dessin `verrou-loupe` n'est plus produit).
  void type;
  return 'verrou';
}

function libelleDuMonde(numero, nom, etatDuMonde) {
  const base = nom ? remplir(TEXTES_DE_LA_CARTE.mondeEtNom, { n: numero, nom }) : remplir(TEXTES_DE_LA_CARTE.monde, { n: numero });
  return `${base}, ${etatDuMonde}`;
}

function modeleDuMonde({ monde, rang, index, etat, test, anomalies, etoilesVisibles }) {
  const ligne = index?.mondes?.find((l) => texte(l.ID) === texte(monde.monde)) ?? null;
  const nom = ligne ? texte(ligne.Nom) : '';
  const cleDuMilieu = ligne ? texte(ligne.Milieu) : '';
  const milieu = Object.hasOwn(MILIEUX, cleDuMilieu) ? cleDuMilieu : 'neutre';
  const miroir = rang % 2 === 0;
  const maitrise = monde.maitrise === true;
  const ouvert = monde.ouvert === true || test;

  // Textes du monde.
  let scotch = maitrise ? remplir(TEXTES_DE_LA_CARTE.mondeMaitrise, { n: rang }) : nom ? remplir(TEXTES_DE_LA_CARTE.mondeEtNom, { n: rang, nom }) : remplir(TEXTES_DE_LA_CARTE.monde, { n: rang });
  if (test && ligne && texte(ligne.Visible) !== 'oui') scotch += TEXTES_DE_LA_CARTE.suffixeInvisible;
  const couvercle = ouvert ? null : rang === 1 ? TEXTES_DE_LA_CARTE.couvercleSansNumero : remplir(TEXTES_DE_LA_CARTE.couvercle, { n: rang - 1 });

  const contientLeCourant = etat.niveauCourant !== null && etat.niveauCourant !== undefined
    && (monde.niveaux.some((n) => n.niveau === etat.niveauCourant) || monde.boss?.niveau === etat.niveauCourant);
  let pastille;
  let etatDuMonde;
  const etoilesMax = 3 * monde.niveaux.length;
  const total = etoilesVisibles && !test;
  const avecTotal = (cle, sans) => (total ? remplir(TEXTES_DE_LA_CARTE[cle], { etoiles: monde.etoiles, total: etoilesMax }) : sans);
  if (test) {
    pastille = { etat: 'ouvert', texte: TEXTES_DE_LA_CARTE.pastilleOuvert };
    etatDuMonde = TEXTES_DE_LA_CARTE.etatMondeOuvert;
  } else if (maitrise) {
    pastille = { etat: 'maitrise', texte: avecTotal('pastilleMaitriseTotal', TEXTES_DE_LA_CARTE.pastilleMaitrise) };
    etatDuMonde = TEXTES_DE_LA_CARTE.etatMondeMaitrise;
  } else if (contientLeCourant) {
    pastille = { etat: 'en-cours', texte: avecTotal('pastilleEnCoursTotal', remplir(TEXTES_DE_LA_CARTE.pastilleEnCours, { etoiles: monde.etoiles })) };
    etatDuMonde = remplir(TEXTES_DE_LA_CARTE.etatMondeEnCours, { etoiles: nombreDEtoiles(monde.etoiles) });
  } else if (ouvert) {
    pastille = { etat: 'ouvert', texte: avecTotal('pastilleOuvertTotal', TEXTES_DE_LA_CARTE.pastilleOuvert) };
    etatDuMonde = TEXTES_DE_LA_CARTE.etatMondeOuvert;
  } else {
    pastille = { etat: 'ferme', texte: TEXTES_DE_LA_CARTE.pastilleFerme };
    etatDuMonde = TEXTES_DE_LA_CARTE.etatMondeFerme;
  }

  // Points : au plus douze niveaux, puis le boss.
  const tousLesNiveaux = monde.niveaux;
  if (tousLesNiveaux.length > NIVEAUX_MAX) anomalies.push(Object.freeze({ anomalie: 'trop_de_niveaux', monde: monde.monde }));
  const niveaux = tousLesNiveaux.slice(0, NIVEAUX_MAX);
  const boss = monde.boss ?? null;
  const placement = placerColonies(Math.max(1, niveaux.length), miroir);
  // Sans niveau, le boss prend le bout du gabarit à une passe ; sinon il garde la dernière place, même quand il manque.
  const positions = niveaux.length === 0 ? [placement.points[placement.points.length - 1]] : placement.points;

  const points = niveaux.map((n, i) => {
    const rangDuNiveau = i + 1;
    const ligneDuNiveau = index?.niveauxParId?.get(texte(n.niveau)) ?? null;
    const titre = ligneDuNiveau ? texte(ligneDuNiveau.Titre) : '';
    const courant = n.niveau === etat.niveauCourant;
    const dessin = dessinDuPoint({ boss: false, etat: n.etat, type: n.type, courant, test });
    const joue = n.meilleurScore !== null && n.meilleurScore !== undefined;
    const reussi = n.etat === 'reussi';
    return Object.freeze({
      niveau: n.niveau,
      type: n.type,
      etat: n.etat,
      rang: rangDuNiveau,
      x: positions[i].x,
      y: positions[i].y,
      aspect: aspectDeColonie(rangDuNiveau, n.type),
      dessin,
      or: reussi && maitrise && !test,
      etoiles: reussi && !test ? n.etoiles : null,
      score: null,
      pastille: null,
      etiquette: reussi && !test && joue && (n.type === 'normal' || n.type === 'révélation') ? Object.freeze({ texte: libelleDeMecanique(texte(ligneDuNiveau?.['Mécanique'])) }) : null,
      jouer: dessin === 'courant',
      toucher: !ouvert ? 'aucun' : n.etat === 'reussi' || n.etat === 'ouvert' ? 'action' : 'annonce',
      annonce: ouvert && n.etat !== 'reussi' && n.etat !== 'ouvert' ? (n.jouable === false ? TEXTES_DE_LA_CARTE.niveauPasPretAnnonce : TEXTES_DE_LA_CARTE.niveauVerrouilleAnnonce) : null,
      libelle: libelleDuNiveau({ k: rangDuNiveau, titre, etat: n.etat, etoiles: n.etoiles, test }),
    });
  });

  if (boss) {
    const ligneDuBoss = index?.niveauxParId?.get(texte(boss.niveau)) ?? null;
    const titre = ligneDuBoss ? texte(ligneDuBoss.Titre) : '';
    const courant = boss.niveau === etat.niveauCourant;
    const reussi = boss.etat === 'reussi';
    const score = reussi && !test && boss.meilleurScore !== null && boss.meilleurScore !== undefined ? remplir(TEXTES_DE_LA_CARTE.scoreDuBoss, { pourcentage: pourcentage(boss.meilleurScore) }) : null;
    const seulementLesEtoiles = Array.isArray(boss.raisons) && boss.raisons.length === 1 && boss.raisons[0] === 'etoiles';
    const pastilleDuBoss = boss.etat === 'verrouille' && seulementLesEtoiles && !test && monde.etoilesRequises !== null && monde.etoilesRequises !== undefined
      ? Object.freeze({ texte: remplir(TEXTES_DE_LA_CARTE.etoilesDuBoss, { etoiles: monde.etoiles, requises: monde.etoilesRequises }) })
      : null;
    const dessin = dessinDuPoint({ boss: true, etat: boss.etat, type: 'boss', courant, test });
    const position = positions[positions.length - 1];
    points.push(Object.freeze({
      niveau: boss.niveau,
      type: 'boss',
      etat: boss.etat,
      rang: niveaux.length + 1,
      x: position.x,
      y: position.y,
      aspect: 'boss',
      dessin,
      or: reussi && !test,
      etoiles: null,
      score,
      pastille: pastilleDuBoss,
      etiquette: null,
      jouer: dessin === 'boss-ouvert' && courant,
      toucher: ouvert ? 'action' : 'aucun',
      annonce: null,
      libelle: libelleDuBoss({ titre, etat: boss.etat, score: reussi && boss.meilleurScore != null ? pourcentage(boss.meilleurScore) : null, test }),
    }));
  }

  // Part de la strie tracée : jusqu'au dernier point réussi ou ouvert.
  let trace = 0;
  if (test || maitrise) trace = 1;
  else if (ouvert) {
    const attendus = niveaux.length + 1; // la place du boss compte même s'il manque
    let dernier = -1;
    points.forEach((p, i) => {
      const e = i < niveaux.length ? niveaux[i].etat : boss.etat;
      if (e === 'reussi' || e === 'ouvert') dernier = i;
    });
    if (dernier >= 0) trace = attendus === 1 ? 1 : dernier / (attendus - 1);
  }

  return Object.freeze({
    monde: monde.monde,
    rang,
    numero: rang,
    nom,
    milieu,
    objet: objetDuMonde(ligne?.Ordre, rang),
    miroir,
    ouvert,
    maitrise,
    scotch,
    titre: nom ? remplir(TEXTES_DE_LA_CARTE.mondeEtNom, { n: rang, nom }) : remplir(TEXTES_DE_LA_CARTE.monde, { n: rang }),
    couvercle,
    pastille: Object.freeze(pastille),
    libelle: libelleDuMonde(rang, nom, etatDuMonde),
    strie: Object.freeze({ d: placement.d, trace }),
    points: Object.freeze(points),
  });
}

export function modeleDeLaCarte({ etat, index, apparence = 'normale', etoilesVisibles = true } = {}) {
  const test = apparence === 'test';
  const anomalies = [];
  const mondes = etat && Array.isArray(etat.mondes) ? etat.mondes.map((monde, i) => modeleDuMonde({ monde, rang: i + 1, index, etat, test, anomalies, etoilesVisibles: etoilesVisibles === true })) : [];
  let mondeAOuvrir = null;
  if (mondes.length > 0) {
    const sources = etat.mondes;
    const courant = sources.findIndex((m) => m.niveaux.some((n) => n.niveau === etat.niveauCourant) || m.boss?.niveau === etat.niveauCourant);
    if (etat.niveauCourant && courant >= 0) mondeAOuvrir = mondes[courant].monde;
    else {
      const ouverts = mondes.filter((m) => m.ouvert);
      mondeAOuvrir = ouverts.length > 0 ? ouverts[ouverts.length - 1].monde : mondes[0].monde;
    }
  }
  return Object.freeze({
    mondes: Object.freeze(mondes),
    mondeAOuvrir,
    etoilesVisibles: !test && etoilesVisibles === true,
    anomalies: Object.freeze(anomalies),
  });
}
