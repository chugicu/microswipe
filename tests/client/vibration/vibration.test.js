// Tests 3 à 10 du lot 215 : suivi de la vibration, avec un émetteur d'essai, une doublure de navigateur et un dépôt en mémoire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerVibration } from '../../../client/vibration/vibration.js';

const MAINTENANT = () => '2026-12-11T10:00:00.000Z';
const correction = (juste, modeTest = false) => new CustomEvent('correction', { detail: { question: 'Q-1', juste, modeTest } });

function navigateurDoublure({ leve = false } = {}) {
  const appels = [];
  return { appels, vibrate(...args) { appels.push(args); if (leve) throw new Error('vibrate_refuse'); return true; } };
}
function depotEnMemoire({ lignes = {}, delaiLecture = 0, echecsLecture = false, echecsEcriture = 0 } = {}) {
  const d = { lignes: { ...lignes }, ecritures: 0, lectures: 0 };
  let restants = echecsEcriture;
  d.lire = async (cle) => {
    d.lectures += 1;
    if (delaiLecture) await new Promise((r) => setTimeout(r, delaiLecture));
    if (echecsLecture) throw new Error('lecture');
    return d.lignes[cle];
  };
  d.ecrire = async (ligne) => {
    d.ecritures += 1;
    if (restants > 0) { restants -= 1; throw new Error('ecriture'); }
    d.lignes[ligne.cle] = ligne;
  };
  return d;
}
function creer({ navigateur = navigateurDoublure(), depot = depotEnMemoire() } = {}) {
  const evenements = new EventTarget();
  const suivi = creerVibration({ evenements, navigateur, depot, duree: 30, maintenant: MAINTENANT });
  return { evenements, navigateur, depot, suivi };
}
test('3. par défaut : une fausse vibre 30 ms, une juste non', async () => {
  const { evenements, navigateur, suivi } = creer();
  await suivi.pret;
  evenements.dispatchEvent(correction(false));
  assert.deepEqual(navigateur.appels, [[30]]);
  evenements.dispatchEvent(correction(true));
  assert.equal(navigateur.appels.length, 1);
  for (let i = 0; i < 9; i += 1) evenements.dispatchEvent(correction(false));
  assert.equal(navigateur.appels.length, 10);
});

test('4. mode test : vibre, rien n\'est écrit', async () => {
  const { evenements, navigateur, depot, suivi } = creer();
  await suivi.pret;
  evenements.dispatchEvent(correction(false, true));
  assert.equal(navigateur.appels.length, 1);
  await suivi.termine();
  assert.equal(depot.ecritures, 0);
});

test('5. sans vibrate : indisponible, pas de lecture, pas d\'effet', async () => {
  const depot = depotEnMemoire();
  depot.lire = async () => { throw new Error('ne doit pas lire'); };
  const { evenements, suivi } = creer({ navigateur: {}, depot });
  await suivi.pret;
  assert.equal(suivi.disponible, false);
  assert.equal(suivi.ligneDeProfil(), null);
  suivi.basculer();
  assert.equal(suivi.active(), true);
  evenements.dispatchEvent(correction(false));
  await suivi.termine();
  assert.equal(depot.ecritures, 0);
});

test('6. basculer : tout de suite, événement, une vibration à l\'activation seulement', async () => {
  const { evenements, navigateur, depot, suivi } = creer();
  await suivi.pret;
  let changes = 0;
  suivi.evenements.addEventListener('vibration-change', () => { changes += 1; });
  suivi.basculer();
  assert.equal(suivi.active(), false);
  assert.equal(changes, 1);
  assert.equal(navigateur.appels.length, 0);
  evenements.dispatchEvent(correction(false));
  assert.equal(navigateur.appels.length, 0);
  await suivi.termine();
  assert.equal(depot.lignes.vibration.active, false);
  suivi.basculer();
  assert.equal(suivi.active(), true);
  assert.deepEqual(navigateur.appels, [[30]]);
  await suivi.termine();
  assert.equal(depot.lignes.vibration.active, true);
  assert.equal(suivi.ligneDeProfil().surAppui, suivi.basculer);
});

test('7. ligne déjà inactive : survit à un redémarrage', async () => {
  const depot = depotEnMemoire({ lignes: { vibration: { cle: 'vibration', active: false, modifieeLe: MAINTENANT() } } });
  const premier = creer({ depot });
  await premier.suivi.pret;
  assert.equal(premier.suivi.active(), false);
  const second = creer({ depot });
  await second.suivi.pret;
  assert.equal(second.suivi.active(), false);
});

test('8. basculer avant la fin de la lecture : la valeur basculée reste', async () => {
  const depot = depotEnMemoire({ lignes: { vibration: { cle: 'vibration', active: true } }, delaiLecture: 20 });
  const { suivi } = creer({ depot });
  suivi.basculer();
  await suivi.pret;
  assert.equal(suivi.active(), false);
});

test('9. échecs du dépôt : défaut, aucune exception, second essai', async () => {
  const originale = console.error;
  const vues = [];
  console.error = (...a) => vues.push(a);
  try {
    const lecture = creer({ depot: depotEnMemoire({ echecsLecture: true }) });
    await lecture.suivi.pret;
    assert.equal(lecture.suivi.active(), true);
    assert.equal(vues.length, 1);
    vues.length = 0;
    const deux = creer({ depot: depotEnMemoire({ echecsEcriture: 2 }) });
    await deux.suivi.pret;
    deux.suivi.basculer();
    await deux.suivi.termine();
    assert.equal(deux.suivi.active(), false);
    assert.equal(vues.length, 1);
    vues.length = 0;
    const une = creer({ depot: depotEnMemoire({ echecsEcriture: 1 }) });
    await une.suivi.pret;
    une.suivi.basculer();
    await une.suivi.termine();
    assert.equal(une.depot.lignes.vibration.active, false);
    assert.equal(vues.length, 0);
  } finally {
    console.error = originale;
  }
});

test('10. vibrate qui lève : rien ne remonte ; arreter coupe l\'écoute', async () => {
  const originale = console.error;
  const vues = [];
  console.error = (...a) => vues.push(a);
  try {
    const { evenements, navigateur, suivi } = creer({ navigateur: navigateurDoublure({ leve: true }) });
    await suivi.pret;
    assert.doesNotThrow(() => evenements.dispatchEvent(correction(false)));
    assert.equal(vues.length, 1);
    suivi.arreter();
    evenements.dispatchEvent(correction(false));
    assert.equal(navigateur.appels.length, 1);
  } finally {
    console.error = originale;
  }
});
