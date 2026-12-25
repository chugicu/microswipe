// Tests 7 à 13 du lot 311 : signalements dans `traiterSynchronisation` (doublures en mémoire), puis les vrais branchements de serveur/signalements.js sur un faux module de stockage.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { message, mondeDesSignalements, reponse, signalement, RECU_LE } from './aide-signalements.js';

const statuts = (r) => r.resultats.map((x) => x.statut);
const PAQUET = () => [reponse(1), reponse(2), signalement(3), reponse(4)];

test('7. doublons : le même paquet deux fois', () => {
  const m = mondeDesSignalements();
  assert.deepEqual(statuts(m.traiter(message(PAQUET()))), Array(4).fill('accepte'));
  assert.deepEqual(statuts(m.traiter(message(PAQUET()))), Array(4).fill('deja_recu'));
  assert.deepEqual([m.etat.journal.length, m.etat.onglet.lignes.length], [3, 1]);
  assert.ok(m.etat.appels.indexOf('ajouterSignalements') < m.etat.appels.indexOf('ajouterAuJournal'), 'signalements avant le journal');
});

test('8. renvoi après coupure entre Signalements et le journal', () => {
  const m = mondeDesSignalements();
  const ajouter = m.dependances.ajouterAuJournal;
  m.dependances.ajouterAuJournal = () => { throw new Error('panne'); };
  // Un début de formule : la comparaison se fait sur le texte lu, sans protection.
  const paquet = () => PAQUET().map((e) => (e.type === 'signalement' ? { ...e, message: '=Message A' } : e));
  assert.deepEqual(m.traiter(message(paquet())), { ok: false, erreur: 'ecriture_impossible' });
  assert.deepEqual([m.etat.onglet.lignes.length, m.etat.journal.length, m.etat.suivi], [1, 0, {}]);
  m.dependances.ajouterAuJournal = ajouter;
  assert.deepEqual(statuts(m.traiter(message(paquet()))), Array(4).fill('accepte'));
  assert.deepEqual([m.etat.journal.length, m.etat.onglet.lignes.length], [3, 1]);
});

test('9. mode test mêlé à un signalement', () => {
  const m = mondeDesSignalements();
  const paquet = [reponse(1), reponse(2, { mode: 'test' }), signalement(3), reponse(4, { mode: 'test' }), reponse(5)];
  const r = m.traiter(message(paquet));
  assert.deepEqual(statuts(r), ['accepte', 'refuse', 'accepte', 'refuse', 'accepte']);
  assert.deepEqual([r.resultats[1].motif, r.resultats[3].motif], ['mode_test', 'mode_test']);
  assert.deepEqual([m.etat.journal.length, m.etat.journal.some((l) => l[3] === 'test'), m.etat.onglet.lignes.length], [2, false, 1]);
  assert.deepEqual(statuts(m.traiter(message(paquet))), Array(5).fill('deja_recu'));
});

test('10. échec de lecture ou d’écriture de Signalements : rien d’autre n’est écrit', () => {
  for (const nom of ['ajouterSignalements', 'lireSignalements', 'lireEnTeteDesSignalements']) {
    const m = mondeDesSignalements({ [nom]: () => { throw new Error('panne'); } });
    assert.deepEqual(m.traiter(message(PAQUET())), { ok: false, erreur: 'ecriture_impossible' }, nom);
    assert.deepEqual([m.etat.journal, m.etat.suivi, m.etat.onglet], [[], {}, null]);
  }
});

test('12. paquet sans signalement : aucune lecture de plus', () => {
  const m = mondeDesSignalements();
  m.traiter(message([reponse(1), reponse(2)]));
  assert.deepEqual(m.etat.appels, ['ajouterAuJournal', 'ecrireSuivi']);
});

// --- Vrais branchements, dans une seule portée comme Apps Script ; seul le module de stockage est remplacé. ---

const RACINE = fileURLToPath(new URL('../../serveur/', import.meta.url));
const fichiersJs = (dossier) => readdirSync(dossier).flatMap((nom) => {
  const chemin = join(dossier, nom);
  if (statSync(chemin).isDirectory()) return fichiersJs(chemin);
  return nom.endsWith('.js') ? [chemin] : [];
});

