// Tests de l'action `synchroniser` (lot-308.md § 8, tests 6 à 25), données fictives et doublures en mémoire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const S = chargerServeur();
const {
  EN_TETE_REPONSES, validerMessage, validerReponse, classerElements, construireLignes, protegerTexteDuJournal,
  majInstallations, anneeDuJournal, traiterSynchronisation, lireEtatSuivi, ecrireEtatSuivi, creerErreur, codeDeLErreur,
} = S;

const QUESTIONS = new Set(['Q-000001', 'Q-000002', 'Q-000003', 'Q-000004', 'Q-000005']);

function id(numero, installation = 'k3f9x2ab7q') {
  return installation + '-' + String(numero).padStart(6, '0');
}
function element(numero, surcharge = {}, installation = 'k3f9x2ab7q') {
  return {
    type: 'reponse', id: id(numero, installation), question: 'Q-000001', mode: 'entraînement', niveau: '',
    partie: 'pabcde1234', questionsDeLaPartie: null, resultat: 1, reponseDonnee: 'Réponse A', temps: 1200,
    certitude: '', reTest: false, dateTelephone: '2027-01-12T14:03:20.000Z', versionContenu: 37, reponsesProposees: 2,
    ...surcharge,
  };
}
const paquet = (de, a, surcharge = {}, installation = 'k3f9x2ab7q') => {
  const elements = [];
  for (let n = de; n <= a; n++) elements.push(element(n, surcharge, installation));
  return elements;
};
const message = (elements, installation = 'k3f9x2ab7q') => ({ action: 'synchroniser', session: 's', installation, elements });
const code = (fn) => { try { fn(); } catch (e) { return codeDeLErreur(e); } return null; };

// Doublure : journal et Suivi en mémoire, journal des appels.
function monde(surcharge = {}) {
  const etat = { journal: [], suivi: {}, appels: [], erreurs: [], verrous: 0, elo: null, annees: [] };
  const dependances = {
    verifierSession: () => 'compte-A',
    maintenant: () => '2027-01-12T14:03:22.000Z',
    lireVersionContenu: () => 37,
    lireQuestionsConnues: () => QUESTIONS,
    sousVerrou: (fn) => { etat.verrous++; return fn(); },
    lireSuivi: (compte) => etat.suivi[compte] || [],
    ecrireSuivi: (compte, recuLe, morceaux) => { etat.suivi[compte] = morceaux; },
    ajouterAuJournal: (annee, lignes) => { etat.annees.push(annee); lignes.forEach((l) => etat.journal.push(l)); },
    lireEloOfficiel: () => etat.elo,
    lireEtatDeLInterne: () => ({ progression: [], rencontres: [] }),
    listerTraitementsDerives: () => [],
    journaliserErreur: (contexte, erreur) => etat.erreurs.push({ contexte, erreur }),
    ...surcharge,
  };
  return { etat, dependances };
}
const statuts = (r) => r.resultats.map((x) => x.statut);

test('6. validerMessage', () => {
  assert.deepEqual(validerMessage(message(paquet(1, 3))), { ok: true });
  assert.equal(validerMessage(message(paquet(1, 3), 'MAUVAISE')).erreur, 'message_invalide');
  assert.equal(validerMessage({ installation: 'k3f9x2ab7q' }).erreur, 'message_invalide');
  assert.equal(validerMessage(message(paquet(1, 101))).erreur, 'paquet_trop_grand');
  assert.equal(validerMessage(message(paquet(1, 2, {}, 'autreinst1'))).erreur, 'message_invalide');
  assert.equal(validerMessage(message([element(2), element(2)])).erreur, 'ordre_invalide');
  assert.equal(validerMessage(message([element(3), element(2)])).erreur, 'ordre_invalide');
  assert.equal(validerMessage(message([element(1), 'x'])).erreur, 'message_invalide');
});

