// Rapport de conversion, relecture des onglets écrits et déroulé de la conversion en fonction pure (lot-305.md § 6.8 et § 6.9).
// Les écritures et lectures réelles arrivent par `dependances` : Node teste le déroulé sans Google.

const EN_TETES_DU_RAPPORT = {
  Bilan: ['Clé', 'Valeur'],
  Resume: ['Onglet', 'État', 'Lignes lues', 'Lignes vides', 'Converties', 'Écartées', 'En anomalie', 'Colonnes ignorées', 'Colonnes calculées écartées'],
  Anomalies: ['Gravité', 'Onglet', 'Ligne du tableur', 'ID', 'Type', 'Colonne', 'Détail'],
  Libelles_sans_espece: ['Onglet', 'Libellé', 'Lignes'],
};
const TEXTE_A_FAIRE_DU_RAPPORT = 'Saisir etoiles.seuil_1, etoiles.seuil_2 et etoiles.seuil_3 dans l\'onglet Reglages';
const NOMBRE_MAXIMAL_D_ECARTS = 20;

// Une cellule qui commence par « = » serait prise pour une formule.
function protegerTexte(texte) {
  return typeof texte === 'string' && texte.startsWith('=') ? '\'' + texte : texte;
}

// `attendu` : { enTete, lignes } de convertirUnOnglet ; `lu` : le résultat de lireOnglet. Aucun écart ne porte de valeur.
function comparerOngletEcrit(attendu, lu, colonnesIgnorees) {
  const ecarts = [];
  const ajouter = (ligne, colonne) => {
    if (ecarts.length < NOMBRE_MAXIMAL_D_ECARTS) ecarts.push({ ligne, colonne });
  };
  const luEnTete = lu.enTete.map((nom) => texteDeCellule(nom));
  const memeEnTete = luEnTete.length === attendu.enTete.length && luEnTete.every((nom, i) => nom === attendu.enTete[i]);
  if (!memeEnTete) {
    ajouter(1, '');
    return { identique: false, ecarts };
  }
  const lignesLues = lu.lignes.filter((ligne) => attendu.enTete.some((nom) => texteDeCellule(ligne.valeurs[nom]) !== ''));
  if (lignesLues.length !== attendu.lignes.length) {
    ajouter(0, '');
    return { identique: false, ecarts };
  }
  attendu.lignes.forEach((ligneAttendue, i) => {
    attendu.enTete.forEach((nom, position) => {
      if (colonnesIgnorees.includes(nom)) return;
      if (texteDeCellule(lignesLues[i].valeurs[nom]) !== ligneAttendue[position]) ajouter(lignesLues[i].numero, nom);
    });
  });
  return { identique: ecarts.length === 0, ecarts };
}

function compterParGravite(signalements, gravite) {
  return signalements.filter((s) => s.gravite === gravite).length;
}

function lignesDuRapport(preparation, mode, maintenant, ecrit) {
  const oui = (valeur) => (valeur ? 'oui' : 'non');
  const bilan = [
    ['mode', mode],
    ['date', maintenant],
    ['convertible', oui(preparation.convertible)],
    ['ecrit', oui(ecrit)],
    ['bloquants', String(compterParGravite(preparation.signalements, 'bloquant'))],
    ['ecarts', String(compterParGravite(preparation.signalements, 'ecart'))],
    ['anomalies', String(compterParGravite(preparation.signalements, 'anomalie'))],
    ['a_faire', TEXTE_A_FAIRE_DU_RAPPORT],
  ];

  const parOnglet = {};
  preparation.onglets.forEach((resultat) => { parOnglet[resultat.onglet] = resultat; });
  const classement = preparation.classement;
  const etatDe = (nom) => {
    if (classement.repris.includes(nom)) return 'repris';
    if (classement.nonRepris.includes(nom)) return 'non repris';
    return 'inconnu';
  };
  const resume = preparation.noms.map((nom) => {
    const etat = etatDe(nom);
    const resultat = etat === 'repris' ? parOnglet[nom] : null;
    if (resultat === null) return [nom, etat, '', '', '', '', '', '', ''];
    const c = resultat.compte;
    return [
      nom, etat, String(c.lues), String(c.vides), String(c.converties), String(c.ecartees), String(c.enAnomalie),
      resultat.colonnesIgnorees.join(' ; '), resultat.colonnesEcartees.join(' ; '),
    ];
  });
  classement.manquants.forEach((nom) => resume.push([nom, 'manquant', '', '', '', '', '', '', '']));

  const anomalies = preparation.signalements.map((s) => [s.gravite, s.onglet, String(s.ligne), s.id, s.type, s.colonne, s.detail]);
  const libelles = preparation.libellesSansEspece.map((entree) => [entree.onglet, entree.libelle, String(entree.lignes)]);
  return { bilan, resume, anomalies, libelles };
}

