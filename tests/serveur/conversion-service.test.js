// Tests du déroulé de la conversion (lot-305.md § 8.5, tests 32 à 42) : convertirAvec sur des doublures, le fichier Contenu est un objet en mémoire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const {
  convertirAvec, tableurFictifDEssai, PLAN_DE_CONVERSION, ONGLETS_CREES_VIDES, creerErreur, verifierLectureAutorisee,
} = chargerServeur();

const EN_TETE_REGLAGES = ['Clé', 'Valeur', 'Description', 'Modifié le', 'Modifié par'];
const code = (fn) => { try { fn(); } catch (e) { return e.code || e.message; } return null; };

// Fichier Contenu en mémoire + doublures. `options` : tableur, etat, onglets (déjà présents), echecAjout (n° d'appel), echecCreation (nom), verrouRefuse, relecture (fonction).
function monter(options = {}) {
  const contenu = { Reglages: { enTete: EN_TETE_REGLAGES, lignes: [['contenu.version', '0', 'Version du contenu', 'x', 'installation']] } };
  Object.assign(contenu, options.onglets || {});
  const etat = { valeur: options.etat === undefined ? null : options.etat };
  const journal = [];
  const appels = { ajouterLignes: [], creerOnglet: [], ecrireEtat: [], augmenterVersion: 0, ajouterReglages: [], rapports: [], sousVerrou: 0, lireTableur: 0, journaliser: [] };
  let nombreAjouts = 0;
  let date = options.date || '2026-12-01T00:00:00.000Z';
  const versOnglet = (nom) => {
    const o = contenu[nom];
    return {
      enTete: o.enTete,
      lignes: o.lignes.map((ligne, i) => ({ numero: i + 2, valeurs: Object.fromEntries(o.enTete.map((n, j) => [n, ligne[j]])) })),
    };
  };
  const deps = {
    lireEtat: () => etat.valeur,
    ecrireEtat: (e) => { appels.ecrireEtat.push(e); journal.push('etat'); etat.valeur = e; },
    sousVerrou: (fn) => {
      appels.sousVerrou += 1;
      if (options.verrouRefuse) throw creerErreur('occupe');
      return fn();
    },
    lireTableur: () => { appels.lireTableur += 1; return options.tableur || tableurFictifDEssai(); },
    maintenant: () => date,
    ecrireRapport: (preparation, mode, ecrit) => appels.rapports.push({ mode, ecrit, convertible: preparation.convertible }),
    ongletExiste: (nom) => Object.prototype.hasOwnProperty.call(contenu, nom),
    lireOnglet: (nom) => (options.relecture ? options.relecture(nom, versOnglet(nom)) : versOnglet(nom)),
    lireEnTete: (nom) => contenu[nom].enTete,
    creerOnglet: (nom, enTete) => {
      if (options.echecCreation === nom && !options.dejaEchoue) { options.dejaEchoue = true; throw new Error('coupure'); }
      appels.creerOnglet.push(nom); journal.push('creer');
      contenu[nom] = { enTete, lignes: [] };
    },
    ajouterLignes: (nom, lignes) => {
      nombreAjouts += 1;
      if (options.echecAjout === nombreAjouts) throw new Error('coupure');
      appels.ajouterLignes.push(nom); journal.push('ajouter');
      // Sheets rend « =Valeur » pour le texte protégé « '=Valeur ».
      contenu[nom].lignes.push(...lignes.map((l) => l.map((c) => (c.startsWith('\'=') ? c.slice(1) : c))));
    },
    trouverReglage: (cle) => {
      const i = contenu.Reglages.lignes.findIndex((l) => l[0] === cle);
      return i < 0 ? null : { numero: i + 2, valeurs: Object.fromEntries(EN_TETE_REGLAGES.map((n, j) => [n, contenu.Reglages.lignes[i][j]])) };
    },
    ajouterReglages: (lignes) => { appels.ajouterReglages.push(lignes); journal.push('reglages'); contenu.Reglages.lignes.push(...lignes); },
    augmenterVersion: () => { appels.augmenterVersion += 1; journal.push('version'); contenu.Reglages.lignes[0][1] = String(Number(contenu.Reglages.lignes[0][1]) + 1); },
    journaliser: (objet) => appels.journaliser.push(objet),
  };
  return { deps, contenu, etat, journal, appels, changerDate: (d) => { date = d; } };
}

const NOMS_DES_FAITS = PLAN_DE_CONVERSION.map((e) => e.onglet);
const NOMS_VIDES = ONGLETS_CREES_VIDES.map((e) => e.onglet);
const comptes = (contenu) => Object.fromEntries(Object.entries(contenu).map(([n, o]) => [n, o.lignes.length]));