test('7. validerReponse : motifs, champs, reponsesProposees', () => {
  assert.equal(validerReponse(element(1), QUESTIONS), null);
  assert.equal(validerReponse(element(1, { type: 'autre' }), QUESTIONS).motif, 'type_inconnu');
  assert.equal(validerReponse(element(1, { mode: 'inconnu' }), QUESTIONS).motif, 'mode_inconnu');
  assert.equal(validerReponse(element(1, { question: 'Q-999999' }), QUESTIONS).motif, 'question_inconnue');
  assert.equal(validerReponse(element(1, { question: 'abc' }), QUESTIONS).motif, 'question_inconnue');
  // Un champ en défaut à la fois, avec son nom.
  const defauts = {
    id: 'x', niveau: 'NIV-1', partie: 'x', questionsDeLaPartie: 0, resultat: 2, reponseDonnee: 'a'.repeat(2001),
    temps: -1, certitude: 'peut-être', reTest: 'oui', dateTelephone: '2027-01-12', versionContenu: -1,
  };
  for (const [champ, valeur] of Object.entries(defauts)) {
    const r = validerReponse(element(1, { [champ]: valeur }), QUESTIONS);
    assert.deepEqual(r, { motif: 'champ_invalide', champ }, champ);
  }
  // Campagne : niveau et longueur de partie obligatoires.
  assert.equal(validerReponse(element(1, { mode: 'campagne', niveau: 'NIV-0001', questionsDeLaPartie: 10 }), QUESTIONS), null);
  assert.equal(validerReponse(element(1, { mode: 'campagne', niveau: '', questionsDeLaPartie: 10 }), QUESTIONS).champ, 'niveau');
  assert.equal(validerReponse(element(1, { mode: 'campagne', niveau: 'NIV-0001', questionsDeLaPartie: null }), QUESTIONS).champ, 'questionsDeLaPartie');
  // Nombre de réponses proposées.
  for (const valeur of [undefined, null, '2', 0, 1, 2.5, 101]) {
    const e = element(1); if (valeur === undefined) delete e.reponsesProposees; else e.reponsesProposees = valeur;
    assert.deepEqual(validerReponse(e, QUESTIONS), { motif: 'champ_invalide', champ: 'reponsesProposees' }, String(valeur));
  }
  assert.equal(validerReponse(element(1, { reponsesProposees: 2 }), QUESTIONS), null);
  assert.equal(validerReponse(element(1, { reponsesProposees: 100 }), QUESTIONS), null);
  assert.equal(validerReponse(element(1, { temps: -1, reponsesProposees: 0 }), QUESTIONS).champ, 'temps');
  for (const surcharge of [{ reTest: true }, { mode: 'sprint' }]) {
    const e = element(1, surcharge); delete e.reponsesProposees;
    assert.equal(validerReponse(e, QUESTIONS).champ, 'reponsesProposees');
  }
});

test('8. modes test et non ouverts', () => {
  assert.equal(validerReponse(element(1, { mode: 'test' }), QUESTIONS).motif, 'mode_test');
  for (const mode of ['pré-test', 'post-test', 'duel']) assert.equal(validerReponse(element(1, { mode }), QUESTIONS).motif, 'mode_non_ouvert');
});

test('9. classerElements : à cheval, trou, tout déjà reçu', () => {
  const cheval = classerElements(paquet(41, 140), 50, QUESTIONS);
  assert.equal(cheval.filter((r) => r.statut === 'deja_recu').length, 10);
  assert.equal(cheval.filter((r) => r.statut === 'accepte').length, 90);
  assert.equal(cheval[10].id, id(51));
  assert.deepEqual(statuts({ resultats: classerElements(paquet(81, 90), 50, QUESTIONS) }), Array(10).fill('accepte'));
  assert.deepEqual(statuts({ resultats: classerElements(paquet(1, 5), 5, QUESTIONS) }), Array(5).fill('deja_recu'));
});

test('10. construireLignes', () => {
  const elements = [element(1), element(2, { mode: 'test' }), element(3, { reTest: true, questionsDeLaPartie: 7, reponsesProposees: 5 })];
  const resultats = classerElements(elements, 0, QUESTIONS);
  const lignes = construireLignes(elements, resultats, 'compte-A', '2027-01-12T14:03:22.000Z');
  assert.equal(lignes.length, 2);
  lignes.forEach((l) => assert.equal(l.length, EN_TETE_REPONSES.length));
  assert.deepEqual(lignes.map((l) => l[0]), [id(1), id(3)]);
  const col = (nom) => EN_TETE_REPONSES.indexOf(nom);
  assert.equal(lignes[0][col('Re-test')], 'non');
  assert.equal(lignes[1][col('Re-test')], 'oui');
  assert.equal(lignes[0][col('Questions de la partie')], '');
  assert.equal(lignes[1][col('Questions de la partie')], 7);
  assert.equal(lignes[0][col('Réponses proposées')], 2);
  assert.equal(lignes[1][col('Réponses proposées')], 5);
  assert.equal(EN_TETE_REPONSES.indexOf('Réponses proposées'), 15);
  assert.equal(lignes[0][col('ID compte')], 'compte-A');
  assert.equal(lignes[0][col('Reçu le')], '2027-01-12T14:03:22.000Z');
});

test('11. protegerTexteDuJournal', () => {
  for (const c of ['=', '+', '-', '@']) assert.equal(protegerTexteDuJournal(c + 'x'), "'" + c + 'x');
  assert.equal(protegerTexteDuJournal('Réponse A'), 'Réponse A');
  assert.equal(protegerTexteDuJournal(''), '');
});

