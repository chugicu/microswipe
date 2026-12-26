// Règles pures des droits admin lus dans l'onglet Profils (lot-302.md § 6.5 et § 6.6).

const COLONNE_DU_DROIT = { contenu: 'Droit contenu', resultats: 'Droit résultats' };

// Seule la valeur exacte « oui » accorde un droit ; deux lignes pour un compte n'en accordent aucun.
function droitsDuCompte(lignesProfils, idCompte) {
  const lignes = lignesProfils.filter((ligne) => texteDeCellule(ligne.valeurs['ID compte']) === idCompte);
  if (lignes.length === 0) return { contenu: false, resultats: false, doublon: false };
  if (lignes.length > 1) return { contenu: false, resultats: false, doublon: true };
  const valeurs = lignes[0].valeurs;
  return {
    contenu: texteDeCellule(valeurs[COLONNE_DU_DROIT.contenu]) === 'oui',
    resultats: texteDeCellule(valeurs[COLONNE_DU_DROIT.resultats]) === 'oui',
    doublon: false,
  };
}

function aLeDroit(droits, droit) {
  if (!Object.prototype.hasOwnProperty.call(COLONNE_DU_DROIT, droit)) throw creerErreur('erreur_interne');
  return droits[droit] === true;
}

function lireDemandeDeDroits(texte) {
  const parties = typeof texte === 'string' ? texte.split(';').map((p) => p.trim()) : [];
  const valide = parties.length === 3
    && parties[0] !== ''
    && ['oui', 'non'].includes(parties[1])
    && ['oui', 'non'].includes(parties[2]);
  if (!valide) throw creerErreur('demande_invalide');
  return { idCompte: parties[0], contenu: parties[1], resultats: parties[2] };
}

function ligneProfilsNouvelle(enTete, idCompte, contenu, resultats, creeLe) {
  const remplies = {
    'ID compte': idCompte,
    [COLONNE_DU_DROIT.contenu]: contenu,
    [COLONNE_DU_DROIT.resultats]: resultats,
    'Créé le': creeLe,
  };
  return enTete.map((nom) => {
    const propre = texteDeCellule(nom);
    return Object.prototype.hasOwnProperty.call(remplies, propre) ? remplies[propre] : '';
  });
}

// Corps de l'action `profil`, séparé pour être testé sans Google : elle n'écrit rien.
function reponseProfil(contexte, lireProfilDuCompte) {
  const profil = lireProfilDuCompte(contexte.idCompte);
  return { ok: true, idCompte: contexte.idCompte, droits: { contenu: profil.contenu, resultats: profil.resultats }, arrivee: profil.arrivee };
}

if (typeof module !== 'undefined') {
  module.exports = {
    COLONNE_DU_DROIT,
    droitsDuCompte,
    aLeDroit,
    lireDemandeDeDroits,
    ligneProfilsNouvelle,
    reponseProfil,
  };
}