test('32. première conversion : états, onglets, un ajout par onglet, réglages vides, version une fois en dernier', () => {
  const m = monter();
  convertirAvec(m.deps);
  assert.deepEqual(m.appels.ecrireEtat, ['en_cours', 'terminee']);
  assert.deepEqual(m.appels.creerOnglet, [...NOMS_DES_FAITS, ...NOMS_VIDES]);
  for (const nom of NOMS_DES_FAITS) assert.equal(m.appels.ajouterLignes.filter((n) => n === nom).length, 1, nom);
  for (const nom of NOMS_VIDES) assert.equal(m.contenu[nom].lignes.length, 0, nom);
  assert.equal(m.appels.ajouterReglages.length, 1);
  assert.deepEqual(m.appels.ajouterReglages[0].map((l) => [l[0], l[1]]), [['etoiles.seuil_1', ''], ['etoiles.seuil_2', ''], ['etoiles.seuil_3', '']]);
  assert.equal(m.appels.augmenterVersion, 1);
  assert.equal(m.journal.lastIndexOf('version'), m.journal.length - 2);
  assert.equal(m.journal.at(-1), 'etat');
  assert.equal(m.journal.indexOf('reglages') < m.journal.indexOf('version'), true);
  assert.equal(m.contenu.Reglages.lignes[0][1], '1');
  assert.deepEqual(m.appels.rapports, [{ mode: 'conversion', ecrit: true, convertible: true }]);
  assert.equal(m.contenu.RN_specifiques.lignes.length, 5);
  assert.equal(m.appels.journaliser.length, 1);
  for (const valeur of Object.values(m.appels.journaliser[0])) assert.equal(typeof valeur, 'number');
});

test('33. tout se passe dans un seul appel de sousVerrou', () => {
  const m = monter();
  convertirAvec(m.deps);
  assert.equal(m.appels.sousVerrou, 1);
});

test('34. état terminee : conversion_deja_faite, rien lu ni écrit', () => {
  const m = monter({ etat: 'terminee' });
  assert.equal(code(() => convertirAvec(m.deps)), 'conversion_deja_faite');
  assert.equal(m.appels.lireTableur, 0);
  assert.equal(m.appels.sousVerrou, 0);
  assert.deepEqual(m.journal, []);
});

test('35. défaut bloquant : tableur_non_convertible, rapport sans écriture, rien dans le fichier Contenu', () => {
  const t = tableurFictifDEssai();
  t.noms = t.noms.filter((n) => n !== 'Regles');
  const m = monter({ tableur: t });
  assert.equal(code(() => convertirAvec(m.deps)), 'tableur_non_convertible');
  assert.deepEqual(m.appels.rapports, [{ mode: 'conversion', ecrit: false, convertible: false }]);
  assert.deepEqual(m.appels.creerOnglet, []);
  assert.deepEqual(m.appels.ajouterLignes, []);
  assert.deepEqual(m.appels.ecrireEtat, []);
  assert.equal(m.appels.augmenterVersion, 0);
  assert.equal(m.etat.valeur, null);
});

test('36. état absent et onglet de faits déjà présent : contenu_non_vierge, rien écrit', () => {
  const m = monter({ onglets: { Especes: { enTete: ['ID'], lignes: [] } } });
  assert.equal(code(() => convertirAvec(m.deps)), 'contenu_non_vierge');
  assert.deepEqual(m.journal, []);
  assert.equal(m.etat.valeur, null);
  const m2 = monter({ onglets: { Mondes: { enTete: ['ID'], lignes: [] } } });
  assert.equal(code(() => convertirAvec(m2.deps)), 'contenu_non_vierge');
});

test('37. reprise après une coupure au cinquième ajout', () => {
  const m = monter({ echecAjout: 5 });
  assert.equal(code(() => convertirAvec(m.deps)), 'coupure');
  assert.equal(m.etat.valeur, 'en_cours');
  assert.equal(m.appels.augmenterVersion, 0);
  const avant = m.appels.ajouterLignes.length;
  assert.equal(avant, 4);
  m.changerDate('2026-12-02T00:00:00.000Z');
  convertirAvec(m.deps);
  const apres = m.appels.ajouterLignes.slice(avant);
  assert.deepEqual(apres.slice(0, 3), [NOMS_DES_FAITS[4], NOMS_DES_FAITS[5], NOMS_DES_FAITS[6]]);
  for (const nom of NOMS_DES_FAITS.slice(0, 4)) assert.equal(apres.includes(nom), false, nom);
  for (const nom of NOMS_DES_FAITS) assert.equal(m.appels.ajouterLignes.filter((n) => n === nom).length, 1, nom);
  assert.equal(m.etat.valeur, 'terminee');
  assert.equal(m.appels.augmenterVersion, 1);
  assert.equal(m.contenu.Reglages.lignes[0][1], '1');
  const reference = monter();
  convertirAvec(reference.deps);
  assert.deepEqual(comptes(m.contenu), comptes(reference.contenu));
  assert.equal(m.contenu.RN_specifiques.lignes.length, 5);
  assert.equal(m.contenu.Sources.lignes.length, 2);
});