test('12. majInstallations', () => {
  const etat = { v: 1, installations: { k3f9x2ab7q: 10, autreinst1: 4 }, autre: { x: 1 } };
  const apres = majInstallations(etat, 'k3f9x2ab7q', [element(11), element(12, { mode: 'test' })]);
  assert.equal(apres.installations.k3f9x2ab7q, 12);
  assert.equal(apres.installations.autreinst1, 4);
  assert.deepEqual(apres.autre, { x: 1 });
  assert.equal(majInstallations(etat, 'k3f9x2ab7q', [element(3)]).installations.k3f9x2ab7q, 10);
  assert.equal(etat.installations.k3f9x2ab7q, 10);
});

test('13. anneeDuJournal', () => {
  assert.equal(anneeDuJournal('2027-01-01T03:50:00.000Z'), 2026);
  assert.equal(anneeDuJournal('2027-01-01T04:10:00.000Z'), 2027);
});

test('14. doublons : le même paquet deux fois', () => {
  const { etat, dependances } = monde();
  const m = message(paquet(1, 10));
  const r1 = traiterSynchronisation(m, dependances);
  const r2 = traiterSynchronisation(m, dependances);
  assert.equal(etat.journal.length, 10);
  assert.deepEqual(statuts(r1), Array(10).fill('accepte'));
  assert.deepEqual(statuts(r2), Array(10).fill('deja_recu'));
});

test('15. renvoi après coupure', () => {
  const { etat, dependances } = monde();
  traiterSynchronisation(message(paquet(1, 10)), dependances);
  traiterSynchronisation(message(paquet(1, 15)), dependances);
  assert.equal(etat.journal.length, 15);
  assert.equal(new Set(etat.journal.map((l) => l[0])).size, 15);
});

test('16. refus du mode test, définitif', () => {
  const { etat, dependances } = monde();
  const elements = [element(1), element(2, { mode: 'test' }), element(3), element(4, { mode: 'test' }), element(5)];
  const r = traiterSynchronisation(message(elements), dependances);
  assert.equal(etat.journal.length, 3);
  assert.ok(etat.journal.every((l) => l[EN_TETE_REPONSES.indexOf('Mode')] !== 'test'));
  assert.deepEqual(statuts(r), ['accepte', 'refuse', 'accepte', 'refuse', 'accepte']);
  const r2 = traiterSynchronisation(message(elements), dependances);
  assert.deepEqual(statuts(r2), Array(5).fill('deja_recu'));
  assert.equal(etat.journal.length, 3);
});

test('17. ID compte vient de la session', () => {
  const { etat, dependances } = monde();
  traiterSynchronisation(message([element(1, { idCompte: 'compte-B' })]), dependances);
  assert.equal(etat.journal[0][1], 'compte-A');
});

test('18. échecs : bon code, aucune écriture', () => {
  let { etat, dependances } = monde({ verifierSession: () => { throw creerErreur('session_invalide'); } });
  assert.equal(traiterSynchronisation(message(paquet(1, 2)), dependances).erreur, 'session_invalide');
  ({ etat, dependances } = monde({ sousVerrou: () => { throw creerErreur('occupe'); } }));
  assert.equal(traiterSynchronisation(message(paquet(1, 2)), dependances).erreur, 'occupe');
  ({ etat, dependances } = monde({ lireSuivi: () => ['pas du json'] }));
  assert.equal(traiterSynchronisation(message(paquet(1, 2)), dependances).erreur, 'suivi_illisible');
  assert.deepEqual(etat.journal, []); assert.deepEqual(etat.suivi, {});
  ({ etat, dependances } = monde({ ajouterAuJournal: () => { throw new Error('boum'); } }));
  assert.equal(traiterSynchronisation(message(paquet(1, 2)), dependances).erreur, 'ecriture_impossible');
  assert.deepEqual(etat.suivi, {});
  ({ etat, dependances } = monde({ ajouterAuJournal: () => { throw creerErreur('journal_introuvable'); } }));
  assert.equal(traiterSynchronisation(message(paquet(1, 2)), dependances).erreur, 'journal_introuvable');
  assert.deepEqual(etat.suivi, {});
  ({ etat, dependances } = monde());
  assert.equal(traiterSynchronisation(message(paquet(1, 101)), dependances).erreur, 'paquet_trop_grand');
  assert.equal(etat.verrous, 0);
});

