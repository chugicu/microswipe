// Tests 10 à 21 du lot 403 : déroulé du recalcul par tranches, sur des onglets, des propriétés et un journal en mémoire. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { brancherLaSynchronisation, copie, element, etatEnOnglets, mondeElo, ongletsEnEtat, S } from './aide-elo.js';
import { REGLAGES_ELO_DE_TEST } from './elo-donnees-de-test.js';

const code = (fn) => { try { fn(); } catch (e) { return S.codeDeLErreur(e) ?? e.message; } return null; };
const JOURNAL = Object.fromEntries(S.journalFictifDuRecalcul().map(({ annee, lignes }) => [annee, lignes]));
const PETITS = { tailleDuBloc: 7, dureeDeTravailMs: 0 };

// Pose sur le monde du lot 402 les dépendances du service ; `s.ecrits` : écritures, dans l'ordre.
function monde({ journal = copie(JOURNAL), ...options } = {}) {
  const s = brancherLaSynchronisation(mondeElo(options));
  Object.assign(s, { annees: journal, proprietes: {}, fichier: null, ecrits: [], maintenantMs: Date.UTC(2027, 1, 1), blocsLus: 0 });
  // Les propriétés du lot 402 sont celles que lit le traitement `elo`.
  const lirePropriete = (nom) => {
    if (nom === 'ELO_EMPREINTE') return s.empreinte;
    if (nom === 'ELO_A_RECALCULER') return s.note === null ? null : JSON.stringify(s.note);
    return s.proprietes[nom] ?? null;
  };
  const enTetes = { Scores: S.EN_TETE_SCORES, Etalonnage: S.EN_TETE_ETALONNAGE };
  const ecrireOnglet = (nom, { entieres, nouvelles }) => {
    s.ecrits.push(nom);
    entieres.forEach(({ numero, valeurs }) => { s.onglets[nom][numero - 2] = Object.fromEntries(enTetes[nom].map((c, i) => [c, valeurs[i]])); });
    nouvelles.forEach((valeurs) => s.ajouter(nom, Object.fromEntries(enTetes[nom].map((c, i) => [c, valeurs[i]]))));
  };
  s.d = {
    exigerDroit: () => {},
    maintenant: () => new Date(s.maintenantMs).toISOString(),
    tempsEcouleMs: () => 0,
    sousVerrou: (fn) => fn(),
    lireReglagesBruts: () => ({ ...s.reglages }),
    lireQuestions: () => copie(s.questions),
    listerNomsDeProprietes: () => [...Object.keys(s.annees).map((a) => `JOURNAL_${a}`), 'ID_CONTENU'],
    lireEtatDuRecalcul: () => JSON.parse(s.fichier),
    ecrireEtatDuRecalcul: (etat) => { s.fichier = JSON.stringify(etat); },
    lirePropriete,
    ecrirePropriete: (nom, valeur) => {
      s.ecrits.push(nom);
      if (nom === 'ELO_EMPREINTE') s.empreinte = valeur;
      else s.proprietes[nom] = valeur;
    },
    effacerPropriete: (nom) => {
      s.ecrits.push(nom);
      if (nom === 'ELO_A_RECALCULER') s.note = null;
      else delete s.proprietes[nom];
    },
    lireBlocDuJournal: (annee, premiere, nombre) => {
      s.blocsLus += 1;
      return copie(s.annees[annee].slice(premiere - 2, premiere - 2 + nombre));
    },
    lireOngletsDeLaBascule: () => ({
      ...Object.fromEntries([['scores', 'Scores'], ['etalonnage', 'Etalonnage']].map(([c, nom]) => [c, s.onglets[nom] ? { enTete: [...enTetes[nom]], lignes: s.lignes(nom) } : null])),
      suivi: Object.keys(s.suivi).map((idCompte, i) => ({ idCompte, numero: i + 2, etatSuivi: S.lireEtatSuivi(s.suivi[idCompte]) })),
    }),
    ecrireLaBascule: (e) => {
      ecrireOnglet('Etalonnage', e.etalonnage);
      ecrireOnglet('Scores', e.scores);
      s.ecrits.push('Suivi');
      e.suivi.forEach(({ idCompte, etatSuivi }) => { s.suivi[idCompte] = S.ecrireEtatSuivi(etatSuivi); });
    },
    journaliserErreur: (contexte, erreur) => s.erreurs.push([contexte, S.codeDeLErreur(erreur) ?? erreur.message]),
  };
  s.tranche = (ordre, surcharge = {}) => copie(S.traiterTrancheDeRecalcul({ ordre }, 'compte-admin', { ...s.d, ...surcharge }));
  s.recalculer = (surcharge = {}, premier = 'lancer') => {
    let reponse = s.tranche(premier, surcharge);
    let appels = 1;
    while (reponse.ok && !reponse.termine) {
      assert.ok((appels += 1) < 200, 'le recalcul ne finit pas');
      reponse = s.tranche('continuer', surcharge);
    }
    return { reponse, appels };
  };
  // Sans « Calculé le », ni les lignes vidées.
  s.resultat = () => ({
    ...ongletsEnEtat(s),
    provisoires: Object.fromEntries((s.onglets.Scores ?? []).filter((l) => l.ELO !== '').map((l) => [l['ID compte'], l.Provisoire])),
  });
  return s;
}