function serveurEntier({ contenu, fictif = null, proprietes = {} }) {
  const etat = { fichiers: { contenu, fictif, joueurs: {} }, ecritures: [], creations: [], console: [], proprietes: { ENVIRONNEMENT: 'test', ID_CONTENU: 'contenu', ID_CONTENU_FICTIF: 'fictif', ID_JOUEURS: 'joueurs', ...proprietes } };
  const contexte = vm.createContext({ console: { log: (t) => etat.console.push(t), error: (t) => etat.console.push(t) } });
  for (const f of fichiersJs(RACINE)) if (!f.endsWith('serveur/stockage.js')) vm.runInContext(readFileSync(f, 'utf8'), contexte, { filename: f });
  const objets = (o) => o.lignes.map((l, i) => ({ numero: i + 2, valeurs: Object.fromEntries(o.enTete.map((nom, j) => [nom, l[j]])) }));
  const stockage = {
    lirePropriete: (nom) => etat.proprietes[nom] ?? null,
    ecrirePropriete: (nom, valeur) => { etat.proprietes[nom] = valeur; },
    ongletExiste: (f, o) => Boolean(etat.fichiers[f][o]),
    lireEnTete: (f, o) => [...etat.fichiers[f][o].enTete],
    lireColonnes: (f, o) => objets(etat.fichiers[f][o]),
    lireOnglet: (f, o) => ({ enTete: [...etat.fichiers[f][o].enTete], lignes: objets(etat.fichiers[f][o]) }),
    lireLignesOuColonneVaut: (f, o, colonne, valeur) => objets(etat.fichiers[f][o]).filter((l) => l.valeurs[colonne] === valeur)
      .map((l) => ({ numeroDeLigne: l.numero, cellules: l.valeurs })),
    trouverLigne: (f, o, colonne, valeur) => objets(etat.fichiers[f][o]).find((l) => l.valeurs[colonne] === valeur) ?? null,
    creerOnglet: (f, o, enTete) => { etat.creations.push([f, o]); etat.fichiers[f][o] = { enTete: [...enTete], lignes: [], formatTexte: true }; },
    ajouterLignes: (f, o, lignes) => { etat.ecritures.push(['ajouterLignes', f, o]); etat.fichiers[f][o].lignes.push(...lignes); },
    ecrireLigne: (f, o, numero, valeurs) => {
      etat.ecritures.push(['ecrireLigne', f, o]);
      const { enTete, lignes } = etat.fichiers[f][o];
      enTete.forEach((nom, j) => { if (nom in valeurs) lignes[numero - 2][j] = valeurs[nom]; });
    },
    forcerEcriture: () => {},
  };
  Object.assign(contexte, stockage, {
    sousVerrou: (fn) => fn(), maintenant: () => etat.recuLe ?? RECU_LE, listerTraitementsDerives: () => [], lireEtatDeLInterne: () => ({ progression: [], rencontres: [] }),
    ajouterAuJournal: (_, lignes) => { etat.ecritures.push(['journal', lignes.length]); },
  });
  etat.traiter = (elements) => {
    contexte.recu = JSON.stringify(message(elements));
    return JSON.parse(vm.runInContext("JSON.stringify(actionSynchroniser(JSON.parse(recu), { idCompte: 'compte-A' }))", contexte));
  };
  etat.executer = (code) => vm.runInContext(code, contexte);
  return etat;
}

const EN_TETE_QUESTIONS = ['ID', 'Champ', 'Fait'];
const contenuFictif = (questions = [['Q-000001', 'Colonne A', 'Faits_fictifs:FF-01'], ['Q-000002', 'Colonne A', 'Faits_fictifs:FF-02']]) => ({
  Questions: { enTete: EN_TETE_QUESTIONS, lignes: questions },
  Reglages: { enTete: ['Clé', 'Valeur'], lignes: [['contenu.version', '37']] },
  Historique: { enTete: ['Date'], lignes: [] },
});

