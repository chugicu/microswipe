// De bout en bout (lot-313.md § 8.1, test 37) : le déroulement du téléphone contre le vrai traitement du serveur, journal en mémoire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { S, monde as nouveauServeur, PAQUET, REPONSES_JUSTES } from '../serveur/aide-evaluation.js';
import { monde as telephone, poser } from '../client/evaluation/aide.js';
import { indexerPaquet } from '../../client/jeu/moteur/lecture.js';

test('37. pré-test avec coupure après le journal, renvoi, puis post-test', async () => {
  const s = nouveauServeur();
  let coupure = true;
  const reponses = {
    lireEvaluation: () => S.traiterLectureDEvaluation({}, 'compte-A', s.dependances),
    rendreEvaluation: (corps) => {
      const reponse = S.traiterRenduDEvaluation(corps, 'compte-A', s.dependances);
      if (coupure) {
        coupure = false;
        throw new Error('reseau');
      }
      return reponse;
    },
  };
  const index = indexerPaquet({ ...PAQUET, type: 'internes', versionContenu: 37, niveaux: [], composition: [], mondes: [], reglages: {} });
  const passer = async (t) => {
    await t.derniere().surCommencer();
    await poser();
    const d = t.etat.deroules[t.etat.deroules.length - 1];
    while (d.deroule.questionCourante() !== null) {
      d.deroule.appliquer({ reponse: REPONSES_JUSTES[d.deroule.questionCourante().id], temps: 700, reponsesProposees: 2 });
    }
    d.surFin({ fin: { terminee: true }, fermerLEcran: () => {}, liberer: () => {} });
    await poser();
  };

  const t = telephone({ reponses, index });
  await t.evaluation.demarrer();
  await passer(t);
  assert.equal(t.derniere().nom, 'erreur');
  t.derniere().surReessayer();
  await poser();
  assert.equal(t.derniere().nom, 'finPre');

  s.etat.instant = '2027-04-10T12:00:00.000Z';
  const apres = telephone({ reponses, index, preferences: t.etat.preferences, prefixe: 'ppostes00' });
  await apres.evaluation.demarrer();
  await poser();
  // La ligne gardée ne bloque pas : la demande part en arrière-plan.
  assert.equal(apres.derniere().nom, 'introduction');
  await passer(apres);
  assert.deepEqual(apres.derniere().scores, [{ libelle: 'Pré-test', score: '100 %' }, { libelle: 'Post-test', score: '100 %' }]);

  const uniques = new Map(s.etat.journal.map((l) => [l[0], l]));
  assert.equal(uniques.size, 8);
  assert.equal(s.etat.journal.length, 8);
});