// Des nombres seulement : aucun texte du tableur n'entre dans le journal d'exécution.
function resumerPourLeJournal(preparation) {
  const resume = {
    ongletsRepris: preparation.onglets.length,
    lignesLues: 0,
    lignesConverties: 0,
    lignesEcartees: 0,
    lignesEnAnomalie: 0,
  };
  preparation.onglets.forEach((resultat) => {
    resume.lignesLues += resultat.compte.lues;
    resume.lignesConverties += resultat.compte.converties;
    resume.lignesEcartees += resultat.compte.ecartees;
    resume.lignesEnAnomalie += resultat.compte.enAnomalie;
  });
  preparation.signalements.forEach((s) => {
    const cle = 'signalement_' + s.type;
    resume[cle] = (resume[cle] || 0) + 1;
  });
  return resume;
}

function erreurAvecEcarts(code, onglet, ecarts) {
  const erreur = creerErreur(code);
  erreur.ecarts = ecarts.map((ecart) => ({ onglet, ligne: ecart.ligne, colonne: ecart.colonne }));
  return erreur;
}

function memeEnTeteQue(lu, attendu) {
  return lu.length === attendu.length && lu.every((nom, i) => texteDeCellule(nom) === attendu[i]);
}

// Déroulé de la conversion (§ 6.9). `dependances` : lireEtat, ecrireEtat, sousVerrou, lireTableur, maintenant, ecrireRapport,
// ongletExiste, lireOnglet, lireEnTete, creerOnglet, ajouterLignes, trouverReglage, ajouterReglages, augmenterVersion, journaliser.
function convertirAvec(dependances) {
  const d = dependances;
  if (d.lireEtat() === 'terminee') throw creerErreur('conversion_deja_faite');

  return d.sousVerrou(() => {
    // Relu sous le verrou : une autre exécution a pu terminer entre-temps.
    const etatSousVerrou = d.lireEtat();
    if (etatSousVerrou === 'terminee') throw creerErreur('conversion_deja_faite');

    const maintenant = d.maintenant();
    const preparation = preparerConversion(d.lireTableur(), maintenant);
    if (!preparation.convertible) {
      d.ecrireRapport(preparation, 'conversion', false);
      throw creerErreur('tableur_non_convertible');
    }

    if (!etatSousVerrou) {
      const nomsDesOnglets = PLAN_DE_CONVERSION.map((entree) => entree.onglet).concat(ONGLETS_CREES_VIDES.map((entree) => entree.onglet));
      if (nomsDesOnglets.some((nom) => d.ongletExiste(nom))) throw creerErreur('contenu_non_vierge');
      d.ecrireEtat('en_cours');
    }

    const colonneDeLaDate = COLONNES_COMMUNES_AJOUTEES[1];
    preparation.onglets.forEach((resultat) => {
      const { onglet, enTete, lignes } = resultat;
      const attendu = { enTete, lignes };
      const ecrire = () => {
        if (lignes.length > 0) d.ajouterLignes(onglet, lignes.map((ligne) => ligne.map(protegerTexte)));
        const comparaison = comparerOngletEcrit(attendu, d.lireOnglet(onglet), []);
        if (!comparaison.identique) throw erreurAvecEcarts('relecture_differente', onglet, comparaison.ecarts);
      };
      if (!d.ongletExiste(onglet)) {
        d.creerOnglet(onglet, enTete);
        ecrire();
        return;
      }
      const present = d.lireOnglet(onglet);
      if (!memeEnTeteQue(present.enTete, enTete)) throw erreurAvecEcarts('reprise_impossible', onglet, [{ ligne: 1, colonne: '' }]);
      if (present.lignes.length === 0) {
        ecrire();
        return;
      }
      const comparaison = comparerOngletEcrit(attendu, present, [colonneDeLaDate]);
      if (!comparaison.identique) throw erreurAvecEcarts('reprise_impossible', onglet, comparaison.ecarts);
    });

    ONGLETS_CREES_VIDES.forEach((entree) => {
      if (!d.ongletExiste(entree.onglet)) {
        d.creerOnglet(entree.onglet, entree.enTete);
      } else if (!memeEnTeteQue(d.lireEnTete(entree.onglet), entree.enTete)) {
        throw erreurAvecEcarts('reprise_impossible', entree.onglet, [{ ligne: 1, colonne: '' }]);
      }
    });

    // Une clé déjà présente n'est jamais modifiée.
    const reglages = REGLAGES_CREES_PAR_LA_CONVERSION
      .filter((reglage) => d.trouverReglage(reglage.cle) === null)
      .map((reglage) => [reglage.cle, '', reglage.description, maintenant, AUTEUR_DE_LA_CONVERSION]);
    if (reglages.length > 0) d.ajouterReglages(reglages);

    d.augmenterVersion();
    d.ecrireEtat('terminee');
    d.ecrireRapport(preparation, 'conversion', true);
    d.journaliser(resumerPourLeJournal(preparation));
    return preparation;
  });
}

if (typeof module !== 'undefined') {
  module.exports = {
    EN_TETES_DU_RAPPORT,
    protegerTexte,
    comparerOngletEcrit,
    lignesDuRapport,
    resumerPourLeJournal,
    convertirAvec,
  };
}
