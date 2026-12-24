// Règles pures du compte (lot-303.md § 6.2, § 6.5) : textes, forme de la session partagée, états, maintien. Ni page, ni stockage, ni heure : tout arrive par les paramètres.

// « Nouveau » : textes à confirmer par l'auteur (critère 3) ; « repris » : textes d'EchoLearn.
export const TEXTES_DU_COMPTE = Object.freeze({
  titreConnexion: 'Connexion',
  sousTitreConnexion: 'Avec ton compte Carnet Réa.',
  libelleIdentifiant: 'Identifiant',
  exempleIdentifiant: 'prenom.nom',
  libelleMotDePasse: 'Mot de passe',
  boutonConnexion: 'Se connecter',
  boutonConnexionEnCours: 'Connexion…',
  champsVides: 'Saisis ton identifiant (prenom.nom) et ton mot de passe.',
  pasDeReseau: 'Pas de connexion au serveur. Vérifie ton réseau puis réessaie.',
  connexionImpossible: 'Connexion impossible.',
  lienInscription: 'Pas encore de compte ? Crée-le ici',
  titreInscription: 'Créer mon compte',
  sousTitreInscription: 'Ton identifiant sera de la forme prenom.nom. Il servira aussi pour Carnet Réa et EchoLearn.',
  chargementInscription: 'Chargement…',
  inscriptionsFermees: 'Les inscriptions sont fermées pour le moment.',
  libellePrenom: 'Prénom',
  libelleNom: 'Nom',
  libelleEmail: 'E-mail',
  aideEmail: 'Sert uniquement à réinitialiser ton mot de passe.',
  libelleDes: 'DES d’origine',
  libelleSemestre: 'Semestre de DES en cours',
  choixVide: 'Choisir…',
  optionSemestre: 'Semestre {n}',
  libelleMotDePasseInscription: 'Mot de passe',
  aideMotDePasse: '{n} caractères minimum.',
  libelleMotDePasse2: 'Encore une fois',
  titreNotice: 'Notice d’information (données personnelles)',
  texteNotice: 'Ton compte est créé dans la base de comptes du service de réanimation, commune à MicroSwipe, Carnet Réa et EchoLearn. Elle enregistre ton prénom, ton nom, ton e-mail, ton DES d’origine et ton semestre de DES. L’e-mail sert uniquement à réinitialiser ton mot de passe. Les administrateurs de Carnet Réa peuvent voir ces informations. Ce compte n’est rattaché à aucun stage du service : tu n’apparais ni dans la promo, ni dans les défis, ni dans les classements de Carnet Réa et d’EchoLearn. Ce que MicroSwipe enregistre de ton jeu t’est présenté à ta première connexion.',
  caseNotice: 'J’ai lu la notice d’information et je l’accepte.',
  boutonInscription: 'Créer mon compte',
  boutonInscriptionEnCours: 'Création…',
  lienRetourConnexion: 'Retour à la connexion',
  prenomNomVides: 'Saisis ton prénom et ton nom.',
  emailVide: 'Saisis ton e-mail.',
  desVide: 'Choisis ton DES d’origine.',
  semestreVide: 'Choisis ton semestre de DES.',
  motDePasseVide: 'Choisis un mot de passe.',
  noticeNonAcceptee: 'Coche la case pour accepter la notice d’information.',
  inscriptionImpossible: 'Inscription impossible.',
  titreCompteCree: 'Compte créé',
  texteCompteCree: 'Ton identifiant est {identifiant}. Note-le : il sert aussi pour Carnet Réa et EchoLearn.',
  boutonContinuer: 'Continuer',
  lienMotDePasseOublie: 'Mot de passe oublié ? Carnet Réa',
  sessionExpiree: 'Ta session a expiré, reconnecte-toi.',
  titreProvisoire: 'Choisis ton mot de passe',
  texteProvisoire: 'Ton mot de passe est provisoire : choisis-en un nouveau. Il servira aussi pour Carnet Réa et EchoLearn.',
  libelleAncien: 'Mot de passe provisoire',
  libelleNouveau: 'Nouveau mot de passe',
  libelleNouveau2: 'Encore une fois',
  boutonEnregistrer: 'Enregistrer',
  pasIdentiques: 'Les deux mots de passe ne sont pas identiques.',
  changementImpossible: 'Changement impossible.',
  lienDeconnexion: 'Me déconnecter',
  bonjour: 'Bonjour {prenom}',
  texteVerrou: 'MicroSwipe est verrouillée.',
  boutonDeverrouiller: 'Déverrouiller',
  deverrouillageImpossible: 'Déverrouillage impossible. Réessaie, ou reconnecte-toi avec ton mot de passe.',
  lienMotDePasse: 'Me reconnecter avec mon mot de passe',
  titreProposition: 'Protège ton compte',
  texteProposition: 'Active le déverrouillage par Face ID, empreinte ou code du téléphone. Il vaut aussi pour Carnet Réa et EchoLearn.',
  boutonActiver: 'Activer',
  boutonPlusTard: 'Plus tard',
  verrouActive: 'Déverrouillage activé.',
  activationAnnulee: 'Activation annulée.',
  ligneCompte: 'Compte : {identifiant}',
  titreDeconnexion: 'Se déconnecter ?',
  texteDeconnexion: "Tu seras aussi déconnecté de Carnet Réa et d'EchoLearn sur ce téléphone.",
  texteReponsesEnAttente: "Des réponses attendent encore d'être envoyées. Elles partiront quand tu te reconnecteras sur ce téléphone.",
  boutonDeconnexion: 'Se déconnecter',
  ligneVerrouActive: 'Déverrouillage par Face ID : activé',
  ligneVerrouInactive: 'Déverrouillage par Face ID : désactivé',
});