test('11. autre en-tête : refus noté, réponses acceptées ; onglet absent : créé au format texte', () => {
  const contenu = contenuFictif();
  contenu.Signalements = { enTete: ['ID', 'Autre'], lignes: [] };
  const s = serveurEntier({ contenu });
  const r = s.traiter([reponse(1), signalement(2, { message: 'Message secret' })]);
  assert.deepEqual(r.resultats.map(({ statut, motif }) => [statut, motif]), [['accepte', undefined], ['refuse', 'signalements_indisponibles']]);
  assert.equal(s.proprietes.SIGNALEMENTS_PERDUS, `1;${RECU_LE}`);
  assert.deepEqual([s.ecritures[0], contenu.Signalements.lignes], [['journal', 1], []]);
  s.recuLe = '2027-01-13T10:00:00.000Z';
  s.traiter([signalement(3)]);
  assert.equal(s.proprietes.SIGNALEMENTS_PERDUS, '2;2027-01-13T10:00:00.000Z');
  assert.ok(s.console.some((t) => t.includes('entete_inattendu')) && s.console.every((t) => !t.includes('Message secret')));

  const neuf = serveurEntier({ contenu: contenuFictif() });
  neuf.traiter([signalement(1, { question: 'Q-000002', message: '+Message B' })]);
  assert.deepEqual(neuf.creations.filter(([f]) => f === 'contenu'), [['contenu', 'Signalements']]);
  const onglet = neuf.fichiers.contenu.Signalements;
  assert.ok(onglet.formatTexte);
  assert.deepEqual(onglet.enTete.length, 13);
  assert.deepEqual([...onglet.lignes[0]], ['SIG-0001', RECU_LE, 'compte-A', 'signalement', 'Q-000002', 'Faits_fictifs:FF-02', 'Colonne A', "'+Message B", '', 'ouvert', '', '', '']);
});

test('13. écritures : ajout à Signalements, journal et Suivi ; rien d’autre dans le Contenu', () => {
  const contenu = contenuFictif();
  const s = serveurEntier({ contenu });
  s.traiter([signalement(1)]);
  const premiere = [...contenu.Signalements.lignes[0]];
  const autres = JSON.stringify([contenu.Questions, contenu.Reglages, contenu.Historique]);
  const r = s.traiter([reponse(2), signalement(3, { message: 'Message B' })]);
  assert.equal(r.versionContenu, 37);
  assert.deepEqual(contenu.Signalements.lignes.map((l) => l[0]), ['SIG-0001', 'SIG-0002']);
  assert.deepEqual([...contenu.Signalements.lignes[0]], premiere);
  assert.equal(JSON.stringify([contenu.Questions, contenu.Reglages, contenu.Historique]), autres);
  assert.deepEqual([...new Set(s.ecritures.filter((e) => e[1] === 'contenu').map((e) => e.join()))], ['ajouterLignes,contenu,Signalements']);
  assert.deepEqual(Object.keys(s.fichiers.joueurs), ['Suivi']);
});

test('13 bis. essaiSignalement : Contenu de test sans question → question, Fait et Champ du Contenu fictif, écriture dans le Contenu de test', () => {
  const contenu = contenuFictif([]);
  const s = serveurEntier({ contenu, fictif: contenuFictif() });
  s.executer('essaiSignalement()');
  assert.deepEqual(s.console.map((t) => JSON.parse(t.slice(t.indexOf('{')))), [
    { statuts: ['accepte', 'accepte'], lignesAvant: 0, lignesApres: 1, dernierId: 'SIG-0001', versionAvant: 37, versionApres: 37 },
    { statuts: ['deja_recu', 'deja_recu'], lignesAvant: 1, lignesApres: 1, dernierId: 'SIG-0001', versionAvant: 37, versionApres: 37 },
  ]);
  assert.deepEqual([...contenu.Signalements.lignes[0]].slice(2, 7), ['compte-essai-C', 'signalement', 'Q-000001', 'Faits_fictifs:FF-01', 'Colonne A']);
  assert.equal(s.fichiers.fictif.Signalements, undefined);
  assert.throws(() => serveurEntier({ contenu, proprietes: { ENVIRONNEMENT: 'production' } }).executer('essaiSignalement()'));
});
