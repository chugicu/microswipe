// Arrivée d'un compte : consentement, pseudo et classement dans l'onglet Profils, état rendu par l'action profil, et fonction d'essai (lot-312.md § 6.7 et § 6.8).
// N'écrit que dans Profils du fichier Joueurs ; Carnet Réa est seulement lu.

function dependancesDeLArrivee() {
  return {
    lirePropriete: lirePropriete,
    lireEnTete: lireEnTete,
    lireColonnes: lireColonnes,
    ecrireLigne: ecrireLigne,
    ajouterLignes: ajouterLignes,
    sousVerrou: sousVerrou,
    maintenant: maintenant,
    journaliserErreur: journaliserErreur,
    lireOrigineDuCompte: lireOrigineDuCompte,
  };
}

// Deux colonnes de plus que la session dans Utilisateurs, en lecture seule (liste fermée de stockage-regles.js).
function lireOrigineDuCompte(idCompte) {
  const lignes = lireColonnes(lirePropriete('ID_CARNET_REA'), 'Utilisateurs', COLONNES_UTILISATEURS_DE_L_ARRIVEE);
  return origineSelonCompte(trouverCompte(lignes, idCompte), ROLE_INTERNE_CARNET_REA);
}

// Droits et état d'arrivée, en une seule lecture de Profils.
function lireProfilComplet(idCompte, deps) {
  const d = deps || dependancesDeLArrivee();
  const lignes = d.lireColonnes(d.lirePropriete('ID_JOUEURS'), 'Profils', COLONNES_DE_L_ARRIVEE);
  const droits = droitsDuCompte(lignes, idCompte);
  if (droits.doublon) d.journaliserErreur('profil', creerErreur('profil_en_double'));
  return {
    contenu: droits.contenu,
    resultats: droits.resultats,
    arrivee: droits.doublon ? null : arriveeDuCompte(ligneDuCompteDansProfils(lignes, idCompte).ligne),
  };
}

// À appeler sous le verrou : rend l'identifiant du fichier, l'en-tête et la ligne du compte, relus.
function ligneRelueDeProfils(d, idCompte) {
  const idJoueurs = d.lirePropriete('ID_JOUEURS');
  const enTete = d.lireEnTete(idJoueurs, 'Profils');
  if (!COLONNES_DE_L_ARRIVEE.every((nom) => enTete.indexOf(nom) !== -1)) throw creerErreur('configuration_invalide');
  const lignes = d.lireColonnes(idJoueurs, 'Profils', COLONNES_DE_L_ARRIVEE);
  const trouve = ligneDuCompteDansProfils(lignes, idCompte);
  if (trouve.doublon) throw creerErreur('profil_en_double');
  return { idJoueurs, enTete, lignes, ligne: trouve.ligne };
}

function actionConsentir(message, contexte, deps) {
  const d = deps || dependancesDeLArrivee();
  const idCompte = contexte.idCompte;
  if (message.version !== VERSION_NOTICE_EN_COURS) throw creerErreur('notice_inconnue');

  // Hors du verrou : Carnet Réa n'est lu que si l'origine reste à écrire.
  const avant = ligneDuCompteDansProfils(d.lireColonnes(d.lirePropriete('ID_JOUEURS'), 'Profils', ['ID compte', 'Origine']), idCompte);
  let origine = null;
  if (!avant.doublon && (!avant.ligne || texteDeCellule(avant.ligne.valeurs.Origine) === '')) {
    try {
      origine = d.lireOrigineDuCompte(idCompte);
    } catch (erreur) {
      d.journaliserErreur('consentir', creerErreur('comptes_indisponibles'));
      throw creerErreur('comptes_indisponibles');
    }
  }

  return d.sousVerrou(() => {
    const lu = ligneRelueDeProfils(d, idCompte);
    const ecritures = ecrituresDuConsentement({ ligne: lu.ligne, idCompte, version: message.version, recuLe: d.maintenant(), origine });
    if (ecritures.nouvelle) {
      d.ajouterLignes(lu.idJoueurs, 'Profils', [lu.enTete.map((nom) => ecritures.nouvelle[nom] || '')]);
    } else if (ecritures.cellules) {
      d.ecrireLigne(lu.idJoueurs, 'Profils', lu.ligne.numero, ecritures.cellules);
    }
    return { ok: true, arrivee: arriveeDuCompte(ligneRelueDeProfils(d, idCompte).ligne) };
  });
}

