// Tests 15 à 21 du lot 213 (domaine obligatoire : synchronisation) : une partie du mode test ne laisse aucune trace.
// Moteur du lot 201, progression du lot 208, reprise du lot 209 et bestiaire du lot 210, chacun sur son dépôt en mémoire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { creerEmetteur } from '../../../client/jeu/moteur/evenements.js';
import { creerProgression } from '../../../client/progression/suivi.js';
import { creerReprise } from '../../../client/reprise/suivi.js';
import { creerBestiaire } from '../../../client/bestiaire/suivi.js';
import { creerFournisseurDuModeTest, creerSourceDeTest, lignesDeLaFiche } from '../../../client/mode-test/demarrage.js';
import { creerModeTest } from '../../../client/mode-test/mode-test.js';
import { creerDepotMemoire as depotDeProgression } from '../progression/depot-memoire.js';
import { creerDepotMemoire as depotDeReprise, emettre } from '../reprise/aide.js';
import { creerDepotMemoire as depotDuBestiaire, indexFictif as indexDuBestiaire } from '../bestiaire/aide.js';
import {
  attendre, COMPTE, indexAdminDeTest, jouer, paquetAdminDeTest, partieDeTest, partieNormale, preparer, registre, repondreA, suite,
} from './aide.js';

// Abonné qui note tout ce que l'émetteur diffuse.
function ecouter(emetteur) {
  const recus = [];
  emetteur.abonnerAuxReponses((e) => recus.push({ sorte: 'reponse', ...e }));
  emetteur.abonnerAuxFinsDePartie((e) => recus.push({ sorte: 'fin', ...e }));
  return recus;
}

// La règle que filtrerEvenement du lot 309 appliquera (lot-309.md § 6.3) : écrite ici, comme le fera la file.
const estDuModeTest = (evenement) => evenement.modeTest === true;

test('15. champ modeTest : chaque réponse, re-test et fin de la partie de test le porte, en campagne', () => {
  const emetteur = creerEmetteur();
  const recus = ecouter(emetteur);
  const { fin } = jouer(partieDeTest(indexAdminDeTest(), 'NIV-0001'), emetteur, { fautes: [0] });
  assert.ok(fin);
  assert.ok(recus.some((e) => e.reTest === true), 'un re-test a été joué');
  assert.equal(recus.filter((e) => e.sorte === 'fin').length, 1);
  for (const e of recus) {
    assert.equal(e.modeTest, true);
    assert.equal(e.mode, 'campagne');
  }
});

test('16. aucun événement sans marque pendant une partie de test', () => {
  const emetteur = creerEmetteur();
  const recus = ecouter(emetteur);
  jouer(partieDeTest(indexAdminDeTest(), 'NIV-0004'), emetteur, { fautes: [1] });
  assert.ok(recus.length >= 3);
  assert.deepEqual(recus.filter((e) => e.modeTest !== true), []);
});

test('17. règle de la file : la partie de test est écartée, la partie normale qui suit ne l\'est pas', () => {
  const emetteur = creerEmetteur();
  const recus = ecouter(emetteur);
  const index = indexAdminDeTest();
  jouer(partieDeTest(index, 'NIV-0001'), emetteur, { fautes: [2] });
  const nombreDeTest = recus.length;
  jouer(partieNormale(index, 'NIV-0001'), emetteur, { fautes: [2] });
  const deTest = recus.slice(0, nombreDeTest);
  const normaux = recus.slice(nombreDeTest);
  assert.ok(normaux.length >= 3);
  assert.equal(deTest.filter(estDuModeTest).length, deTest.length);
  assert.equal(normaux.filter(estDuModeTest).length, 0);
});

function progressionDeTest(emetteur, index, lignes) {
  const depot = depotDeProgression({ lignes });
  const progression = creerProgression({
    depot, emetteur, compteCourant: () => COMPTE, lireIndex: () => index, ecouterIndex: () => () => {},
    preparer: (i, id) => preparer(i)(id), maintenant: () => '2026-12-11T12:00:00.000Z',
    etatDeLInstallation: () => ({ installee: true, moyen: 'aucun' }), demanderInvitation: () => { throw new Error('invitation demandée'); },
  });
  return { depot, progression };
}
const ligneDe = (niveau, etoiles) => ({ compte: COMPTE, niveau, etoiles, meilleurScore: 0.7, tentatives: 2, reussites: 1, derniereReussite: '2026-12-01T00:00:00.000Z' });