test('19. traitement dérivé', () => {
  const recus = [];
  const bon = { nom: 'bon', appliquer: (c) => { recus.push(c); return { ...c.etatSuivi, bon: { ok: 1 } }; } };
  const casse = { nom: 'casse', appliquer: () => { throw new Error('boum'); } };
  const apres = { nom: 'apres', appliquer: (c) => { recus.push(c); return undefined; } };
  const { etat, dependances } = monde({ listerTraitementsDerives: () => [bon, casse, apres] });
  const r = traiterSynchronisation(message([element(1, { reponsesProposees: 3 }), element(2, { mode: 'test' }), element(3)]), dependances);
  assert.equal(r.ok, true);
  assert.deepEqual(recus[0].reponses.map((e) => e.id), [id(1), id(3)]);
  assert.equal(recus[0].reponses[0].reponsesProposees, 3);
  assert.equal(recus[0].idCompte, 'compte-A');
  assert.equal(etat.erreurs.length, 1);
  assert.deepEqual(recus[1].etatSuivi.bon, { ok: 1 });
  const ecrit = lireEtatSuivi(etat.suivi['compte-A']);
  assert.deepEqual(ecrit.bon, { ok: 1 });
  assert.equal(ecrit.installations.k3f9x2ab7q, 3);
});

test('20. échec de ecrireSuivi après le journal → ok', () => {
  const { etat, dependances } = monde({ ecrireSuivi: () => { throw new Error('boum'); } });
  const r = traiterSynchronisation(message(paquet(1, 2)), dependances);
  assert.equal(r.ok, true);
  assert.equal(etat.journal.length, 2);
  assert.equal(etat.erreurs.length, 1);
});

test('21. elements vide : pas de verrou ni d\'écriture', () => {
  const { etat, dependances } = monde();
  etat.elo = { valeur: 1000, provisoire: true };
  const r = traiterSynchronisation(message([]), dependances);
  assert.equal(etat.verrous, 0);
  assert.deepEqual(etat.journal, []); assert.deepEqual(etat.suivi, {});
  assert.deepEqual(r.resultats, []);
  assert.deepEqual(r.elo, { valeur: 1000, provisoire: true });
  assert.equal(r.versionContenu, 37);
});

test('22. elo : null ou valeur', () => {
  let { dependances } = monde({ lireEloOfficiel: () => null });
  assert.equal(traiterSynchronisation(message(paquet(1, 1)), dependances).elo, null);
  ({ dependances } = monde({ lireEloOfficiel: () => { throw new Error('boum'); } }));
  assert.equal(traiterSynchronisation(message(paquet(1, 1)), dependances).elo, null);
  ({ dependances } = monde({ lireEloOfficiel: () => ({ valeur: 1012, provisoire: false }) }));
  assert.deepEqual(traiterSynchronisation(message(paquet(1, 1)), dependances).elo, { valeur: 1012, provisoire: false });
});

test('23. deux installations du même compte', () => {
  const { etat, dependances } = monde();
  traiterSynchronisation(message(paquet(1, 3), 'k3f9x2ab7q'), dependances);
  traiterSynchronisation(message(paquet(1, 2, {}, 'autreinst1'), 'autreinst1'), dependances);
  traiterSynchronisation(message(paquet(4, 5), 'k3f9x2ab7q'), dependances);
  traiterSynchronisation(message(paquet(1, 4, {}, 'autreinst1'), 'autreinst1'), dependances);
  assert.equal(etat.journal.length, 9);
  assert.equal(new Set(etat.journal.map((l) => l[0])).size, 9);
  assert.deepEqual(lireEtatSuivi(etat.suivi['compte-A']).installations, { k3f9x2ab7q: 5, autreinst1: 4 });
});

test('24. le journal n\'est modifié qu\'à sa fin', () => {
  const { etat, dependances } = monde();
  traiterSynchronisation(message(paquet(1, 4)), dependances);
  const avant = JSON.stringify(etat.journal);
  traiterSynchronisation(message([...paquet(5, 6), element(7, { mode: 'test' })]), dependances);
  traiterSynchronisation(message(paquet(1, 6)), dependances);
  assert.equal(JSON.stringify(etat.journal.slice(0, 4)), avant);
  assert.equal(etat.journal.length, 6);
});

test('25. nombre de réponses proposées dans le journal', () => {
  const { etat, dependances } = monde();
  const elements = [element(1, { reponsesProposees: 2 }), element(2, { reponsesProposees: 3 }), element(3, { reponsesProposees: 5 }), element(4)];
  delete elements[3].reponsesProposees;
  const r = traiterSynchronisation(message(elements), dependances);
  assert.deepEqual(etat.journal.map((l) => l[15]), [2, 3, 5]);
  assert.deepEqual(r.resultats[3], { id: id(4), statut: 'refuse', motif: 'champ_invalide', champ: 'reponsesProposees' });
  assert.equal(lireEtatSuivi(etat.suivi['compte-A']).installations.k3f9x2ab7q, 4);
});
