// Textes, notice, constantes et règles pures de l'arrivée d'un compte (lot-312.md § 6.2, § 6.3 et § 6.9).
// Ni page, ni navigateur, ni heure : tout arrive en paramètre.
import { TEXTES_DU_COMPTE } from '../compte/regles.js';

export const TEXTES_DE_L_ARRIVEE = Object.freeze({
  // « pasDeReseau » et « lienDeconnexion » sont ceux des écrans du compte (lot 303).
  pasDeReseau: TEXTES_DU_COMPTE.pasDeReseau,
  lienDeconnexion: TEXTES_DU_COMPTE.lienDeconnexion,
  chargement: 'Chargement…',
  titreNotice: 'Avant de commencer',
  titreNoticeChangee: 'La notice a changé',
  introNotice: 'Voici ce que MicroSwipe enregistre de ton jeu, et pourquoi.',
  boutonAccepter: "J'accepte",
  lienRefuser: 'Je refuse',
  titreRefus: 'Sans ton accord',
  texteRefus: "MicroSwipe ne peut pas fonctionner sans enregistrer ton jeu : tu ne peux pas l'utiliser sans accepter la notice.",
  boutonRelire: 'Relire la notice',
  titreClassement: 'Le classement',
  texteClassement: "Un seul classement, sur l'ELO. Tu y apparais sous un pseudo, jamais sous ton nom. Si tu n'y apparais pas, tu ne le vois pas non plus. Tu pourras changer d'avis dans Profil.",
  libellePseudo: 'Ton pseudo',
  aidePseudo: '3 à 20 caractères : lettres, chiffres, espace, point, tiret ou souligné.',
  boutonApparaitre: 'Apparaître au classement',
  lienNePasApparaitre: 'Ne pas apparaître',
  pseudoInvalide: 'Choisis un pseudo de 3 à 20 caractères, qui commence et finit par une lettre ou un chiffre.',
  pseudoPris: 'Ce pseudo est déjà pris. Choisis-en un autre.',
  horsLigne: 'Ta première ouverture demande une connexion à Internet.',
  erreurServeur: 'Le serveur ne répond pas comme prévu. Réessaie dans un moment.',
  boutonReessayer: 'Réessayer',
  ligneClassementOui: 'Classement : {pseudo}',
  ligneClassementNon: "Classement : tu n'y apparais pas",
  ligneNotice: "Notice d'information",
  titreFicheClassement: 'Classement',
  boutonEnregistrerPseudo: 'Enregistrer',
  lienNePlusApparaitre: 'Ne plus apparaître',
  noticeAcceptee: 'Acceptée le {date} (version {version}).',
  cestNote: "C'est noté.",
});

// À faire valider par le DPO. Changer un mot = VERSION_DE_LA_NOTICE et VERSION_NOTICE_EN_COURS + 1, et l'empreinte du test 20.
export const NOTICE_DU_JEU = Object.freeze([
  "MicroSwipe enregistre ton jeu sous ton identifiant de compte, jamais sous ton nom : chaque réponse (question, réponse donnée, juste ou fausse, temps de réponse, date, mode de jeu), ta progression, tes étoiles, ton bestiaire, ton ELO, les erreurs que tu signales et leur texte, ton pseudo et ton choix pour le classement, les résultats de ton pré-test et de ton post-test, et un numéro tiré au hasard pour chaque installation de l'appli.",
  'À quoi ça sert : faire fonctionner le jeu et retrouver ta progression sur tous tes téléphones ; ajuster la difficulté des questions ; évaluer le stage, par le pré-test et le post-test, qui sont obligatoires pour les internes ; mener des études pédagogiques, qui peuvent être publiées, sur des données pseudonymisées (sans nom ni identifiant).',
  "Qui voit quoi : les autres joueurs ne voient que ton pseudo et ton ELO, et seulement si tu choisis d'apparaître au classement. Les administrateurs chargés des résultats voient tes résultats sous ton identifiant ; ceux chargés des questions voient les erreurs que tu signales, avec ton identifiant.",
  'Tes données sont gardées dans un espace Google réservé à MicroSwipe, ⟦durée de conservation, à compléter avec le DPO⟧. Tu peux demander à les consulter, à les corriger ou à les effacer : ⟦contact, à compléter avec le DPO⟧.',
  'Sans ton accord, tu ne peux pas utiliser MicroSwipe. Si la notice change, elle te sera de nouveau présentée.',
]);

export const VERSION_DE_LA_NOTICE = 1;
// Mêmes bornes que le serveur (serveur/logique/arrivee-regles.js) : si l'une change, l'autre suit.
export const PSEUDO_MIN = 3;
export const PSEUDO_MAX = 20;
export const ORDRE_LIGNE_CLASSEMENT = 60;
export const ORDRE_LIGNE_NOTICE = 70;
export const CLE_ARRIVEE = 'arrivee';

export function nettoyerPseudo(texte) {
  if (typeof texte !== 'string') return '';
  return texte.normalize('NFC').trim().replace(/\s+/g, ' ');
}

export function controlerPseudo(pseudo) {
  const longueur = Array.from(pseudo).length;
  const forme = /^[\p{L}\p{N}](?:[\p{L}\p{N} ._-]*[\p{L}\p{N}])?$/u;
  return longueur >= PSEUDO_MIN && longueur <= PSEUDO_MAX && forme.test(pseudo) ? null : 'pseudoInvalide';
}

const classementChoisi = (classement) => classement === 'oui' || classement === 'non';

export function etapesDArrivee(arrivee, version) {
  const etapes = [];
  if (!arrivee || !Number.isInteger(arrivee.versionNotice) || arrivee.versionNotice < version) etapes.push('notice');
  if (!arrivee || !classementChoisi(arrivee.classement) || (arrivee.classement === 'oui' && !arrivee.pseudo)) etapes.push('classement');
  return etapes;
}

export function copieLocaleValable(ligne, compte, version) {
  return Boolean(ligne) && typeof compte === 'string' && ligne.compte === compte && etapesDArrivee(ligne, version).length === 0;
}

export function copieLocale(compte, arrivee) {
  const { versionNotice, consentementLe, classement, pseudo } = arrivee;
  return { cle: CLE_ARRIVEE, compte, versionNotice, consentementLe, classement, pseudo };
}

export function texteLigneClassement(arrivee) {
  if (arrivee?.classement === 'oui' && arrivee.pseudo) return TEXTES_DE_L_ARRIVEE.ligneClassementOui.replace('{pseudo}', () => arrivee.pseudo);
  return TEXTES_DE_L_ARRIVEE.ligneClassementNon;
}

export function texteNoticeAcceptee(arrivee) {
  const date = arrivee?.consentementLe;
  if (!date) return '';
  const [annee, mois, jour] = date.slice(0, 10).split('-');
  return TEXTES_DE_L_ARRIVEE.noticeAcceptee.replace('{date}', `${jour}/${mois}/${annee}`).replace('{version}', String(arrivee.versionNotice));
}

const REJETS_DU_RESEAU = ['reseau', 'delai', 'adresse_absente', 'reponse_illisible'];

// Rend la clé du texte à montrer pour un code du serveur ou un rejet du module d'appel.
export function texteDeLErreur(codeOuRejet) {
  const code = typeof codeOuRejet === 'string' ? codeOuRejet : codeOuRejet?.code;
  if (code === 'pseudo_invalide') return 'pseudoInvalide';
  if (code === 'pseudo_pris') return 'pseudoPris';
  if (REJETS_DU_RESEAU.includes(code)) return 'pasDeReseau';
  return 'erreurServeur';
}
