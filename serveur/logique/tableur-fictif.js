// Tableur fictif de la conversion et ce qu'on en attend (lot-305.md § 8.1) ; sert aux tests Node et à la recette dans l'environnement de test.
// Seulement des données fictives : « Bactérie A », « Valeur 1 »… Les en-têtes sont construits à partir de PLAN_DE_CONVERSION.

function tableurFictifDEssai() {
  let compteur = 0;
  const valeurSuivante = () => {
    compteur += 1;
    return 'Valeur ' + compteur;
  };
  const entreeDu = (onglet) => PLAN_DE_CONVERSION.find((entree) => entree.onglet === onglet);

  // `options` : sans (colonnes à retirer), avec (colonnes ajoutées en tête de liste), apres (colonnes ajoutées à la fin), inverser (ordre renversé).
  const enTeteDe = (entree, options) => {
    const idCree = typeof entree.identifiant.prefixe === 'string';
    let colonnes = entree.colonnes.filter((nom) => !(idCree && nom === entree.identifiant.colonne));
    colonnes = colonnes.filter((nom) => !entree.facultatives.includes(nom) || (options.gardees || []).includes(nom));
    if (options.inverser) colonnes = colonnes.slice().reverse();
    return (options.avant || []).concat(colonnes, options.apres || []);
  };

  // `lignes` : objets colonne → valeur ; `null` pour une ligne vide. Les colonnes non citées valent « Valeur n ».
  const construire = (onglet, options, lignes) => {
    const entree = entreeDu(onglet);
    const enTete = enTeteDe(entree, options);
    const matrice = [['Titre fictif'], ['Description fictive'], ['']];
    matrice.push(enTete);
    lignes.forEach((remplacements) => {
      if (remplacements === null) {
        matrice.push(enTete.map(() => ''));
        return;
      }
      matrice.push(enTete.map((nom) => {
        if (Object.prototype.hasOwnProperty.call(remplacements, nom)) return remplacements[nom];
        if (nom === 'Statut') return 'À valider';
        if (nom === 'Source' && entree.sources.length > 0) return 'S1';
        if (nom === 'Page') return 12;
        return valeurSuivante();
      }));
    });
    return matrice;
  };

  const matrices = {};
  matrices['Sources'] = construire('Sources', {}, [{ ID: 'S1' }, { ID: 'S2' }, { ID: 'S7' }]);
  matrices['Vocabulaire'] = construire('Vocabulaire', {}, [{ Source: 'S1 p.34' }, { Source: 'S2' }, { Source: '—' }]);
  matrices['Especes'] = construire('Especes', {}, [
    { ID: 'ENT-01', 'Taxon (libellé CASFM)': 'Bactérie A', 'Sources de l\'identité': 'S1 ; S2' },
    { ID: 'ENT-02', 'Taxon (libellé CASFM)': 'Bactérie B', 'Sources de l\'identité': 'S1', Statut: 'Validé ?' },
    { ID: 'CGP-01', 'Taxon (libellé CASFM)': 'Bactérie C', 'Sources de l\'identité': 'S7' },
    { ID: 'CGP-02', 'Taxon (libellé CASFM)': 'Bactérie C', 'Sources de l\'identité': 'S1 ; S7' },
  ]);
  matrices['RN_communes'] = construire('RN_communes', { gardees: ['ID espèce'] }, [
    { ID: 'RNC-01', 'Taxons concernés': 'Bactérie A', 'ID espèce': 'ENT-01;ENT-02' },
    { ID: 'RNC-02', 'Taxons concernés': 'Groupe fictif', 'ID espèce': 'ENT-99' },
    { ID: 'RNC-03', 'Taxons concernés': 'Groupe fictif', 'ID espèce': '' },
  ]);
  matrices['RN_specifiques'] = construire('RN_specifiques', { avant: ['Clé (formule)'], apres: ['Colonne inconnue'], inverser: true }, [
    { ID: 'RNS-001', Taxon: 'Bactérie A' },
    { ID: 'RNS-002', Taxon: 'Bactérie Z' },
    null,
    { ID: '', Taxon: 'Bactérie B' },
    { ID: 'RNS-003', Taxon: 'Bactérie C' },
    { ID: 'RNS-004', Taxon: 'Bactérie B', Source: '' },
    { ID: 'RNS-005', Taxon: 'bactérie a', Valeur: '=Valeur' },
  ]);
  matrices['Phenotypes'] = construire('Phenotypes', {}, [{ ID: 'PH-01' }, { ID: 'PH-02' }]);
  matrices['Regles'] = construire('Regles', { gardees: ['Source'] }, [{ ID: 'REG-01', Source: 'S1' }, { ID: 'REG-02', Source: 'S9' }]);
  matrices['Antibiogrammes_types'] = construire('Antibiogrammes_types', { avant: ['Clé (formule)'] }, [
    { Profil: 'AB-01', Antibiotique: 'Antibiotique X', 'CMI (mg/L)': 0.5 },
    { Profil: 'AB-01', Antibiotique: 'Antibiotique Y', 'CMI (mg/L)': 8 },
    null,
    { Profil: 'AB-02', Antibiotique: 'Antibiotique X', 'CMI (mg/L)': 16 },
    { Profil: 'AB-02', Antibiotique: 'Antibiotique X', 'CMI (mg/L)': 32 },
  ]);
  matrices['Concentrations_critiques'] = construire('Concentrations_critiques', { apres: ['Écart CASFM / EUCAST (formule)'] }, [
    { ID: 'CC-001', 'Remarque (résumé)': new Date(Date.UTC(2026, 10, 4)) },
  ]);
  matrices['Molecules_a_tester'] = construire('Molecules_a_tester', {}, [
    { ID: 'MT-001', Taxon: 'Bactérie B' },
    { ID: 'MT-002', Taxon: 'Bactérie Z' },
  ]);
  matrices['Posologies_CASFM'] = construire('Posologies_CASFM', {}, [{ ID: 'POS-001' }]);
  matrices['Posologies_EUCAST'] = construire('Posologies_EUCAST', {}, [{ ID: 'PE-001' }, { ID: 'pe-2' }]);

  const noms = [
    'Lisez-moi', 'Sources', 'Vocabulaire', 'Especes', 'RN_communes', 'RN_specifiques', 'RN_matrice', 'Phenotypes', 'Regles',
    'Antibiogrammes_types', 'Antibiogrammes_vue', 'Concentrations_critiques', 'Molecules_a_tester', 'Posologies_CASFM',
    'Posologies_EUCAST', 'Ecarts_ancien_tableur', 'Controles', 'Onglet inconnu',
  ];
  return { noms, matrices };
}