test('18 et 19. progression et carte normale intactes après des parties de test', async () => {
  const emetteur = creerEmetteur();
  const index = indexAdminDeTest();
  const { depot, progression } = progressionDeTest(emetteur, index, [ligneDe('NIV-0001', 1), ligneDe('NIV-0004', 2)]);
  await progression.pret;
  const avant = structuredClone([...depot.magasin.entries()]);
  const carteAvant = structuredClone(progression.etatDeLaCarte());
  let changements = 0;
  progression.evenements.addEventListener('progression-changee', () => { changements += 1; });
  jouer(partieDeTest(index, 'NIV-0001'), emetteur); // niveau déjà joué
  jouer(partieDeTest(index, 'NIV-0003'), emetteur, { reTest: false }); // boss jamais joué
  await attendre();
  await attendre();
  assert.deepEqual([...depot.magasin.entries()], avant);
  assert.equal(depot.ecritures, 0);
  assert.equal(changements, 0);
  assert.deepEqual(progression.etatDeLaCarte(), carteAvant);
  // Contrôle : une partie normale, elle, écrit.
  jouer(partieNormale(index, 'NIV-0001'), emetteur);
  await attendre();
  await attendre();
  assert.equal(depot.ecritures, 1);
  progression.arreter();
});

test('20. reprise : la partie réelle en attente n\'est ni effacée ni remplacée par une partie de test abandonnée', async () => {
  const index = indexAdminDeTest();
  const evenements = new EventTarget();
  const reelle = repondreA(partieNormale(index, 'NIV-0001', 'preelleaaa'), 1, creerEmetteur());
  const enregistrement = { compte: 'local', partie: reelle.partie, niveau: reelle.niveau, versionContenu: 1, enregistreLe: '2026-12-11T10:00:00.000Z', etat: reelle };
  const depot = depotDeReprise({ lignes: [enregistrement] });
  const reprise = creerReprise({ depot, evenements, compteCourant: () => 'local', lireIndex: () => index, maintenant: () => '2026-12-11T12:00:00.000Z' });
  await reprise.pret;
  const avant = structuredClone(depot.magasin.get('local'));
  // Partie de test ouverte, deux réponses, puis abandonnée, comme l'émet l'écran de jeu.
  let test_ = partieDeTest(index, 'NIV-0001', { idPartie: 'ptestbbbbb' });
  emettre(evenements, 'partie-ouverte', { partie: test_.partie, niveau: test_.niveau, modeTest: true });
  for (let i = 0; i < 2; i++) {
    test_ = repondreA(test_, 1, creerEmetteur());
    emettre(evenements, 'reponse-appliquee', { etat: test_, modeTest: true });
  }
  emettre(evenements, 'partie-fermee', { partie: test_.partie, raison: 'quittee', modeTest: true });
  await attendre();
  await reprise.termine();
  assert.deepEqual(depot.magasin.get('local'), avant);
  assert.equal(reprise.enAttente().partie, 'preelleaaa');
  reprise.arreter();
});

test('20 bis (lot 210). bestiaire : aucune ligne écrite par une partie de test', async () => {
  const index = indexDuBestiaire();
  const emetteur = creerEmetteur();
  const depot = depotDuBestiaire();
  const bestiaire = creerBestiaire({ depot, emetteur, compteCourant: () => 'local', lireIndex: () => index, maintenant: () => '2026-12-11T12:00:00.000Z' });
  await bestiaire.pret;
  // Partie de test créée comme le fait le lancement en mode test, sur le paquet du bestiaire.
  jouer(partieDeTest(index, 'NIV-0001', { idPartie: 'ptestccccc' }), emetteur);
  await attendre();
  await bestiaire.termine();
  assert.equal(depot.magasin.size, 0);
  assert.equal(depot.magasinDesNiveaux.size, 0);
  // Contrôle : une partie normale débloque.
  jouer(partieNormale(index, 'NIV-0001'), emetteur);
  await attendre();
  await bestiaire.termine();
  assert.ok(depot.magasin.size > 0);
  bestiaire.arreter();
});

