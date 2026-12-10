// Tests 16 à 24 du lot 209 : suivi de la reprise, sur un EventTarget d'essai et un dépôt en mémoire. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerReprise } from '../../../client/reprise/suivi.js';
import { attendre, creerDepotMemoire, emettre, etatApres, indexFictif, silence } from './aide.js';

function monter({ depot = creerDepotMemoire(), index = indexFictif() } = {}) {
  const evenements = new EventTarget();
  const etat = { index };
  const reprise = creerReprise({ depot, evenements, compteCourant: () => 'local', lireIndex: () => etat.index, maintenant: () => '2026-12-09T12:00:00.000Z' });
  return { reprise, evenements, depot, etat };
}
const ouvrir = (m, partie, extra = {}) => emettre(m.evenements, 'partie-ouverte', { partie, niveau: 'NIV-0001', modeTest: false, ...extra });
const repondu = (m, etat, extra = {}) => emettre(m.evenements, 'reponse-appliquee', { etat, modeTest: false, ...extra });
const fermer = (m, partie, raison = 'quittee', extra = {}) => emettre(m.evenements, 'partie-fermee', { partie, raison, modeTest: false, ...extra });
const finir = async (m) => { await attendre(); await m.reprise.termine(); await attendre(); await m.reprise.termine(); };
const ID = 'pabcdefghi';

test('16. partie réelle : état après la 2e réponse, version de l’ouverture', async () => {
  const m = monter();
  ouvrir(m, ID);
  m.etat.index = indexFictif((p) => { p.versionContenu = 99; });
  repondu(m, etatApres(1));
  repondu(m, etatApres(2));
  await finir(m);
  const ligne = m.depot.magasin.get('local');
  assert.deepEqual(ligne.etat, etatApres(2));
  assert.equal(ligne.versionContenu, indexFictif().versionContenu);
  assert.equal(ligne.partie, ID);
  assert.equal(ligne.enregistreLe, '2026-12-09T12:00:00.000Z');
  assert.deepEqual(m.reprise.enAttente(), ligne);
});

test('17. dernière réponse : dépôt vide', async () => {
  const m = monter();
  ouvrir(m, ID);
  repondu(m, etatApres(2));
  repondu(m, etatApres(3));
  await finir(m);
  assert.equal(m.depot.magasin.size, 0);
  assert.equal(m.reprise.enAttente(), null);
});

test('18. partie quittée : dépôt vide', async () => {
  const m = monter();
  ouvrir(m, ID);
  repondu(m, etatApres(1));
  fermer(m, ID);
  await finir(m);
  assert.equal(m.depot.magasin.size, 0);
  assert.equal(m.reprise.enAttente(), null);
});

test('19. mode test : ni gardé ni effacé', async () => {
  const m = monter();
  ouvrir(m, ID);
  repondu(m, etatApres(1));
  await finir(m);
  const avantDepot = structuredClone([...m.depot.magasin]);
  const avantMemoire = structuredClone(m.reprise.enAttente());
  const test = etatApres(1, { idPartie: 'ptestabcde', options: { modeTest: true } });
  ouvrir(m, 'ptestabcde', { modeTest: true });
  repondu(m, test, { modeTest: true });
  repondu(m, etatApres(3, { idPartie: 'ptestabcde', options: { modeTest: true } }), { modeTest: true });
  fermer(m, 'ptestabcde', 'terminee', { modeTest: true });
  fermer(m, ID, 'quittee', { modeTest: true });
  await finir(m);
  assert.deepEqual([...m.depot.magasin], avantDepot);
  assert.deepEqual(m.reprise.enAttente(), avantMemoire);
});

test('20. nouvelle partie réelle : l’ancienne est effacée, la première réponse de la nouvelle est gardée', async () => {
  const m = monter();
  ouvrir(m, ID);
  repondu(m, etatApres(1));
  await finir(m);
  ouvrir(m, 'pautre1234');
  await finir(m);
  assert.equal(m.depot.magasin.size, 0);
  repondu(m, etatApres(1, { idPartie: 'pautre1234' }));
  await finir(m);
  assert.equal(m.depot.magasin.get('local').partie, 'pautre1234');
});

test('21. ordre : événements après la lecture, file unique', async () => {
  let ouvrirLecture;
  const delaiLecture = new Promise((r) => { ouvrirLecture = r; });
  const a = { compte: 'local', partie: 'paaaaaaaaa', niveau: 'NIV-0001', versionContenu: 13, enregistreLe: 'x', etat: etatApres(1, { idPartie: 'paaaaaaaaa' }) };
  const m = monter({ depot: creerDepotMemoire({ lignes: [a], delaiLecture }) });
  ouvrir(m, 'pbbbbbbbbb');
  repondu(m, etatApres(1, { idPartie: 'pbbbbbbbbb' }));
  await attendre();
  assert.equal(m.depot.magasin.get('local').partie, 'paaaaaaaaa');
  ouvrirLecture();
  await finir(m);
  assert.equal(m.depot.magasin.get('local').partie, 'pbbbbbbbbb');
  // Suite rapide garder, garder, effacer.
  repondu(m, etatApres(1, { idPartie: 'pbbbbbbbbb' }));
  repondu(m, etatApres(2, { idPartie: 'pbbbbbbbbb' }));
  fermer(m, 'pbbbbbbbbb');
  await finir(m);
  assert.equal(m.depot.magasin.size, 0);
});

test('22. index nul à l’ouverture : rien n’est gardé', async () => {
  const m = monter({ index: null });
  ouvrir(m, ID);
  repondu(m, etatApres(1));
  await finir(m);
  assert.equal(m.depot.magasin.size, 0);
  assert.equal(m.reprise.enAttente(), null);
});

test('23. repli : aucune exception, mémoire juste, second essai', async () => {
  await silence(async () => {
    const m = monter({ depot: creerDepotMemoire({ toujoursEnEchec: true }) });
    ouvrir(m, ID);
    repondu(m, etatApres(1));
    await finir(m);
    assert.equal(m.reprise.enAttente().partie, ID);
    fermer(m, ID);
    await finir(m);
    assert.equal(m.reprise.enAttente(), null);
    const n = monter({ depot: creerDepotMemoire({ ecrituresEnEchec: 1 }) });
    ouvrir(n, ID);
    repondu(n, etatApres(1));
    await finir(n);
    assert.equal(n.depot.magasin.get('local').partie, ID);
    const l = monter({ depot: creerDepotMemoire({ lecturesEnEchec: true }) });
    await l.reprise.pret;
    assert.equal(l.reprise.enAttente(), null);
  });
});

test('24. re-test après la fin : rien n’est écrit', async () => {
  const m = monter();
  ouvrir(m, ID);
  repondu(m, etatApres(2));
  repondu(m, etatApres(3));
  await finir(m);
  repondu(m, etatApres(3));
  await finir(m);
  assert.equal(m.depot.magasin.size, 0);
  assert.equal(m.reprise.enAttente(), null);
});
