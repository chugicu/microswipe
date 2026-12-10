// Tests 20 à 27 du lot 210 : suivi du bestiaire, sur un émetteur d'essai et un dépôt en mémoire. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerBestiaire } from '../../../client/bestiaire/suivi.js';
import { creerEmetteur } from '../../../client/jeu/moteur/evenements.js';
import { attendre, creerDepotMemoire, indexFictif, ligneBestiaire, silence } from './aide.js';

const INDEX = indexFictif();

function monter({ depot = creerDepotMemoire(), index = INDEX } = {}) {
  const emetteur = creerEmetteur();
  const bestiaire = creerBestiaire({ depot, emetteur, compteCourant: () => 'local', lireIndex: () => index, maintenant: () => '2026-12-10T12:00:00.000Z' });
  const changements = [];
  bestiaire.evenements.addEventListener('bestiaire-change', () => changements.push(1));
  return { bestiaire, emetteur, depot, changements };
}
const reponse = (question, niveau, extra = {}) => Object.freeze({ question, niveau, mode: 'campagne', juste: true, reTest: false, modeTest: false, partie: 'pabcdefghi', ...extra });
const finir = async (m) => {
  await attendre();
  await m.bestiaire.termine();
  await attendre();
};
const etat = (m) => structuredClone({ lignes: [...m.bestiaire.debloquees()], niveaux: m.bestiaire.niveauxJoues(), depot: [...m.depot.magasin], depotNiveaux: [...m.depot.magasinDesNiveaux] });

test('20. réponse juste sur la question de famille : déblocage, niveau joué, famille connue, un événement', async () => {
  const m = monter();
  await m.bestiaire.pret;
  assert.equal(m.bestiaire.familleConnue('Famille fictive 1'), false);
  m.emetteur.emettreReponse(reponse('Q-000020', 'NIV-0003'));
  await finir(m);
  assert.deepEqual([...m.bestiaire.debloquees().keys()], ['EF-01']);
  assert.deepEqual(m.bestiaire.rencontresDe('EF-01'), [{ question: 'Q-000020', niveau: 'NIV-0003', rang: 0 }]);
  assert.deepEqual(m.bestiaire.niveauxJoues(), ['NIV-0003']);
  assert.equal(m.bestiaire.familleConnue('Famille fictive 1'), true);
  assert.equal(m.bestiaire.familleConnue('Famille fictive 2'), false);
  assert.equal(m.changements.length, 1);
  assert.deepEqual(m.depot.magasin.get('local|EF-01'), { compte: 'local', espece: 'EF-01', rencontreeLe: '2026-12-10T12:00:00.000Z', rencontres: [{ question: 'Q-000020', niveau: 'NIV-0003', rang: 0 }] });
  assert.deepEqual(m.depot.magasinDesNiveaux.get('local'), { compte: 'local', niveaux: ['NIV-0003'] });
});

test('21. réponse fausse et re-test : même déblocage', async () => {
  const m = monter();
  m.emetteur.emettreReponse(reponse('Q-000001', 'NIV-0001', { juste: false }));
  m.emetteur.emettreReponse(reponse('Q-000002', 'NIV-0001', { juste: false, reTest: true }));
  await finir(m);
  assert.deepEqual([...m.bestiaire.debloquees().keys()], ['EF-01', 'EF-02']);
  assert.deepEqual(m.bestiaire.niveauxJoues(), ['NIV-0001']);
  assert.equal(m.depot.magasin.size, 2);
});

test('22. mode test : mémoire et dépôt inchangés, niveaux compris', async () => {
  const depot = creerDepotMemoire({ lignes: [ligneBestiaire('EF-02', ['Q-000002', 'NIV-0001'])], niveaux: { compte: 'local', niveaux: ['NIV-0001'] } });
  const m = monter({ depot });
  await finir(m);
  const avant = etat(m);
  for (const [q, n] of [['Q-000020', 'NIV-0003'], ['Q-000001', 'NIV-0002'], ['Q-000004', 'NIV-0002']]) m.emetteur.emettreReponse(reponse(q, n, { modeTest: true }));
  await finir(m);
  assert.deepEqual(etat(m), avant);
  assert.equal(m.changements.length, 0);
});

test('23. mode classé : ignoré', async () => {
  const m = monter();
  m.emetteur.emettreReponse(reponse('Q-000020', 'NIV-0003', { mode: 'classe' }));
  m.emetteur.emettreReponse(reponse('Q-000020', 'NIV-0003', { mode: 'revision' }));
  await finir(m);
  assert.equal(m.bestiaire.debloquees().size, 0);
  assert.deepEqual(m.bestiaire.niveauxJoues(), []);
  assert.equal(m.depot.magasin.size + m.depot.magasinDesNiveaux.size, 0);
  assert.equal(m.changements.length, 0);
});