// Texte du bouton d'un écran d'inscription sans réseau : absent du design system, à confirmer par l'auteur (lot-304.md § 6.5).
export const TEXTE_REESSAYER = 'Réessayer';

export const CLE_SESSION = 'cr:session';
export const CLE_MAINTIEN = 'maintien-session';
export const INTERVALLE_MAINTIEN_MS = 86400000;
export const ORDRE_LIGNE_COMPTE = 5;
export const ORDRE_LIGNE_VERROU = 50;

export function normaliserIdentifiant(texte) {
  return String(texte ?? '').trim().toLowerCase().replace(/\s+/g, '');
}

const estTexteNonVide = (v) => typeof v === 'string' && v !== '';

// Lit le texte de `cr:session` ; `utilisateur` garde l'objet tel quel pour le réécrire sans le changer.
export function lireSessionPartagee(texte) {
  if (typeof texte !== 'string' || texte === '') return null;
  let objet;
  try {
    objet = JSON.parse(texte);
  } catch {
    return null;
  }
  if (objet === null || typeof objet !== 'object' || !estTexteNonVide(objet.token)) return null;
  const user = objet.user;
  if (user === null || typeof user !== 'object' || !estTexteNonVide(user.id)) return null;
  return {
    jeton: objet.token,
    compte: {
      id: user.id,
      identifiant: typeof user.username === 'string' ? user.username : '',
      prenom: typeof user.prenom === 'string' ? user.prenom : '',
    },
    utilisateur: user,
  };
}

// Forme exacte de Carnet Réa et d'EchoLearn.
export function ecrireSessionPartagee(jeton, utilisateur) {
  return JSON.stringify({ token: jeton, user: utilisateur });
}

export function etatDuCompte({ session, motDePasseProvisoire, verrouRequis }) {
  if (!session) return 'deconnecte';
  if (motDePasseProvisoire) return 'provisoire';
  if (verrouRequis) return 'verrouille';
  return 'connecte';
}

export function maintienDu(dernierIso, maintenantMs) {
  if (typeof dernierIso !== 'string') return true;
  const dernier = Date.parse(dernierIso);
  if (Number.isNaN(dernier)) return true;
  if (dernier > maintenantMs) return true;
  return maintenantMs - dernier >= INTERVALLE_MAINTIEN_MS;
}

export function estPerteDeSessionCarnetRea(reponse) {
  return reponse?.ok === false && reponse?.err === 'auth';
}