const lignesDe = (journal) => Object.keys(journal).sort().flatMap((annee) => journal[annee]);

// Résultat attendu : le rejeu du journal, sans les lignes déjà vues.
function rejeu(s, journal = s.annees) {
  const derniers = {};
  const reponses = lignesDe(journal).filter((l) => S.classerLigneDuJournal(derniers, l) === 'nouvelle').map(S.reponseDepuisLeJournal);
  const lus = S.lireReglagesElo(s.reglages).reglages;
  const etat = etatEnOnglets(S.rejouerReponsesElo(reponses, S.indexerQuestionsElo(s.questions), s.reglages).etat);
  return { ...etat, provisoires: Object.fromEntries(Object.entries(etat.internes).map(([c, i]) => [c, S.estProvisoire(i, lus) ? 'oui' : 'non'])) };
}

// Le journal fictif passé au fil de l'eau. Les modes qui ne passent pas par `synchroniser` (et la ligne d'avant l'amendement) suivent la voie du pré-test.
function filDeLEau(s) {
  const paquets = [];
  for (const ligne of lignesDe(JOURNAL)) {
    const parLaSynchro = S.MODES_ADMIS.includes(ligne.Mode) && ligne['Réponses proposées'] !== '';
    const cle = [ligne['ID compte'], ligne.ID.split('-')[0], parLaSynchro].join();
    if (paquets.at(-1)?.cle !== cle) paquets.push({ cle, compte: ligne['ID compte'], parLaSynchro, elements: [] });
    const { question, mode, resultat, reTest, reponsesProposees } = S.reponseDepuisLeJournal(ligne);
    const [installation, numero] = ligne.ID.split('-');
    paquets.at(-1).elements.push(element(Number(numero), { question, mode, resultat, reTest, reponsesProposees }, installation));
  }
  paquets.forEach(({ compte, parLaSynchro, elements }, i) => {
    if (parLaSynchro) {
      assert.equal(s.synchroniser(elements, compte).ok, true);
      // Un paquet sur trois est renvoyé, comme après une réponse perdue.
      if (i % 3 === 0) assert.ok(s.synchroniser(elements, compte).resultats.every((r) => r.statut === 'deja_recu'));
      return;
    }
    let etat = S.lireEtatSuivi(s.suivi[compte] ?? []);
    const nouveaux = elements.filter((e) => S.numeroDeLId(e.id) > (etat.installations[e.id.split('-')[0]] ?? 0));
    if (nouveaux.length === 0) return;
    etat = S.majInstallations(etat, elements[0].id.split('-')[0], elements);
    etat = S.executerTraitementElo({ idCompte: compte, recuLe: 'R', reponses: nouveaux, etatSuivi: etat }, s.dependances) ?? etat;
    s.suivi[compte] = S.ecrireEtatSuivi(etat);
  });
  assert.deepEqual(s.erreurs, []);
}

