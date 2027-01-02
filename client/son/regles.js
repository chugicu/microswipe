// Règles pures du son (lot 713) : quel morceau, quelle section, quel mélange, quel bruit, à quel instant. Ni page, ni audio, ni réseau.

export const CLES_DES_PREFERENCES = Object.freeze({ musique: 'son.musique', bruitages: 'son.bruitages' });
export const SON_PAR_DEFAUT = true; // décision de l'auteur du 30 décembre 2026

export const TEXTES_DU_SON = Object.freeze({
  musiqueActivee: 'Musique : activée',
  musiqueCoupee: 'Musique : coupée',
  bruitagesActives: 'Bruitages : activés',
  bruitagesCoupes: 'Bruitages : coupés',
});
export const ORDRES_DES_LIGNES = Object.freeze({ musique: 36, bruitages: 37 });

export function lirePreference(ligne) {
  return ligne && typeof ligne.active === 'boolean' ? ligne.active : SON_PAR_DEFAUT;
}

export function ligneDePreference(sorte, active, maintenant) {
  return { cle: CLES_DES_PREFERENCES[sorte], active, modifieeLe: maintenant };
}

export function ligneDeProfil(sorte, active) {
  const T = TEXTES_DU_SON;
  const texte = sorte === 'musique' ? (active ? T.musiqueActivee : T.musiqueCoupee) : (active ? T.bruitagesActives : T.bruitagesCoupes);
  return { icone: active ? 'son' : 'son-coupe', texte };
}

// --- Morceaux ---

const NOMBRE_DE_THEMES = 20;
const NOMBRE_DE_BOSS = 12; // les mondes suivants reprennent les thèmes de boss depuis le premier
const deuxChiffres = (n) => String(n).padStart(2, '0');

// Aucun monde n'est écrit en dur : les vingt musiques se suivent selon la colonne Ordre, et recommencent au-delà.
// Une colonne facultative `Musique` (1 à 20), absente aujourd'hui, permettra d'attacher un morceau à un monde qui change de place.
function entierPositif(valeur) {
  const n = typeof valeur === 'string' && valeur.trim() === '' ? NaN : Number(valeur);
  return Number.isInteger(n) && n > 0 ? n : null;
}
export function numeroDuMonde({ ligne = null, rang = null } = {}) {
  const choisi = entierPositif(ligne?.Musique);
  if (choisi !== null && choisi <= NOMBRE_DE_THEMES) return choisi;
  const n = entierPositif(ligne?.Ordre) ?? entierPositif(rang);
  return n === null ? null : ((n - 1) % NOMBRE_DE_THEMES) + 1;
}
export const themeDuMonde = (numero) => (numero === null ? 'accueil' : `monde-${deuxChiffres(numero)}`);
const numeroDuBoss = (numero) => (((numero ?? 1) - 1) % NOMBRE_DE_BOSS) + 1;
export const themeDuBoss = (numero) => `boss-${deuxChiffres(numeroDuBoss(numero))}`;
export const entreeDuBoss = (numero) => `boss-entree-${deuxChiffres(numeroDuBoss(numero))}`;

// Ce qu'on entend selon l'endroit : `chant` porte la mélodie et le rythme, absents pendant une question.
export const MELANGES = Object.freeze({
  carte: Object.freeze({ fond: 1, chant: 1, fureur: 0 }),
  fiche: Object.freeze({ fond: 0.8, chant: 0.5, fureur: 0 }),
  menu: Object.freeze({ fond: 0.75, chant: 0.6, fureur: 0 }),
  question: Object.freeze({ fond: 0.8, chant: 0, fureur: 0 }),
  fin: Object.freeze({ fond: 0.7, chant: 0.35, fureur: 0 }),
  boss: Object.freeze({ fond: 0.95, chant: 0.55, fureur: 0 }),
  'boss-furieux': Object.freeze({ fond: 0.9, chant: 0.65, fureur: 0.85 }),
});
export function melangeDe(situation) {
  return MELANGES[situation] ?? MELANGES.carte;
}

const PART_FURIEUSE = 0.6;
export function situationDuBoss({ rang, total }) {
  return total > 0 && rang / total > PART_FURIEUSE ? 'boss-furieux' : 'boss';
}

function tirer(choix, hasard) {
  const total = choix.reduce((s, c) => s + c.poids, 0);
  let x = hasard() * total;
  for (const c of choix) {
    x -= c.poids;
    if (x < 0) return c.valeur;
  }
  return choix[choix.length - 1].valeur;
}

const MEMOIRE_DES_SECTIONS = 2;