// Ce qu'on attend de la conversion du tableur fictif. `sansDate` : la Sheet fictive n'a que des textes, donc aucune date convertie.
function attenduDuTableurFictif(sansDate) {
  const s = (id, type) => ({ id, type });
  const compte = (lues, vides, converties, ecartees) => ({ lues, vides, converties, ecartees });
  const onglets = {
    Sources: { compte: compte(3, 0, 2, 1), signalements: [s('S7', 'ligne_ecartee_par_le_plan')] },
    Vocabulaire: { compte: compte(3, 0, 3, 0), signalements: [s('VOC-03', 'source_absente')] },
    Especes: {
      compte: compte(4, 0, 4, 0),
      signalements: [s('ENT-02', 'statut_inconnu'), s('CGP-01', 'source_ecartee_citee'), s('CGP-01', 'source_absente'), s('CGP-02', 'source_ecartee_citee')],
    },
    RN_communes: { compte: compte(3, 0, 3, 0), signalements: [s('RNC-02', 'id_espece_inconnu'), s('RNC-03', 'id_espece_vide')] },
    RN_specifiques: {
      compte: compte(6, 1, 5, 1),
      signalements: [
        s('', 'identifiant_absent'), s('RNS-002', 'id_espece_vide'), s('RNS-003', 'id_espece_vide'),
        s('RNS-004', 'source_absente'), s('RNS-005', 'id_espece_vide'),
      ],
    },
    Phenotypes: { compte: compte(2, 0, 2, 0), signalements: [s('PH-01', 'source_absente'), s('PH-02', 'source_absente')] },
    Regles: { compte: compte(2, 0, 2, 0), signalements: [s('REG-02', 'source_absente')] },
    Antibiogrammes_types: { compte: compte(4, 1, 4, 0), signalements: [s('ABL-004', 'cle_en_double')] },
    Concentrations_critiques: { compte: compte(1, 0, 1, 0), signalements: sansDate ? [] : [s('CC-001', 'date_convertie')] },
    Molecules_a_tester: { compte: compte(2, 0, 2, 0), signalements: [s('MT-002', 'id_espece_vide')] },
    Posologies_CASFM: { compte: compte(1, 0, 1, 0), signalements: [] },
    Posologies_EUCAST: { compte: compte(2, 0, 2, 0), signalements: [s('pe-2', 'identifiant_inattendu')] },
  };
  // Types qui rendent une ligne « en anomalie » (les lignes écartées et les écarts n'y comptent pas).
  const typesDEcart = ['ligne_ecartee_par_le_plan', 'identifiant_absent'];
  Object.keys(onglets).forEach((nom) => {
    const identifiants = [];
    onglets[nom].signalements.forEach((signal) => {
      if (!typesDEcart.includes(signal.type) && !identifiants.includes(signal.id)) identifiants.push(signal.id);
    });
    onglets[nom].compte.enAnomalie = identifiants.length;
  });
  return {
    onglets,
    idEspece: {
      'RNC-01': 'ENT-01;ENT-02', 'RNC-02': 'ENT-99', 'RNS-001': 'ENT-01', 'RNS-004': 'ENT-02', 'MT-001': 'ENT-02',
    },
    identifiantsCrees: {
      Vocabulaire: ['VOC-01', 'VOC-02', 'VOC-03'],
      Antibiogrammes_types: ['ABL-001', 'ABL-002', 'ABL-003', 'ABL-004'],
    },
    classement: { repris: 12, nonRepris: 5, inconnus: 1, manquants: 0 },
    convertible: true,
    // Lectures par identifiant que l'essai fait dans le fichier Contenu d'essai (étape 4) ; `colonne` et `valeur` : une cellule à relire.
    controles: [
      { onglet: 'Sources', cle: 'S7', present: false },
      { onglet: 'Sources', cle: 'S1', present: true },
      { onglet: 'Antibiogrammes_types', cle: 'ABL-001', present: true },
      { onglet: 'Vocabulaire', cle: 'VOC-01', present: true },
      { onglet: 'RN_specifiques', cle: 'RNS-001', present: true, colonne: 'ID espèce', valeur: 'ENT-01' },
      { onglet: 'RN_specifiques', cle: 'RNS-005', present: true, colonne: 'Valeur', valeur: '=Valeur' },
    ],
  };
}

// Matrice d'un onglet du tableur fictif ; un onglet hors plan n'a que quelques lignes de texte fictif.
function matriceFictiveDe(tableur, nom) {
  if (Object.prototype.hasOwnProperty.call(tableur.matrices, nom)) return tableur.matrices[nom];
  return [['Titre fictif'], ['Description fictive'], [''], ['Colonne fictive'], ['Texte fictif']];
}

if (typeof module !== 'undefined') {
  module.exports = { tableurFictifDEssai, attenduDuTableurFictif, matriceFictiveDe };
}