const apresLeFil = () => { const s = monde(); filDeLEau(s); s.ecrits.length = 0; return s; };

test('10. recalcul identique au calcul au fil de l’eau', () => {
  const s = apresLeFil();
  const avant = s.resultat();
  assert.deepEqual([Object.keys(avant.internes).length, avant.provisoires['compte-essai-A']], [3, 'non']);
  assert.ok(Object.keys(avant.questions).length > 0);
  const installations = Object.keys(s.suivi).map((c) => S.lireEtatSuivi(s.suivi[c]).installations);
  const { reponse, appels } = s.recalculer();
  assert.equal(appels, 1);
  assert.deepEqual(s.resultat(), avant);
  assert.deepEqual(Object.keys(s.suivi).map((c) => S.lireEtatSuivi(s.suivi[c]).installations), installations);
  assert.deepEqual([reponse.resume.reponses, reponse.resume.doublons, reponse.resume.internes], [117, 3, 3]);
});

test('11. reprise après des tranches tuées', () => {
  const s = apresLeFil();
  const avant = s.resultat();
  let reponse = s.tranche('lancer', PETITS);
  let appels = 1;
  let tuees = 0;
  while (!reponse.termine) {
    assert.ok((appels += 1) < 200);
    if (appels % 3 === 0) {
      tuees += 1;
      // Tuée après sa lecture : ni l'état n'est écrit, ni la propriété de la tranche effacée.
      const lue = { fichier: s.fichier };
      const tranche = JSON.stringify({ debut: s.d.maintenant() });
      assert.equal(code(() => s.tranche('continuer', { ...PETITS, lireBlocDuJournal: (...a) => { s.d.lireBlocDuJournal(...a); throw new Error('tuée'); } })), 'tuée');
      assert.equal(s.fichier, lue.fichier);
      s.proprietes.RECALCUL_ELO_TRANCHE = tranche;
      assert.equal(code(() => s.tranche('continuer', PETITS)), 'recalcul_deja_en_cours');
      s.maintenantMs += S.DUREE_MAX_D_UNE_TRANCHE_MS;
    }
    reponse = s.tranche('continuer', PETITS);
  }
  assert.ok(tuees > 3);
  assert.deepEqual(s.resultat(), avant);
  assert.equal(reponse.resume.reponses, 117);
});

test('12. bascule interrompue, refaite en entier', () => {
  const s = apresLeFil();
  const avant = s.resultat();
  const boum = { ecrireLaBascule: (e) => { s.d.ecrireLaBascule({ etalonnage: e.etalonnage, scores: { entieres: [], nouvelles: [] }, suivi: [] }); throw new Error('coupée'); } };
  assert.equal(code(() => s.tranche('lancer', boum)), 'coupée');
  assert.deepEqual([s.proprietes.RECALCUL_ELO_ETAT, JSON.parse(s.fichier).phase, s.proprietes.RECALCUL_ELO_TRANCHE], ['en_cours', 'bascule', undefined]);
  assert.equal(s.tranche('continuer').termine, true);
  assert.deepEqual(s.resultat(), avant);
});

test('13. rattrapage et réparation', () => {
  const s = apresLeFil();
  // Un paquet compté deux fois dans Etalonnage, et des réponses jamais passées par le fil de l'eau.
  const abimee = s.onglets.Etalonnage[0];
  Object.assign(abimee, { ELO: '1', 'Réponses comptées': '99' });
  s.annees[2002].push(...[1, 2, 3].map((n) => ({ ...JOURNAL[2001][0], ID: `rattrape01-00000${n}`, 'ID compte': 'compte-tard', Mode: 'classé', Question: `Q-00000${n}` })));
  s.note = { raison: 'reglages_invalides', depuis: 'x' };
  s.recalculer();
  assert.deepEqual(s.resultat(), rejeu(s));
  assert.equal(s.resultat().internes['compte-tard'].reponsesComptees, 3);
  assert.equal(s.note, null);
});