test('38. coupure après les douze onglets de faits : la relance n\'écrit que les onglets vides, les réglages et la version', () => {
  const m = monter({ echecCreation: 'Mondes' });
  assert.equal(code(() => convertirAvec(m.deps)), 'coupure');
  assert.equal(m.appels.ajouterLignes.length, 12);
  m.changerDate('2026-12-02T00:00:00.000Z');
  convertirAvec(m.deps);
  assert.equal(m.appels.ajouterLignes.length, 12);
  assert.deepEqual(m.appels.creerOnglet.slice(12), NOMS_VIDES);
  assert.equal(m.appels.ajouterReglages.length, 1);
  assert.equal(m.appels.augmenterVersion, 1);
  assert.equal(m.etat.valeur, 'terminee');
});

test('39. reprise alors qu\'un onglet écrit diffère du tableur : reprise_impossible, rien d\'autre écrit', () => {
  const m = monter({ echecCreation: 'Mondes' });
  code(() => convertirAvec(m.deps));
  const colonne = m.contenu.Regles.enTete.indexOf('Résumé de la règle');
  m.contenu.Regles.lignes[0][colonne] = 'Texte changé à la main';
  const ecritures = [m.appels.ajouterLignes.length, m.appels.creerOnglet.length];
  assert.equal(code(() => convertirAvec(m.deps)), 'reprise_impossible');
  assert.deepEqual([m.appels.ajouterLignes.length, m.appels.creerOnglet.length], ecritures);
  assert.equal(m.appels.augmenterVersion, 0);
  assert.equal(m.etat.valeur, 'en_cours');
  // Un en-tête différent est aussi une reprise impossible.
  const m2 = monter({ echecCreation: 'Mondes' });
  code(() => convertirAvec(m2.deps));
  m2.contenu.Regles.enTete = [...m2.contenu.Regles.enTete.slice(1), m2.contenu.Regles.enTete[0]];
  assert.equal(code(() => convertirAvec(m2.deps)), 'reprise_impossible');
});

test('40. relecture différente : relecture_differente, état en_cours, écarts sans valeur', () => {
  const relecture = (nom, lu) => {
    if (nom !== 'Posologies_CASFM') return lu;
    const i = lu.enTete.indexOf('Molécule');
    return { ...lu, lignes: lu.lignes.map((l) => ({ ...l, valeurs: { ...l.valeurs, Molécule: 'Texte relu autrement' } })) };
  };
  const m = monter({ relecture });
  let erreur = null;
  try { convertirAvec(m.deps); } catch (e) { erreur = e; }
  assert.equal(erreur.code, 'relecture_differente');
  assert.equal(m.etat.valeur, 'en_cours');
  assert.deepEqual(erreur.ecarts, [{ onglet: 'Posologies_CASFM', ligne: 2, colonne: 'Molécule' }]);
  const texte = JSON.stringify(erreur.ecarts);
  for (const interdit of ['Valeur ', 'Bactérie', 'Texte relu']) assert.equal(texte.includes(interdit), false, interdit);
  assert.equal(m.appels.augmenterVersion, 0);
});

test('41. une clé de réglage déjà présente n\'est pas modifiée', () => {
  const m = monter();
  m.contenu.Reglages.lignes.push(['etoiles.seuil_2', '50', 'Description', 'x', 'auteur']);
  convertirAvec(m.deps);
  assert.deepEqual(m.contenu.Reglages.lignes.find((l) => l[0] === 'etoiles.seuil_2'), ['etoiles.seuil_2', '50', 'Description', 'x', 'auteur']);
  assert.deepEqual(m.appels.ajouterReglages[0].map((l) => l[0]), ['etoiles.seuil_1', 'etoiles.seuil_3']);
});

test('42. verrou non obtenu : occupe, rien écrit', () => {
  const m = monter({ verrouRefuse: true });
  assert.equal(code(() => convertirAvec(m.deps)), 'occupe');
  assert.deepEqual(m.journal, []);
  assert.deepEqual(comptes(m.contenu), { Reglages: 1 });
});

test('43. listerOnglets et lireValeursBrutes sont refusées sur le fichier de comptes de Carnet Réa', () => {
  const refus = (demande) => code(() => verifierLectureAutorisee('carnet', 'carnet', demande));
  assert.equal(refus({ fonction: 'listerOnglets' }), 'lecture_interdite');
  for (const onglet of ['Sessions', 'Utilisateurs', 'Config', 'Autre']) {
    assert.equal(refus({ fonction: 'lireValeursBrutes', onglet }), 'lecture_interdite', onglet);
  }
  assert.equal(code(() => verifierLectureAutorisee('autre', 'carnet', { fonction: 'listerOnglets' })), null);
});

test('« =Valeur » est écrit protégé puis relu à l\'identique (RNS-005)', () => {
  const m = monter();
  convertirAvec(m.deps);
  const colonne = m.contenu.RN_specifiques.enTete.indexOf('Valeur');
  assert.ok(m.contenu.RN_specifiques.lignes.some((l) => l[colonne] === '=Valeur'));
});