test('21. boss en mode test : modeTest, aucun re-test, 0 étoile, quelle que soit la suite tirée', () => {
  const index = indexAdminDeTest();
  for (const depart of [0, 3]) {
    const emetteur = creerEmetteur();
    const recus = ecouter(emetteur);
    const etat = partieDeTest(index, 'NIV-0003', { aleatoire: suite(depart) });
    assert.equal(etat.modeTest, true);
    assert.equal(etat.reTestAutorise, false);
    assert.equal(etat.questions.length, 3);
    const { fin } = jouer(etat, emetteur, { fautes: [0] });
    assert.equal(fin.modeTest, true);
    assert.equal(fin.etoiles, 0);
    assert.equal(recus.filter((e) => e.reTest === true).length, 0);
  }
});

test('21 bis. fournisseur du lancement : options de test quand le mode est actif, celles de la progression sinon', async () => {
  const mode = creerModeTest({ lireDroits: async () => ({ contenu: true, resultats: false }), chargerPaquetAdmin: async () => paquetAdminDeTest() });
  const sourceDeTest = creerSourceDeTest({ modeTest: mode, preparer: (i, id) => preparer(i)(id) });
  const appels = [];
  const fournisseur = creerFournisseurDuModeTest({ modeTest: mode, sourceDeTest, fournisseurNormal: (d) => { appels.push(d.idNiveau); return 'normal'; } });
  assert.equal(fournisseur({ idNiveau: 'NIV-0001', idPartie: 'pabcdefghi', aleatoire: () => 0 }), 'normal');
  assert.equal(sourceDeTest.lire(), null);
  await mode.entrer();
  // NIV-0002 serait verrouillé dans la vraie progression : aucun contrôle en mode test.
  assert.equal(fournisseur({ idNiveau: 'NIV-0001', idPartie: 'pabcdefghi', aleatoire: () => 0 }).modeTest, true);
  const boss = fournisseur({ idNiveau: 'NIV-0005', idPartie: 'pabcdefghi', aleatoire: () => 0 });
  assert.equal(boss.tirage.nombre, 1);
  assert.deepEqual(appels, ['NIV-0001']);
  const lecture = sourceDeTest.lire();
  assert.equal(lecture.apparence, 'test');
  assert.equal(lecture.etoilesVisibles, false);
  assert.equal(lecture.index, mode.indexAdmin());
  assert.deepEqual(lecture.etat.mondes.map((m) => m.ouvert), [true, true]);
  // Bloc Admin de la fiche : du boss à réserve insuffisante, puis d'un niveau sans question jouable.
  assert.deepEqual(lignesDeLaFiche({ index: lecture.index, etat: lecture.etat, idNiveau: 'NIV-0005', registre: registre() }), [
    'Internes : 0 questions servies sur 1 prévues',
    'reserve_insuffisante',
  ]);
  assert.deepEqual(lignesDeLaFiche({ index: lecture.index, etat: lecture.etat, idNiveau: 'NIV-0002', registre: registre() }), [
    'Internes : 0 questions servies sur 1 prévues',
    'Q-000004 : valeur_sans_correspondance',
  ]);
  assert.deepEqual(lignesDeLaFiche({ index: lecture.index, etat: lecture.etat, idNiveau: 'NIV-0001', registre: registre() }), [
    'Internes : 2 questions servies sur 3 prévues',
  ]);
});

// Critères 2 à 5 du § 9.
test('structure : règles pures, aucun stockage, aucun réseau, aucun outil de correction', () => {
  const dossier = new URL('../../../client/mode-test/', import.meta.url);
  const fichiers = readdirSync(dossier);
  const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const regles = sansCommentaires(readFileSync(new URL('regles.js', dossier), 'utf8'));
  assert.ok(!/\bdocument\b|\blocation\b|indexedDB|\bDate\b|Math\.random/.test(regles), 'regles.js touche la page, l\'adresse, la base, l\'heure ou le hasard');
  for (const f of fichiers) {
    const t = sansCommentaires(readFileSync(new URL(f, dossier), 'utf8'));
    assert.ok(!/indexedDB|localStorage|sessionStorage/.test(t), `${f} : stockage`);
    assert.ok(!/\bfetch\b|XMLHttpRequest/.test(t), `${f} : réseau`);
    assert.ok(!/Corriger|Suggérer|Archiver|Valider|Outils/.test(t), `${f} : outil de correction`);
  }
  assert.ok(readFileSync(new URL('acces-provisoire.js', dossier), 'utf8').startsWith('// Provisoire, phase 2 : le chargeur du paquet « admin ».'));
});