test('14. réglages ou questions modifiés', () => {
  const s = apresLeFil();
  s.reglages['elo.question.poids_entrainement'] = '0';
  s.recalculer();
  assert.deepEqual(s.resultat(), rejeu(s));
  assert.equal(s.empreinte, S.empreinteDesReglagesElo(s.reglages));

  const enRoute = (changer) => {
    const m = monde();
    for (let i = 0; i < 6; i += 1) m.tranche(i === 0 ? 'lancer' : 'continuer', PETITS);
    changer(m);
    const { reponse } = m.recalculer(PETITS, 'continuer');
    assert.equal(reponse.resume.redemarrages, 1);
    const dUnBloc = monde({ reglages: m.reglages, questions: m.questions });
    dUnBloc.recalculer();
    assert.deepEqual(m.resultat(), dUnBloc.resultat());
  };
  enRoute((m) => { m.reglages['elo.question.k'] = '0:6'; });
  enRoute((m) => { m.questions.find((q) => q.ID === JOURNAL[2001][0].Question).Palier = 'difficile'; });
});

test('15. réglages invalides', () => {
  const s = monde({ reglages: { ...REGLAGES_ELO_DE_TEST, 'elo.paliers': '', 'elo.interne.k': 'x' } });
  assert.deepEqual(s.tranche('lancer'), {
    ok: false, erreur: 'reglages_invalides', defauts: [{ cle: 'elo.interne.k', defaut: 'illisible' }, { cle: 'elo.paliers', defaut: 'illisible' }],
  });
  assert.deepEqual([s.ecrits, s.fichier, s.blocsLus], [[], null, 0]);
  const m = monde();
  m.tranche('lancer', PETITS);
  const bon = m.reglages['elo.paliers'];
  m.reglages['elo.paliers'] = '';
  assert.equal(m.tranche('continuer', PETITS).erreur, 'reglages_invalides');
  assert.deepEqual([m.proprietes.RECALCUL_ELO_ETAT, m.proprietes.RECALCUL_ELO_TRANCHE], ['en_cours', undefined]);
  m.reglages['elo.paliers'] = bon;
  assert.equal(m.recalculer(PETITS, 'continuer').reponse.resume.redemarrages, 0);
  assert.deepEqual(m.resultat(), rejeu(m));
});

test('16. un seul recalcul à la fois', () => {
  const s = monde();
  assert.equal(code(() => s.tranche('continuer')), 'recalcul_non_lance');
  s.tranche('lancer', PETITS);
  assert.equal(code(() => s.tranche('lancer')), 'recalcul_deja_en_cours');
  s.proprietes.RECALCUL_ELO_TRANCHE = JSON.stringify({ debut: new Date(s.maintenantMs - 60000).toISOString() });
  assert.equal(code(() => s.tranche('continuer')), 'recalcul_deja_en_cours');
  assert.equal(code(() => s.tranche('autre')), 'message_invalide');
});

test('17. droit exigé d’abord', () => {
  const s = monde();
  const refuser = { exigerDroit: (compte, droit) => { assert.equal(droit, 'contenu'); throw S.creerErreur('droit_refuse'); } };
  assert.equal(code(() => s.tranche('lancer', refuser)), 'droit_refuse');
  assert.equal(code(() => S.traiterEtatDuRecalcul('compte-A', { exigerDroit: refuser.exigerDroit })), 'droit_refuse');
  assert.deepEqual([s.ecrits, s.blocsLus, s.fichier], [[], 0, null]);
});

