// Tests du plan de conversion (lot-305.md § 8.2, tests 1 à 6) ; les en-têtes attendus sont écrits en entier, sur le plan du § 6.2 et du § 6.3.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const {
  PLAN_DE_CONVERSION, ONGLETS_NON_REPRIS, ONGLETS_CREES_VIDES, REGLAGES_CREES_PAR_LA_CONVERSION,
  COLONNES_DE_VALIDATION_DU_TABLEUR, COLONNE_ID_ESPECE, SUFFIXE_DE_COLONNE_CALCULEE, enTeteCibleDe,
} = chargerServeur();

const entree = (nom) => PLAN_DE_CONVERSION.find((e) => e.onglet === nom);

test('1. le plan a douze entrées dans l\'ordre du § 6.3, aux noms distincts et hors des onglets non repris ou vides', () => {
  assert.deepEqual(PLAN_DE_CONVERSION.map((e) => e.onglet), [
    'Sources', 'Vocabulaire', 'Especes', 'RN_communes', 'RN_specifiques', 'Phenotypes', 'Regles',
    'Antibiogrammes_types', 'Concentrations_critiques', 'Molecules_a_tester', 'Posologies_CASFM', 'Posologies_EUCAST',
  ]);
  assert.equal(new Set(PLAN_DE_CONVERSION.map((e) => e.onglet)).size, 12);
  for (const e of PLAN_DE_CONVERSION) {
    assert.equal(ONGLETS_NON_REPRIS.includes(e.onglet), false);
    assert.equal(ONGLETS_CREES_VIDES.some((v) => v.onglet === e.onglet), false);
  }
});

test('2. chaque entrée est cohérente : colonnes sans doublon, identifiant en premier, références dans les colonnes, ID espèce après le taxon', () => {
  for (const e of PLAN_DE_CONVERSION) {
    assert.equal(new Set(e.colonnes).size, e.colonnes.length, e.onglet);
    assert.equal(e.colonnes[0], e.identifiant.colonne, e.onglet);
    for (const nom of [...e.facultatives, ...e.sources, ...(e.cleNaturelle || []), ...(e.taxon ? [e.taxon] : [])]) {
      assert.ok(e.colonnes.includes(nom), e.onglet + ' : ' + nom);
    }
    assert.equal(e.colonnes.includes(COLONNE_ID_ESPECE), e.taxon !== null, e.onglet);
    if (e.taxon !== null) assert.equal(e.colonnes.indexOf(COLONNE_ID_ESPECE), e.colonnes.indexOf(e.taxon) + 1, e.onglet);
    assert.equal(e.colonnes.some((nom) => nom.endsWith(SUFFIXE_DE_COLONNE_CALCULEE)), false, e.onglet);
  }
});

test('3. la validation : quatre colonnes à la fin, dans l\'ordre, ou aucune', () => {
  for (const e of PLAN_DE_CONVERSION) {
    if (e.validation) assert.deepEqual(e.colonnes.slice(-4), COLONNES_DE_VALIDATION_DU_TABLEUR, e.onglet);
    else assert.equal(e.colonnes.some((nom) => COLONNES_DE_VALIDATION_DU_TABLEUR.includes(nom)), false, e.onglet);
  }
  assert.deepEqual(COLONNES_DE_VALIDATION_DU_TABLEUR, ['Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur']);
});

test('4. en-têtes cibles de RN_specifiques, Antibiogrammes_types, Sources et Vocabulaire, écrits en entier', () => {
  assert.deepEqual(enTeteCibleDe(entree('RN_specifiques')), [
    'ID', 'Taxon', 'ID espèce', 'Antibiotique', 'Valeur', 'Note du CASFM', 'Source', 'Page', 'Confiance de l\'extraction',
    'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur', 'Champs validés',
    'Archivé le', 'Modifié le', 'Modifié par',
  ]);
  assert.deepEqual(enTeteCibleDe(entree('Antibiogrammes_types')), [
    'ID', 'Profil', 'Phénotype', 'Mécanisme (titre CASFM)', 'Fréquence', 'Antibiotique', 'Résultat brut', 'CMI (mg/L)',
    'Interprétation rendue', 'Remarque de transcription', 'Source', 'Page', 'Confiance de l\'extraction',
    'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur', 'Champs validés',
    'Archivé le', 'Modifié le', 'Modifié par',
  ]);
  assert.deepEqual(enTeteCibleDe(entree('Sources')), ['ID', 'Source', 'Version', 'Fichier', 'Usage dans le tableur', 'Archivé le', 'Modifié le', 'Modifié par']);
  assert.deepEqual(enTeteCibleDe(entree('Vocabulaire')), ['ID', 'Domaine', 'Code', 'Signification', 'Source', 'Archivé le', 'Modifié le', 'Modifié par']);
});

test('5. onglets créés vides : les cinq en-têtes du § 6.2, sans Statut pour Mondes, Niveaux, Composition', () => {
  const en = (nom) => ONGLETS_CREES_VIDES.find((o) => o.onglet === nom).enTete;
  assert.deepEqual(ONGLETS_CREES_VIDES.map((o) => o.onglet), ['Mondes', 'Niveaux', 'Composition', 'Questions', 'Notions']);
  assert.deepEqual(en('Mondes'), ['ID', 'Parcours', 'Ordre', 'Nom', 'Visible', 'Milieu', 'Étoiles pour le boss', 'Seuil du boss', 'Questions du boss', 'Archivé le', 'Modifié le', 'Modifié par']);
  assert.deepEqual(en('Niveaux'), ['ID', 'Monde', 'Ordre', 'Type', 'Mécanique', 'Titre', 'Consigne', 'Simplifié', 'Certitude', 'Réglages', 'Archivé le', 'Modifié le', 'Modifié par']);
  assert.deepEqual(en('Composition'), ['ID', 'Niveau', 'Question', 'Ordre', 'Archivé le', 'Modifié le', 'Modifié par']);
  assert.deepEqual(en('Questions'), ['ID', 'Monde', 'Mécanique', 'Énoncé', 'Fait', 'Champ', 'Réponse propre', 'Leurres', 'Explication', 'Simplifiée', 'Palier', 'Plancher', 'Origine', 'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur', 'Archivé le', 'Modifié le', 'Modifié par']);
  assert.deepEqual(en('Notions'), ['ID', 'Thème', 'Énoncé du fait', 'Source', 'Page', 'Remarque', 'Statut', 'Validé par', 'Date de validation', 'Commentaire du validateur', 'Champs validés', 'Archivé le', 'Modifié le', 'Modifié par']);
  for (const nom of ['Mondes', 'Niveaux', 'Composition']) assert.equal(en(nom).includes('Statut'), false);
  assert.ok(en('Notions').includes('Champs validés'));
});

test('6. réglages créés : trois clés, aucune valeur', () => {
  assert.deepEqual(REGLAGES_CREES_PAR_LA_CONVERSION.map((r) => r.cle), ['etoiles.seuil_1', 'etoiles.seuil_2', 'etoiles.seuil_3']);
  for (const r of REGLAGES_CREES_PAR_LA_CONVERSION) {
    assert.deepEqual(Object.keys(r).sort(), ['cle', 'description']);
    assert.equal(typeof r.description, 'string');
  }
});