function actionReglerClassement(message, contexte, deps) {
  const d = deps || dependancesDeLArrivee();
  const idCompte = contexte.idCompte;
  const classement = message.classement;
  if (classement !== 'oui' && classement !== 'non') throw creerErreur('champ_invalide');
  const pseudo = classement === 'oui' ? nettoyerPseudoRecu(message.pseudo) : '';
  if (classement === 'oui' && motifDuPseudo(pseudo) !== null) throw creerErreur('pseudo_invalide');

  return d.sousVerrou(() => {
    const lu = ligneRelueDeProfils(d, idCompte);
    if (!lu.ligne || arriveeDuCompte(lu.ligne).consentementLe === null) throw creerErreur('consentement_absent');
    if (classement === 'oui' && pseudoDejaPris(lu.lignes, idCompte, pseudo)) throw creerErreur('pseudo_pris');
    d.ecrireLigne(lu.idJoueurs, 'Profils', lu.ligne.numero, ecrituresDuClassement({ classement, pseudo }));
    return { ok: true, arrivee: arriveeDuCompte(ligneRelueDeProfils(d, idCompte).ligne) };
  });
}

// Lancée à la main depuis l'éditeur Apps Script ; jamais enregistrée dans le routeur.
// Sans session ni lecture de Carnet Réa : deux comptes fictifs, origine en doublure. Les deux lignes restent dans le Contenu Joueurs de test.
function essaiArrivee() {
  if (lirePropriete('ENVIRONNEMENT') !== 'test') throw new Error('essaiArrivee ne se lance qu\'en environnement de test.');
  const a = 'compte-essai-312a';
  const b = 'compte-essai-312b';
  const deps = dependancesDeLArrivee();
  deps.lireOrigineDuCompte = (idCompte) => (idCompte === a ? 'autonome' : 'service');
  const idJoueurs = lirePropriete('ID_JOUEURS');
  const lignesDeProfils = () => lireColonnes(idJoueurs, 'Profils', ['ID compte', 'Origine', 'Classement']);
  const code = (action, idCompte, message) => {
    try {
      action(message, { idCompte }, deps);
      return 'ok';
    } catch (erreur) {
      return codeDeLErreur(erreur) || 'erreur_interne';
    }
  };

  const avant = lignesDeProfils().length;
  const codes = [
    code(actionConsentir, a, { version: VERSION_NOTICE_EN_COURS }),
    code(actionConsentir, a, { version: VERSION_NOTICE_EN_COURS }),
    code(actionConsentir, b, { version: VERSION_NOTICE_EN_COURS }),
    code(actionReglerClassement, a, { classement: 'oui', pseudo: 'Essai 312' }),
    code(actionReglerClassement, b, { classement: 'oui', pseudo: 'essai-312' }),
    code(actionReglerClassement, b, { classement: 'non' }),
    code(actionConsentir, a, { version: VERSION_NOTICE_EN_COURS + 1 }),
  ];
  const apres = lignesDeProfils();
  const essai = (idCompte) => {
    const ligne = ligneDuCompteDansProfils(apres, idCompte).ligne;
    return ligne ? { origine: texteDeCellule(ligne.valeurs.Origine), classement: texteDeCellule(ligne.valeurs.Classement) } : null;
  };
  console.log(JSON.stringify({ codes, lignesAvant: avant, lignesApres: apres.length, a: essai(a), b: essai(b) }));
}

if (typeof module !== 'undefined') {
  module.exports = { actionConsentir, actionReglerClassement, lireProfilComplet, lireOrigineDuCompte };
}
