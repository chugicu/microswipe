// Tests 22 à 26 du lot 403 : textes et règles de l'écran « Recalcul de l'ELO », et structure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  peutLancer, texteDAvancement, texteDErreurDeRecalcul, texteDeFin, texteDeLaNote, texteDesDefauts, texteDuDernierRecalcul, TEXTES_DES_RAISONS, TEXTES_DU_RECALCUL,
} from '../../client/admin/recalcul-elo/modele.js';
import { S } from '../serveur/aide-elo.js';

const DEFAUTS = [{ cle: 'elo.interne.k', defaut: 'illisible' }, { cle: 'elo.paliers', defaut: 'absente' }];

test('22. note', () => {
  assert.deepEqual(Object.keys(TEXTES_DES_RAISONS), S.RAISONS_DE_RECALCUL_ELO, 'chaque raison du serveur a son texte');
  for (const [raison, texte] of Object.entries(TEXTES_DES_RAISONS)) assert.equal(texteDeLaNote({ raison, depuis: 'x' }), `ELO à recalculer : ${texte}.`);
  assert.equal(TEXTES_DES_RAISONS.restauration, 'un fichier a été restauré');
  assert.equal(texteDeLaNote({ raison: 'inconnue' }), 'ELO à recalculer : inconnue.');
  assert.equal(texteDeLaNote(null), '');
});

test('23. défauts des réglages', () => {
  assert.equal(texteDesDefauts({ valide: false, defauts: DEFAUTS }), 'Réglages ELO incomplets : elo.interne.k, elo.paliers. Le recalcul est impossible.');
  assert.equal(texteDesDefauts({ valide: true, defauts: [] }), '');
});

test('24. avancement, fin, dernier recalcul', () => {
  assert.equal(texteDAvancement({ lignesLues: 12345, annee: 2027 }), 'Recalcul en cours : 12\u00a0345 réponses lues (année 2027). Garde cet écran ouvert.');
  assert.equal(texteDeFin({ reponses: 1234567, internes: 40, questions: 1000 }), 'Recalcul terminé : 1\u00a0234\u00a0567 réponses, 40 internes, 1\u00a0000 questions étalonnées.');
  assert.equal(texteDuDernierRecalcul(null), 'Aucun recalcul n\'a encore été fait.');
  // 2 h UTC le 1er janvier : encore le 31 décembre en Guadeloupe.
  assert.equal(
    texteDuDernierRecalcul({ termineLe: '2027-01-01T02:00:00.000Z', reponses: 12345, internes: 40, questions: 310 }),
    'Dernier recalcul : 31 décembre 2026, 12\u00a0345 réponses, 40 internes, 310 questions.',
  );
  assert.equal(TEXTES_DU_RECALCUL.explication, 'Recalcule l\'ELO de tous les internes et de toutes les questions depuis le journal, avec les réglages actuels.');
  assert.equal(TEXTES_DU_RECALCUL.confirmation, 'L\'ELO de tous les internes peut changer. Lancer le recalcul ?');
});

test('25. peutLancer', () => {
  assert.equal(peutLancer({ etat: 'aucun', reglages: { valide: true } }), true);
  assert.equal(peutLancer({ etat: 'en_cours', reglages: { valide: true } }), false);
  assert.equal(peutLancer({ etat: 'aucun', reglages: { valide: false, defauts: DEFAUTS } }), false);
});

test('26. erreurs', () => {
  assert.equal(texteDErreurDeRecalcul('recalcul_deja_en_cours'), 'Un autre recalcul est déjà en cours.');
  assert.equal(texteDErreurDeRecalcul('reglages_invalides', DEFAUTS), texteDesDefauts({ valide: false, defauts: DEFAUTS }));
  assert.equal(texteDErreurDeRecalcul('droit_refuse'), 'Ce compte n\'a pas le droit de contenu.');
  for (const code of ['journal_introuvable', 'journal_incomplet']) assert.equal(texteDErreurDeRecalcul(code), 'Un fichier du journal est introuvable ou incomplet. Le recalcul est arrêté.');
  assert.equal(texteDErreurDeRecalcul('suivi_illisible'), 'Une donnée des internes est illisible. Rien n\'a été modifié.');
  for (const code of ['reseau', 'delai', 'toString', undefined]) assert.equal(texteDErreurDeRecalcul(code), 'Le recalcul s\'est interrompu. Tu peux le reprendre.');
});

test('structure : actions privées, droit d’abord, aucune formule', () => {
  const lire = (chemin) => readFileSync(new URL(`../../${chemin}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  for (const action of ['eloRecalculEtat: { executer: actionEloRecalculEtat, publique: false }', 'eloRecalculTranche: { executer: actionEloRecalculTranche, publique: false }']) {
    assert.ok(lire('serveur/actions.js').includes(action), action);
  }
  const fichiers = ['serveur/logique/elo-recalcul.js', 'serveur/logique/elo-recalcul-service.js', 'serveur/elo-recalcul.js', 'serveur/installation-recalcul.js', 'client/admin/recalcul-elo/modele.js', 'client/admin/recalcul-elo/ecran.js'];
  for (const f of fichiers) assert.ok(!/Math\.pow|\*\*|arrondirElo|probabiliteDeReussite|localStorage|sessionStorage|supprimerLigne/.test(lire(f)), f);
});