test('24. doublon : une rencontre ; autre question : deux, dans l’ordre', async () => {
  const m = monter();
  m.emetteur.emettreReponse(reponse('Q-000020', 'NIV-0003'));
  m.emetteur.emettreReponse(reponse('Q-000020', 'NIV-0003'));
  await finir(m);
  assert.equal(m.bestiaire.rencontresDe('EF-01').length, 1);
  assert.equal(m.changements.length, 1);
  m.emetteur.emettreReponse(reponse('Q-000021', 'NIV-0003'));
  await finir(m);
  assert.deepEqual(m.bestiaire.rencontresDe('EF-01').map((r) => r.question), ['Q-000020', 'Q-000021']);
  assert.deepEqual(m.depot.magasin.get('local|EF-01').rencontres.map((r) => r.question), ['Q-000020', 'Q-000021']);
  assert.equal(m.depot.magasin.get('local|EF-01').rencontreeLe, '2026-12-10T12:00:00.000Z');
  assert.equal(m.changements.length, 2);
});

test('25. ordre : réponses reçues avant pret traitées après, sans rien perdre', async () => {
  let ouvrir;
  const delaiLecture = new Promise((resolve) => {
    ouvrir = resolve;
  });
  const depot = creerDepotMemoire({ delaiLecture, lignes: [ligneBestiaire('EF-01', ['Q-000001', 'NIV-0001'])], niveaux: { compte: 'local', niveaux: ['NIV-0001'] } });
  const m = monter({ depot });
  m.emetteur.emettreReponse(reponse('Q-000020', 'NIV-0003'));
  m.emetteur.emettreReponse(reponse('Q-000002', 'NIV-0001'));
  await attendre();
  assert.equal(m.bestiaire.debloquees().size, 0);
  ouvrir();
  await m.bestiaire.pret;
  await finir(m);
  assert.deepEqual(m.bestiaire.rencontresDe('EF-01').map((r) => r.question), ['Q-000001', 'Q-000020']);
  assert.deepEqual([...m.bestiaire.debloquees().keys()].sort(), ['EF-01', 'EF-02']);
  assert.deepEqual(m.bestiaire.niveauxJoues(), ['NIV-0001', 'NIV-0003']);
  assert.deepEqual(m.depot.magasinDesNiveaux.get('local').niveaux, ['NIV-0001', 'NIV-0003']);
  assert.deepEqual(m.depot.magasin.get('local|EF-01').rencontres.map((r) => r.question), ['Q-000001', 'Q-000020']);
});

test('26. repli : dépôt qui rejette sans exception ; un échec unique réussit au second essai', async () => {
  await silence(async () => {
    const m = monter({ depot: creerDepotMemoire({ toujoursEnEchec: true }) });
    assert.doesNotThrow(() => m.emetteur.emettreReponse(reponse('Q-000020', 'NIV-0003')));
    await finir(m);
    assert.deepEqual([...m.bestiaire.debloquees().keys()], ['EF-01']);
    assert.equal(m.depot.magasin.size, 0);

    const lecture = monter({ depot: creerDepotMemoire({ lecturesEnEchec: true }) });
    await lecture.bestiaire.pret;
    assert.equal(lecture.bestiaire.debloquees().size, 0);

    const une = monter({ depot: creerDepotMemoire({ ecrituresEnEchec: 1 }) });
    une.emetteur.emettreReponse(reponse('Q-000020', 'NIV-0003'));
    await finir(une);
    assert.ok(une.depot.magasin.has('local|EF-01'));
    assert.deepEqual(une.depot.magasinDesNiveaux.get('local'), { compte: 'local', niveaux: ['NIV-0003'] });
  });
});

test('27. configuration absente : réponses ignorées, rien d’écrit', async () => {
  const index = indexFictif((p) => {
    for (const cle of Object.keys(p.reglages)) if (cle.startsWith('bestiaire.')) delete p.reglages[cle];
  });
  await silence(async () => {
    const m = monter({ index });
    m.emetteur.emettreReponse(reponse('Q-000020', 'NIV-0003'));
    await finir(m);
    assert.equal(m.bestiaire.debloquees().size, 0);
    assert.deepEqual(m.bestiaire.niveauxJoues(), []);
    assert.equal(m.depot.magasin.size + m.depot.magasinDesNiveaux.size, 0);
    assert.equal(m.changements.length, 0);
    const sansIndex = monter({ index: null });
    sansIndex.emetteur.emettreReponse(reponse('Q-000020', 'NIV-0003'));
    await finir(sansIndex);
    assert.equal(sansIndex.depot.magasin.size, 0);
  });
});