// La forme d'un morceau : A, B et C sont les couplets, D respire, E est le refrain, F le pont.
// Le refrain s'attend (deux sections au moins), puis la musique redescend : c'est ce qui donne l'élan. Un boss n'a pas de refrain.
const REFRAIN = 'E';
const POIDS_DES_SECTIONS = Object.freeze({ A: 1, B: 1, C: 1, D: 0.5, E: 0.1, F: 0.6 });
const POIDS_APRES_LE_REFRAIN = Object.freeze({ A: 0.8, B: 0.5, C: 0.8, D: 1.4, F: 1.2 });
const POIDS_DU_REFRAIN_ATTENDU = 4;
function poidsDeLaSection(lettre, historique) {
  const derniere = historique[historique.length - 1]?.lettre;
  if (derniere === REFRAIN) return POIDS_APRES_LE_REFRAIN[lettre] ?? 1;
  if (lettre !== REFRAIN) return POIDS_DES_SECTIONS[lettre] ?? 1;
  const depuis = [...historique].reverse().findIndex((h) => h.lettre === REFRAIN);
  return (depuis === -1 ? historique.length : depuis) >= 2 ? POIDS_DU_REFRAIN_ATTENDU : POIDS_DES_SECTIONS.E;
}

// Section suivante : la première est toujours A ; jamais une des deux dernières ; la mélodie change à chaque retour de la même section, et se tait parfois.
export function sectionSuivante({ sections, historique = [], hasard }) {
  const lettres = [...new Set(Object.keys(sections).filter((s) => s.startsWith('fond-')).map((s) => s.slice(5)))].sort();
  const memoire = Math.min(MEMOIRE_DES_SECTIONS, lettres.length - 1);
  const recentes = historique.slice(-memoire).map((h) => h.lettre);
  let lettre = lettres[0];
  if (historique.length > 0) {
    const permises = lettres.filter((l) => !recentes.includes(l));
    const poids = lettres.includes(REFRAIN) ? (l) => poidsDeLaSection(l, historique) : () => 1;
    lettre = tirer(permises.map((l) => ({ valeur: l, poids: poids(l) })), hasard);
  }
  const derniere = [...historique].reverse().find((h) => h.lettre === lettre);
  const couches = ['chant', 'autre'].filter((c) => `${c}-${lettre}` in sections);
  const choix = couches.map((c) => ({ valeur: c, poids: c === 'chant' ? 1 : 0.9 }));
  if (couches.length > 1) choix.push({ valeur: null, poids: 0.3 });
  const possibles = choix.length > 1 && derniere ? choix.filter((c) => c.valeur !== derniere.couche) : choix;
  const couche = historique.length === 0 ? couches[0] ?? null : tirer(possibles.length > 0 ? possibles : [{ valeur: null, poids: 1 }], hasard);
  return { lettre, couche, fureur: `fureur-${lettre}` in sections };
}

// Après six à neuf sections (deux à quatre minutes), la musique se tait un moment, comme dans les jeux d'exploration. Jamais pendant un boss.
export const RESPIRATION = Object.freeze({ sectionsMin: 6, sectionsMax: 9, silenceMin: 14, silenceMax: 26 });
export function sectionsAvantRespiration(hasard) {
  return RESPIRATION.sectionsMin + Math.floor(hasard() * (RESPIRATION.sectionsMax - RESPIRATION.sectionsMin + 1));
}
export function dureeDeRespiration(hasard) {
  return RESPIRATION.silenceMin + hasard() * (RESPIRATION.silenceMax - RESPIRATION.silenceMin);
}

// Le silence n'a pas la même couleur la nuit : même plage que la garde.
export const ambianceDeLHeure = (heure) => (heure >= 20 || heure < 7 ? 'ambiance-nuit' : 'ambiance-jour');

// --- Bruits ---

// Les bruits accordés sont écrits en do : on les amène dans le ton du morceau par le plus court chemin.
export function demiTonsVers(ton) {
  const n = ((Math.round(Number(ton)) % 12) + 12) % 12;
  return Number.isNaN(n) ? 0 : n > 5 ? n - 12 : n;
}
export function vitesseDeLecture({ accorde, ton }) {
  return accorde && ton !== null && ton !== undefined ? 2 ** (demiTonsVers(ton) / 12) : 1;
}

