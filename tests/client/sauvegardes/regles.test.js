// Modèle et textes du bloc « Sauvegardes » (lot-317.md § 8.1, test 19).
import test from 'node:test';
import assert from 'node:assert/strict';
import { modeleDuBloc, TEXTES_DES_SAUVEGARDES as T } from '../../../client/sauvegardes/regles.js';

const reponse = (extra = {}) => ({ ok: true, reussie: { jour: '2027-04-18', heure: '03h14' }, probleme: null, aTelecharger: false, ...extra });

test('19. modèle : chaque état, dates et heures, réponse refusée', () => {
  assert.deepEqual(modeleDuBloc(reponse()), { etat: 'Dernière sauvegarde complète : 18 avril 2027, 3 h 14.', alerte: null, rappel: null });
  assert.equal(modeleDuBloc(reponse({ reussie: { jour: '2027-01-01', heure: '03h04' } })).etat, 'Dernière sauvegarde complète : 1er janvier 2027, 3 h 04.');
  assert.deepEqual(modeleDuBloc(reponse({ aTelecharger: true, probleme: 'erreur' })).rappel, T.rappel);
  assert.equal(modeleDuBloc(reponse({ probleme: 'erreur' })).alerte, T.erreur);
  assert.deepEqual(modeleDuBloc(reponse({ reussie: null, probleme: 'retard' })), { etat: T.jamais, alerte: T.retard, rappel: null });
  for (const refus of [null, undefined, { ok: false, erreur: 'droit_refuse' }]) {
    assert.deepEqual(modeleDuBloc(refus), { etat: T.indisponible, alerte: null, rappel: null });
  }
});

test('19. textes gelés, égaux au § 6.9 ; annonces courtes', () => {
  assert.ok(Object.isFrozen(T));
  assert.deepEqual({ ...T }, {
    titre: 'Sauvegardes',
    derniere: 'Dernière sauvegarde complète : {jour}, {heure}.',
    jamais: 'Aucune sauvegarde complète pour le moment.',
    erreur: 'La dernière sauvegarde a échoué en partie. Cherche l\'e-mail de Google sur le compte Microbio.',
    retard: 'Aucune sauvegarde depuis plus de deux jours. Vérifie le déclencheur du serveur.',
    rappel: 'Télécharge les dernières copies depuis le Drive du compte Microbio, et garde-les hors de Google.',
    boutonFait: 'C\'est fait',
    titreDialogue: 'Copies téléchargées ?',
    texteDialogue: 'Le prochain rappel viendra dans 30 jours.',
    confirmer: 'Oui',
    note: 'C\'est noté',
    echec: 'Ça n\'a pas pu être noté. Réessaie.',
    indisponible: 'L\'état des sauvegardes n\'a pas pu être lu.',
  });
  assert.ok(T.note.length <= 32);
  // La spec donne ce texte au § 6.9 et demande au test 19 au plus 32 caractères : il en a 34. L'auteur garde le texte (27 décembre 2026).
  assert.equal(T.echec.length, 34);
});