test('18. réponses arrivées pendant le recalcul', () => {
  const s = monde();
  const tardive = (n) => ({ ...JOURNAL[2001][0], ID: `tardive001-00000${n}`, 'ID compte': 'compte-tard', Mode: 'classé', Question: `Q-00000${n}` });
  s.tranche('lancer', PETITS);
  s.annees[2002].push(tardive(1));
  let reponse;
  let ajoutee = false;
  // La seconde n'arrive qu'une fois la lecture finie, juste avant la bascule.
  const juste = { ...PETITS, sousVerrou: (fn, attente) => {
    if (attente === S.ATTENTE_VERROU_BASCULE_MS && !ajoutee) { ajoutee = true; s.annees[2002].push(tardive(2)); }
    return fn();
  } };
  do { reponse = s.tranche('continuer', juste); } while (!reponse.termine);
  assert.equal(ajoutee, true);
  assert.equal(s.resultat().internes['compte-tard'].reponsesComptees, 2);
  assert.deepEqual(s.resultat(), rejeu(s));

  // Verrou refusé à la bascule, puis une réponse de plus et une nouvelle année : rien n'est sauté.
  const m = monde();
  const occupe = { sousVerrou: (fn, attente) => { if (attente === S.ATTENTE_VERROU_BASCULE_MS) throw S.creerErreur('occupe'); return fn(); } };
  assert.equal(code(() => m.tranche('lancer', occupe)), 'occupe');
  m.annees[2002].push(tardive(1));
  m.annees[2003] = [tardive(2)];
  assert.equal(m.recalculer({}, 'continuer').reponse.termine, true);
  assert.deepEqual(m.resultat(), rejeu(m));
});

test('19. fichier du journal introuvable ou incomplet', () => {
  for (const erreur of ['journal_introuvable', 'journal_incomplet']) {
    const s = apresLeFil();
    const avant = copie([s.onglets, s.suivi]);
    assert.equal(code(() => s.tranche('lancer', { lireBlocDuJournal: () => { throw S.creerErreur(erreur); } })), erreur);
    assert.deepEqual([s.onglets, s.suivi], avant);
    assert.deepEqual(s.erreurs, [['eloRecalculTranche', erreur]]);
  }
});

test('20. traiterEtatDuRecalcul', () => {
  const s = monde();
  const etat = () => copie(S.traiterEtatDuRecalcul('compte-A', s.d));
  assert.deepEqual(etat(), { ok: true, etat: 'aucun', reglages: { valide: true, defauts: [] }, aRecalculer: null, dernier: null, avancement: null });
  s.note = { raison: 'premier_calcul', depuis: 'x' };
  s.tranche('lancer', PETITS);
  const enCours = etat();
  assert.deepEqual([enCours.etat, enCours.aRecalculer, enCours.avancement], ['en_cours', s.note, { annee: 2001, rang: 0, annees: 2, lignesLues: 7, phase: 'lecture' }]);
  s.recalculer({}, 'continuer');
  const fini = etat();
  assert.deepEqual([fini.etat, fini.aRecalculer, fini.avancement, fini.dernier.reponses], ['aucun', null, null, 117]);
  assert.equal(fini.dernier.termineLe, s.d.maintenant());
  s.reglages['elo.interne.k'] = '';
  for (const texte of [enCours, fini, etat()].map((e) => JSON.stringify(e))) {
    for (const [cle, valeur] of Object.entries(REGLAGES_ELO_DE_TEST)) if (valeur.length > 3) assert.ok(!texte.includes(valeur), cle);
  }
});

test('21. ordre des écritures', () => {
  const s = monde();
  s.recalculer();
  assert.deepEqual(s.ecrits, [
    'RECALCUL_ELO_ETAT', 'RECALCUL_ELO_TRANCHE', 'Etalonnage', 'Scores', 'Suivi', 'ELO_EMPREINTE', 'ELO_A_RECALCULER', 'RECALCUL_ELO_DERNIER',
    'RECALCUL_ELO_ETAT', 'RECALCUL_ELO_TRANCHE',
  ]);
  assert.deepEqual([s.proprietes.RECALCUL_ELO_ETAT, s.proprietes.RECALCUL_ELO_TRANCHE, s.fichier], ['aucun', undefined, '{}']);
  // Aucune année de journal : droit à la bascule, colonnes vidées.
  s.annees = {};
  assert.equal(s.recalculer().reponse.termine, true);
  assert.deepEqual(s.resultat(), { internes: {}, questions: {}, vues: {}, provisoires: {} });
});
