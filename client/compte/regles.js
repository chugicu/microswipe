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
  lienCompte: 'Pas encore de compte ? Crée-le dans Carnet Réa',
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
  boutonDeconnexion: 'Se déconnecter',
  ligneVerrouActive: 'Déverrouillage par Face ID : activé',
  ligneVerrouInactive: 'Déverrouillage par Face ID : désactivé',
});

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
