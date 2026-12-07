// Textes et modèle pur des fiches de niveau et de boss (lot 203 § 6.2, § 6.7) : l'état de la source dit tout, la fiche ne calcule ni étoile, ni raison, ni score.
import { gelerEnProfondeur } from '../contenu/regles.js';
import { lireSeuilsEtoiles, texte } from '../jeu/moteur/lecture.js';
import { aspectDeColonie, libelleDeMecanique, objetDuMonde } from '../carte/regles-carte.js';
import { MILIEUX } from '../design/milieux.js';
import { lireReglesDuBoss } from '../progression/regles-du-boss.js';

export const TEXTES_DE_LA_FICHE = Object.freeze({
  scotchNiveau: 'Monde {m} · Niveau {k}',
  scotchBoss: 'Monde {m} · Boss',
  libelleNiveau: 'Monde {m} · Niveau {k}',
  libelleBoss: 'Monde {m} · Boss',
  fermer: 'Fermer',
  tamponLigne1: 'Version',
  tamponLigne2: 'simplifiée',
  tamponLibelle: 'Version simplifiée',
  mentionSimplifiee: "Certaines nuances t'attendent plus loin dans le jeu.",
  mentionRevelation: "Ce niveau ne se dévoile qu'en le jouant.",
  trio: '{e} étoile(s) sur 3',
  pourcentage: '{p} %',
  questions: '{n} question(s)',
  meilleurEtoiles: 'Meilleur : {e} étoile(s)',
  pasEncoreJoue: 'Pas encore joué',
  jouer: 'Jouer',
  rejouer: 'Rejouer',
  fichesEspeces: 'Revoir les fiches espèces',
  jeuBientot: 'Le jeu arrive bientôt',
  gesteOui: 'Oui',
  gesteNon: 'Non',
  surtitreBoss: 'Boss',
  enjeuQuestions: 'questions',
  enjeuSeuil: 'pour ouvrir le monde suivant',
  enjeuLibelle: '{q} questions, {s} % pour ouvrir le monde suivant',
  meilleurScore: 'Meilleur score',
  barreLibelle: 'Meilleur score : {p} %, seuil : {s} %',
  conditionNiveaux: 'Réussis tous les niveaux du monde ({r} / {t})',
  conditionEtoiles: 'Étoiles : {e} / {r}',
  conditionMonde: "Ouvre d'abord ce monde",
  conditionRemplie: 'remplie',
  conditionARemplir: 'à remplir',
  encoreEtoiles: 'Gagne encore {n} étoile(s) en rejouant des niveaux.',
  bossPasPret: "Ce boss n'est pas encore prêt.",
});

const SUITE_DU_TITRE = ' : ';

// Remplace {x} par les valeurs ; « (s) » prend le pluriel dès que le nombre vaut plus de 1 (0 et 1 : singulier).
export function formater(modele, valeurs = {}, nombre = null) {
  const plein = modele.replace(/\{([a-z]+)\}/g, (_, cle) => String(valeurs[cle] ?? ''));
  const n = nombre ?? Object.values(valeurs).find((v) => typeof v === 'number') ?? 0;
  return plein.replace(/\(s\)/g, n > 1 ? 's' : '');
}

const pourcent = (score) => Math.round(score * 100);

function libelleAvecTitre(base, titre) {
  return titre === '' ? base : `${base}${SUITE_DU_TITRE}${titre}`;
}

function conditionsDuBoss({ monde, raisons, regles }) {
  const T = TEXTES_DE_LA_FICHE;
  const jouables = monde.niveaux.filter((n) => n.jouable === true);
  const reussis = jouables.filter((n) => n.etat === 'reussi').length;
  const lignes = [];
  const ajouter = (cle, remplie, textePlein, extra = {}) => {
    const etat = remplie ? T.conditionRemplie : T.conditionARemplir;
    lignes.push({ cle, remplie, texte: textePlein, libelle: `${textePlein}, ${etat}`, etoiles: null, ...extra });
  };
  ajouter('niveaux', !raisons.includes('niveaux'), formater(T.conditionNiveaux, { r: reussis, t: jouables.length }));
  if (monde.etoilesRequises !== null && monde.etoilesRequises !== undefined) {
    ajouter('etoiles', !raisons.includes('etoiles'), formater(T.conditionEtoiles, { e: monde.etoiles, r: monde.etoilesRequises }, 1), {
      etoiles: { gagnees: monde.etoiles, requises: monde.etoilesRequises },
    });
  }
  if (raisons.includes('monde_ferme')) ajouter('monde_ferme', false, T.conditionMonde);
  return lignes;
}