export function texteBonjour(compte) {
  const prenom = compte?.prenom ? compte.prenom : compte?.identifiant ?? '';
  return TEXTES_DU_COMPTE.bonjour.replace('{prenom}', prenom);
}

export function ligneDuCompte(compte, surAppui) {
  return { icone: 'compte', texte: TEXTES_DU_COMPTE.ligneCompte.replace('{identifiant}', compte?.identifiant ?? ''), surAppui };
}

export function ligneDuVerrou({ disponible, active }, surAppui) {
  if (!disponible) return null;
  return { icone: 'cadenas', texte: active ? TEXTES_DU_COMPTE.ligneVerrouActive : TEXTES_DU_COMPTE.ligneVerrouInactive, surAppui };
}

// ---- Inscription autonome (lot-304.md § 6.3) ----

export const SEMESTRES_DE_DES = Object.freeze(Array.from({ length: 12 }, (_, i) => i + 1));

// Réglages publics de Carnet Réa : `ouverte` seulement si les inscriptions sont ouvertes ET que le correctif du lot 304 est en place (sinon `autonome` serait ignoré et le compte rattaché à un semestre).
export function lireReglagesPublics(reponse) {
  if (reponse === null || typeof reponse !== 'object' || reponse.ok !== true) return null;
  const specialites = [];
  if (Array.isArray(reponse.specialites)) {
    for (const s of reponse.specialites) {
      if (typeof s === 'string' && s !== '' && !specialites.includes(s)) specialites.push(s);
    }
  }
  const mdpMin = Number.isInteger(reponse.mdpMin) && reponse.mdpMin >= 1 && reponse.mdpMin <= 100 ? reponse.mdpMin : null;
  const ouverte = reponse.inscription !== false && reponse.inscriptionAutonome === true && specialites.length > 0;
  return { ouverte, specialites, mdpMin };
}

export function nettoyerInscription(champs) {
  const rang = Number.parseInt(champs?.rang, 10);
  return {
    prenom: String(champs?.prenom ?? '').trim(),
    nom: String(champs?.nom ?? '').trim(),
    email: String(champs?.email ?? '').trim(),
    specialite: champs?.specialite ?? '',
    rang: Number.isInteger(rang) ? rang : null,
    motDePasse: String(champs?.motDePasse ?? ''),
    motDePasse2: String(champs?.motDePasse2 ?? ''),
    accepte: champs?.accepte === true,
  };
}

// Premier texte d'erreur (clé de TEXTES_DU_COMPTE) ou null. Aucune longueur ni format sur le téléphone : Carnet Réa refuse et son message s'affiche.
export function controlerInscription(champs, specialites) {
  if (champs.prenom === '' || champs.nom === '') return 'prenomNomVides';
  if (champs.email === '') return 'emailVide';
  if (champs.specialite === '' || !specialites.includes(champs.specialite)) return 'desVide';
  if (!SEMESTRES_DE_DES.includes(champs.rang)) return 'semestreVide';
  if (champs.motDePasse === '') return 'motDePasseVide';
  if (champs.motDePasse !== champs.motDePasse2) return 'pasIdentiques';
  if (!champs.accepte) return 'noticeNonAcceptee';
  return null;
}

// Ni KT, ni établissement, ni service (décision 3) ; `autonome: true` demande un compte sans semestre de stage.
export function requeteInscription(champs) {
  return {
    a: 'register',
    prenom: champs.prenom,
    nom: champs.nom,
    email: champs.email,
    specialite: champs.specialite,
    rang: champs.rang,
    password: champs.motDePasse,
    accept: true,
    autonome: true,
  };
}

// Lot 309 : l'avertissement ne s'ajoute que s'il reste des réponses à envoyer.
export function texteDeLaDeconnexion(desReponsesAttendent) {
  const { texteDeconnexion, texteReponsesEnAttente } = TEXTES_DU_COMPTE;
  return desReponsesAttendent ? `${texteDeconnexion} ${texteReponsesEnAttente}` : texteDeconnexion;
}

export function texteCompteCree(utilisateur) {
  return TEXTES_DU_COMPTE.texteCompteCree.replace('{identifiant}', typeof utilisateur?.username === 'string' ? utilisateur.username : '');
}