// `nom` peut être une famille (« goutte » → goutte-1 à goutte-4) : jamais deux fois de suite la même variante.
export function varianteDe({ nom, bruits, derniere = null, hasard }) {
  if (nom in bruits) return nom;
  const variantes = Object.keys(bruits).filter((b) => b.startsWith(`${nom}-`) && /^\d+$/.test(b.slice(nom.length + 1)));
  if (variantes.length === 0) return null;
  const permises = variantes.length > 1 ? variantes.filter((v) => v !== derniere) : variantes;
  return permises[Math.floor(hasard() * permises.length)];
}

// Les bonnes réponses d'affilée montent la gamme, puis restent en haut ; une erreur ramène en bas. Rien n'est compté ni montré.
const DEGRES = 5;
export function serieApres(serie, juste) {
  return juste ? Math.min(serie + 1, DEGRES) : 0;
}
export const bruitDeLaCorrection = ({ juste, serie }) => (juste ? `juste-${Math.max(1, Math.min(serie, DEGRES))}` : 'faux');

// La musique se retire derrière un son : presque entièrement pendant un grand moment, d'un cran pendant la réponse, pour que juste et faux s'entendent toujours.
const EFFACEMENT_D_UN_GRAND_MOMENT = 0.14;
const EFFACEMENT_D_UNE_REPONSE = 0.45;
const REPONSES = /^(juste|faux|partiel|boss-coup|boss-riposte)(-|$)/;
export function effacementPour(nom, fiche) {
  if (fiche.grand) return EFFACEMENT_D_UN_GRAND_MOMENT;
  return REPONSES.test(nom) ? EFFACEMENT_D_UNE_REPONSE : null;
}

// Bruit d'un toucher d'après la nature du bouton ; null : le toucher a déjà son propre bruit, ou n'en mérite pas.
const CLICS = Object.freeze([
  [null, ['carte-point', 'fiche-fermer', 'direction']],
  ['onglet', ['onglet']],
  ['retour', ['barre-de-partie-quitter', 'bouton-secondaire']],
  ['valider', ['bouton-principal', 'bouton-boss']],
]);
export function bruitDuToucher({ classes = [], inactif = false, reglageDuSon = false }) {
  if (reglageDuSon) return null;
  const trouve = CLICS.find(([, liste]) => liste.some((c) => classes.includes(c)));
  if (trouve && trouve[0] === null) return null;
  if (inactif) return 'indisponible';
  return trouve ? trouve[0] : 'toucher';
}

// Écran de fin : les étoiles sonnent quand elles se posent, puis le morceau d'arrivée. `durees` en millisecondes, lues dans les jetons.
const APRES_LA_DERNIERE_ETOILE = 420;
export function bruitsDeLaFin({ boss = false, reussi = false, etoiles = null, durees, reduit = false }) {
  const quand = (ms) => (reduit ? 0 : ms / 1000);
  if (boss) return [{ nom: reussi ? 'boss-vaincu' : 'boss-perdu', debut: quand(durees.colonie) }];
  if (!reussi) return [{ nom: 'niveau-rate', debut: quand(durees.colonie) }];
  const instants = [durees.etoiles[0], durees.etoiles[1], durees.etoiles[2]].slice(0, etoiles ?? 0);
  const suite = reduit ? [] : [{ nom: 'colonie', debut: quand(durees.colonie) }, ...instants.map((t, i) => ({ nom: `etoile-${i + 1}`, debut: quand(t) }))];
  const dernier = instants.length > 0 ? instants[instants.length - 1] : durees.colonie;
  return [...suite, { nom: etoiles === 3 ? 'niveau-parfait' : 'niveau-reussi', debut: quand(dernier + APRES_LA_DERNIERE_ETOILE) }];
}

// Retour sur la carte : un bruit par sorte d'étape (plusieurs éléments dorés d'un coup ne sonnent qu'une fois).
const BRUIT_DES_ETAPES = Object.freeze({ strie: 'strie', point: 'niveau-ouvert', 'couvercle-levee': 'monde-ouvert', reflet: 'monde-maitrise' });
export function bruitsDeLaCarte(etapes = []) {
  const vus = new Map();
  for (const e of etapes) {
    const nom = BRUIT_DES_ETAPES[e.role];
    if (nom && (!vus.has(nom) || e.debut < vus.get(nom))) vus.set(nom, e.debut);
  }
  // L'arrivée d'un monde neuf passe avant le reste : deux fanfares ne se couvrent pas.
  if (vus.has('monde-ouvert') && vus.has('monde-maitrise') && vus.get('monde-ouvert') - vus.get('monde-maitrise') < 3000) vus.delete('monde-maitrise');
  return [...vus].map(([nom, debut]) => ({ nom, debut: debut / 1000 }));
}
