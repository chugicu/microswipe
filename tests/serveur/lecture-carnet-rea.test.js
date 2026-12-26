// Tests de la liste fermée des lectures dans le fichier de comptes (lot-302.md § 8, tests 19 à 21).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargerServeur } from './charger-serveur.js';

const { verifierLectureAutorisee } = chargerServeur();

const verifier = (demande) => verifierLectureAutorisee('carnet', 'carnet', demande);
const code = (demande) => { try { verifier(demande); } catch (e) { return e.code; } return null; };

test('19. chaque ligne du tableau du § 6.3 est acceptée', () => {
  for (const onglet of ['Sessions', 'Utilisateurs', 'Config']) {
    assert.equal(code({ fonction: 'ongletExiste', onglet }), null);
    assert.equal(code({ fonction: 'lireEnTete', onglet }), null);
  }
  assert.equal(code({ fonction: 'trouverLigne', onglet: 'Sessions', colonneCle: 'jeton (empreinte)', valeurCle: 'x' }), null);
  assert.equal(code({ fonction: 'lireColonnes', onglet: 'Utilisateurs', colonnes: ['id', 'del', 'actif', 'anon'] }), null);
  // Lot 312 : l'origine du compte.
  assert.equal(code({ fonction: 'lireColonnes', onglet: 'Utilisateurs', colonnes: ['id', 'role', 'sem'] }), null);
  assert.equal(code({ fonction: 'lireColonnes', onglet: 'Utilisateurs', colonnes: ['id'] }), null);
  assert.equal(code({ fonction: 'trouverLigne', onglet: 'Config', colonneCle: 'id', valeurCle: 'securite' }), null);
});

test('20. les autres lectures sont refusées (lecture_interdite)', () => {
  const refusees = [
    ...['Sessions', 'Utilisateurs', 'Config'].map((onglet) => ({ fonction: 'lireOnglet', onglet })),
    { fonction: 'trouverLigne', onglet: 'Utilisateurs', colonneCle: 'id', valeurCle: 'x' },
    { fonction: 'lireColonnes', onglet: 'Utilisateurs', colonnes: ['colonne-fictive-A'] },
    { fonction: 'lireColonnes', onglet: 'Utilisateurs', colonnes: ['id', 'colonne-fictive-A'] },
    { fonction: 'lireColonnes', onglet: 'Utilisateurs', colonnes: ['id', 'email'] },
    { fonction: 'lireColonnes', onglet: 'Sessions', colonnes: ['uid'] },
    { fonction: 'lireColonnes', onglet: 'Config', colonnes: ['id'] },
    { fonction: 'trouverLigne', onglet: 'Config', colonneCle: 'id', valeurCle: 'autre' },
    { fonction: 'trouverLigne', onglet: 'Config', colonneCle: 'valeur', valeurCle: 'securite' },
    { fonction: 'trouverLigne', onglet: 'Sessions', colonneCle: 'uid', valeurCle: 'x' },
    { fonction: 'ongletExiste', onglet: 'Autre' },
    { fonction: 'lireEnTete', onglet: 'Autre' },
    { fonction: 'lireOnglet', onglet: 'Autre' },
  ];
  for (const demande of refusees) assert.equal(code(demande), 'lecture_interdite', JSON.stringify(demande));
});

test('21. idCarnetRea vide ou fichier différent : aucune restriction', () => {
  const interdite = { fonction: 'lireOnglet', onglet: 'Profils' };
  assert.doesNotThrow(() => verifierLectureAutorisee('joueurs', '', interdite));
  assert.doesNotThrow(() => verifierLectureAutorisee('joueurs', null, interdite));
  assert.doesNotThrow(() => verifierLectureAutorisee('joueurs', 'carnet', interdite));
});
