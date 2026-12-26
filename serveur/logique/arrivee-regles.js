// Règles pures de l'arrivée d'un compte : pseudo, ligne Profils, origine, écritures du consentement et du classement (lot-312.md § 6.4 à § 6.6).

// Même valeur que VERSION_DE_LA_NOTICE du téléphone (client/arrivee/regles.js) : si l'une change, l'autre suit.
const VERSION_NOTICE_EN_COURS = 1;
// Mêmes valeurs que PSEUDO_MIN et PSEUDO_MAX du téléphone.
const LONGUEUR_MIN_PSEUDO = 3;
const LONGUEUR_MAX_PSEUDO = 20;
const ROLE_INTERNE_CARNET_REA = 'interne';
const COLONNES_UTILISATEURS_DE_L_ARRIVEE = ['id', 'role', 'sem'];
const COLONNES_DE_L_ARRIVEE = [
  'ID compte', 'Pseudo', 'Classement', 'Droit contenu', 'Droit résultats', 'Origine',
  'Consentement le', 'Version de la notice', 'Créé le',
];

function nettoyerPseudoRecu(texte) {
  if (typeof texte !== 'string') return '';
  return texte.normalize('NFC').trim().replace(/\s+/g, ' ');
}

// Lettres et chiffres de toutes les écritures ; jamais « = + - @ » en tête, donc rien que Sheets lise comme une formule.
function motifDuPseudo(pseudo) {
  const longueur = Array.from(pseudo).length;
  const forme = /^[\p{L}\p{N}](?:[\p{L}\p{N} ._-]*[\p{L}\p{N}])?$/u;
  return longueur >= LONGUEUR_MIN_PSEUDO && longueur <= LONGUEUR_MAX_PSEUDO && forme.test(pseudo) ? null : 'pseudo_invalide';
}

function clePseudoServeur(pseudo) {
  return String(pseudo).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[ ._-]/g, '');
}

function ligneDuCompteDansProfils(lignes, idCompte) {
  const trouvees = lignes.filter((ligne) => texteDeCellule(ligne.valeurs['ID compte']) === idCompte);
  if (trouvees.length > 1) return { ligne: null, doublon: true };
  return { ligne: trouvees[0] || null, doublon: false };
}

function arriveeDuCompte(ligne) {
  if (!ligne) return { consentementLe: null, versionNotice: null, classement: '', pseudo: '' };
  const valeur = (nom) => texteDeCellule(ligne.valeurs[nom]);
  const version = valeur('Version de la notice');
  const classement = valeur('Classement');
  return {
    consentementLe: valeur('Consentement le') || null,
    versionNotice: /^[1-9][0-9]*$/.test(version) ? Number(version) : null,
    classement: classement === 'oui' || classement === 'non' ? classement : '',
    pseudo: valeur('Pseudo'),
  };
}

// Un senior ou un admin n'a pas de semestre : le rôle est lu pour ne pas les noter « autonome ».
function origineSelonCompte(ligneUtilisateur, roleInterne) {
  if (!ligneUtilisateur) return null;
  const role = texteDeCellule(ligneUtilisateur.valeurs.role).toLowerCase();
  const semestre = texteDeCellule(ligneUtilisateur.valeurs.sem);
  return role === roleInterne && semestre === '' ? 'autonome' : 'service';
}

function ecrituresDuConsentement({ ligne, idCompte, version, recuLe, origine }) {
  if (!ligne) {
    return {
      nouvelle: {
        'ID compte': idCompte,
        'Consentement le': recuLe,
        'Version de la notice': String(version),
        Origine: origine || '',
        'Créé le': recuLe,
      },
    };
  }
  const actuelle = arriveeDuCompte(ligne);
  const cellules = {};
  if (actuelle.consentementLe === null || actuelle.versionNotice !== version) {
    cellules['Consentement le'] = recuLe;
    cellules['Version de la notice'] = String(version);
  }
  if (origine && texteDeCellule(ligne.valeurs.Origine) === '') cellules.Origine = origine;
  return Object.keys(cellules).length === 0 ? { rien: true } : { cellules };
}

// Un pseudo reste réservé à son compte, même hors classement.
function pseudoDejaPris(lignes, idCompte, pseudo) {
  const cle = clePseudoServeur(pseudo);
  return lignes.some((ligne) => {
    const autre = texteDeCellule(ligne.valeurs.Pseudo);
    return texteDeCellule(ligne.valeurs['ID compte']) !== idCompte && autre !== '' && clePseudoServeur(autre) === cle;
  });
}

function ecrituresDuClassement({ classement, pseudo }) {
  return classement === 'oui' ? { Pseudo: pseudo, Classement: 'oui' } : { Classement: 'non' };
}

if (typeof module !== 'undefined') {
  module.exports = {
    VERSION_NOTICE_EN_COURS,
    LONGUEUR_MIN_PSEUDO,
    LONGUEUR_MAX_PSEUDO,
    ROLE_INTERNE_CARNET_REA,
    COLONNES_UTILISATEURS_DE_L_ARRIVEE,
    COLONNES_DE_L_ARRIVEE,
    nettoyerPseudoRecu,
    motifDuPseudo,
    clePseudoServeur,
    ligneDuCompteDansProfils,
    arriveeDuCompte,
    origineSelonCompte,
    ecrituresDuConsentement,
    pseudoDejaPris,
    ecrituresDuClassement,
  };
}