function modeleDuBoss({ monde, boss, ligneDuMonde }) {
  const T = TEXTES_DE_LA_FICHE;
  const regles = lireReglesDuBoss(ligneDuMonde);
  const raisons = Array.isArray(boss.raisons) ? boss.raisons : [];
  const score = boss.meilleurScore !== null && boss.meilleurScore !== undefined && regles
    ? { pourcentage: pourcent(boss.meilleurScore), seuil: regles.seuil, libelle: formater(T.barreLibelle, { p: pourcent(boss.meilleurScore), s: regles.seuil }) }
    : null;
  const vide = { cas: 'pas-pret', enjeu: null, score: null, conditions: null, phrase: T.bossPasPret, bouton: null };
  if (raisons.includes('regles') || raisons.includes('reserve') || regles === null) return vide;
  if (boss.etat === 'verrouille') {
    const seulementLesEtoiles = raisons.length === 1 && raisons[0] === 'etoiles';
    const manque = (monde.etoilesRequises ?? 0) - (monde.etoiles ?? 0);
    return {
      cas: 'verrouille',
      enjeu: null,
      score,
      conditions: conditionsDuBoss({ monde, raisons, regles }),
      phrase: seulementLesEtoiles ? formater(T.encoreEtoiles, { n: manque }) : null,
      bouton: null,
    };
  }
  return {
    cas: 'ouvert',
    enjeu: {
      questions: String(regles.questions),
      seuil: `${regles.seuil} %`,
      libelle: formater(T.enjeuLibelle, { q: regles.questions, s: regles.seuil }, 2),
    },
    score,
    conditions: null,
    phrase: null,
    bouton: { texte: T.jouer, variante: 'boss' },
  };
}

// → un objet gelé, ou null si idNiveau n'est dans aucun monde de l'état.
// `apparence` (normale ou test) est accepté pour que le lot 213 n'ait pas à changer la signature ; la fiche est la même.
export function modeleDeLaFiche({ etat, index, idNiveau, preparer, apparence = 'normale' }) {
  void apparence;
  const T = TEXTES_DE_LA_FICHE;
  const mondes = Array.isArray(etat?.mondes) ? etat.mondes : [];
  const rangDuMonde = mondes.findIndex((m) => m.niveaux.some((n) => n.niveau === idNiveau) || m.boss?.niveau === idNiveau);
  if (rangDuMonde < 0) return null;
  const monde = mondes[rangDuMonde];
  const numero = rangDuMonde + 1;
  const estBoss = monde.boss?.niveau === idNiveau;
  const rang = estBoss ? 0 : monde.niveaux.findIndex((n) => n.niveau === idNiveau) + 1;
  const dansLEtat = estBoss ? monde.boss : monde.niveaux[rang - 1];

  const ligneDuMonde = index?.mondes?.find((l) => texte(l.ID) === texte(monde.monde)) ?? null;
  const ligneDuNiveau = index?.niveauxParId?.get(idNiveau) ?? null;
  const cleDuMilieu = texte(ligneDuMonde?.Milieu);
  const milieu = Object.hasOwn(MILIEUX, cleDuMilieu) ? cleDuMilieu : 'neutre';
  const objet = objetDuMonde(ligneDuMonde?.Ordre, numero);
  const titre = texte(ligneDuNiveau?.Titre);
  const typeLu = texte(ligneDuNiveau?.Type) || dansLEtat.type;
  const type = estBoss ? 'boss' : typeLu === 'révélation' ? 'revelation' : 'normal';
  const jamaisJoue = !estBoss && (dansLEtat.meilleurScore === null || dansLEtat.meilleurScore === undefined);

  const base = { type, sombre: estBoss, monde: monde.monde, numero, milieu, objet, titre };

  if (estBoss) {
    return gelerEnProfondeur({
      ...base,
      scotch: formater(T.scotchBoss, { m: numero }, 1),
      libelle: libelleAvecTitre(formater(T.libelleBoss, { m: numero }, 1), titre),
      medaillon: { cas: dansLEtat.etat === 'verrouille' ? 'boss-verrouille' : 'boss-ouvert', aspect: null },
      tampon: false,
      mention: null,
      trio: null,
      regle: null,
      reperes: [],
      bouton: null,
      boss: modeleDuBoss({ monde, boss: dansLEtat, ligneDuMonde }),
    });
  }

  const preparation = preparer(idNiveau);
  const simplifie = preparation.simplifie === true;
  const seuils = lireSeuilsEtoiles(index?.reglages ?? {});
  const nombre = dansLEtat.etoiles ?? 0;
  const mecanique = texte(ligneDuNiveau?.['Mécanique']);
  const joue = !jamaisJoue;
  const jouable = (dansLEtat.etat === 'ouvert' || dansLEtat.etat === 'reussi') && dansLEtat.jouable === true;
  const medaillon = type === 'revelation' && jamaisJoue
    ? { cas: 'revelation', aspect: null }
    : joue ? { cas: 'colonie', aspect: aspectDeColonie(rang, type) } : { cas: 'jamais-joue', aspect: aspectDeColonie(rang, type) };
  return gelerEnProfondeur({
    ...base,
    scotch: formater(T.scotchNiveau, { m: numero, k: rang }, 1),
    libelle: libelleAvecTitre(formater(T.libelleNiveau, { m: numero, k: rang }, 1), titre),
    medaillon,
    tampon: simplifie,
    mention: simplifie ? 'simplifiee' : type === 'revelation' && jamaisJoue ? 'revelation' : null,
    trio: {
      nombre,
      pourcentages: seuils ? seuils.map((p) => formater(T.pourcentage, { p }, 1)) : null,
      libelle: formater(T.trio, { e: nombre }),
    },
    regle: { mecanique, etiquette: libelleDeMecanique(mecanique), consigne: texte(ligneDuNiveau?.Consigne) },
    reperes: [
      formater(T.questions, { n: preparation.questions.length }),
      joue ? formater(T.meilleurEtoiles, { e: nombre }) : T.pasEncoreJoue,
    ],
    bouton: jouable ? { texte: joue ? T.rejouer : T.jouer, variante: 'principal' } : null,
    boss: null,
  });
}
