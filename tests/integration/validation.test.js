// Test 27 du lot 316 : des outils du téléphone au paquet des internes, sur un contenu fictif où rien n'est validé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registreDesMecaniques } from '../../client/jeu/ecran/mecaniques.js';
import { ceQueLaQuestionMontre, niveauxQuiPosent } from '../../client/mode-test/outils/regles-validation.js';
import { attendre, indexDe, monde, serveurDeValidation } from '../client/mode-test/outils/aide.js';

const IDS = ['Q-000001', 'Q-000002', 'Q-000004', 'Q-000005', 'Q-000009'];

function rienDeValide() {
  const serveur = serveurDeValidation({ questions: Object.fromEntries(IDS.map((id) => [id, { Statut: 'À valider' }])) });
  for (const id of ['FF-01', 'FF-02']) {
    const fait = serveur.fait(id);
    const { enTete, lignes } = serveur.etat.feuilles.Faits_fictifs;
    const ligne = lignes.find((l) => l[enTete.indexOf('ID')] === fait.ID);
    ligne[enTete.indexOf('Statut')] = 'À valider';
    ligne[enTete.indexOf('Champs validés')] = '';
  }
  return serveur;
}

const chezLInterne = (serveur) => {
  const index = indexDe(serveur.paquet('internes'));
  return IDS.filter((id) => niveauxQuiPosent(index, id).length > 0);
};

test('27. un niveau validé se joue ; une valeur corrigée le vide ; validé de nouveau, il revient avec la nouvelle réponse ; réponse perdue, une seule trace', async () => {
  const serveur = rienDeValide();
  let perdre = false;
  const m = await monde({
    serveur,
    registre: registreDesMecaniques,
    repondre: (action, corps, executer) => {
      const reponse = executer(action, corps);
      if (perdre) {
        perdre = false;
        throw Object.assign(new Error('delai'), { code: 'delai' });
      }
      return reponse;
    },
  });
  assert.deepEqual(chezLInterne(serveur), []);

  const validerTout = async () => {
    IDS.forEach((id) => m.outils.noterQuestion(id));
    m.outils.ouvrir();
    m.t.ecran.surChoix(IDS[0]);
    m.choisir('valider');
    for (let essai = 0; essai < IDS.length && m.t.fiches.at(-1).ouverte; essai += 1) {
      m.t.ecran.surValider();
      await attendre();
    }
    m.t.fiches.at(-1).fermer();
  };
  await validerTout();
  assert.deepEqual(chezLInterne(serveur), IDS);

  m.outils.noterQuestion('Q-000001');
  m.outils.ouvrir();
  m.choisir('corrigerReponse');
  m.t.ecran.surEnregistrer('Valeur A2');
  m.t.dialogues.at(-1).action.surAppui();
  await attendre();
  m.t.fiches.at(-1).fermer();
  assert.ok(!chezLInterne(serveur).includes('Q-000001'));

  const lignes = serveur.historique().length;
  m.outils.noterQuestion('Q-000001');
  m.outils.ouvrir();
  m.t.ecran.surChoix('Q-000001');
  m.choisir('valider');
  perdre = true;
  m.t.ecran.surValider();
  await attendre();
  const apresPerte = serveur.historique().length;
  assert.ok(apresPerte > lignes);
  m.t.fiches.at(-1).fermer();
  await validerTout();
  assert.ok(chezLInterne(serveur).includes('Q-000001'));
  const deQ1 = serveur.historique().map((l) => l.join('|')).filter((l) => l.includes('Q-000001'));
  assert.equal(deQ1.length, new Set(deQ1).size, 'aucune trace en double');
  assert.deepEqual(ceQueLaQuestionMontre(indexDe(serveur.paquet('internes')), 'Q-000001').reponses, [{ titre: '', lignes: ['Second'] }]);
});
