// Journal, profils et contenu fictifs pour les tests de l'export (lot-314.md § 8.1).
import { chargerServeur } from './charger-serveur.js';

export const S = chargerServeur();

export const code = (fn) => { try { fn(); } catch (e) { return S.codeDeLErreur(e); } return null; };

export const profil = (compte, origine = 'service', consentement = '2027-01-01') => ({
  valeurs: { 'ID compte': compte, 'Consentement le': consentement, 'Origine': origine },
});

// Suite de lignes d'un compte sur une installation ; les numéros se suivent.
export function journal(compte, installation = 'pinstall' + compte.slice(-1).toLowerCase() + 'x') {
  let numero = 0;
  let parties = 0;
  const lignes = [];
  const ajouter = (extra) => {
    numero += 1;
    lignes.push({
      'ID': `${installation}-${String(numero).padStart(6, '0')}`,
      'ID compte': compte,
      'Question': 'Q-000100',
      'Mode': 'campagne',
      'Partie': 'partie-jeu',
      'Questions de la partie': 10,
      'Résultat': 1,
      'Réponse donnée': 'Réponse fictive',
      'Temps': 2000,
      'Re-test': 'non',
      'Reçu le': '2027-11-10T12:00:00.000Z',
      'Version du contenu': 7,
      'Réponses proposées': 4,
      ...extra,
    });
  };
  return {
    lignes,
    jouer(question, resultat = 1, extra = {}) {
      ajouter({ Question: question, 'Résultat': resultat, ...extra });
    },
    // `reponses` : [question, résultat] ; `attendues` au-delà des lignes : passage incomplet.
    test(mode, recuLe, reponses, extra = {}, attendues = reponses.length) {
      parties += 1;
      const partie = `${installation}-test${parties}`;
      for (const [question, resultat] of reponses) {
        ajouter({ Question: question, 'Résultat': resultat, Mode: mode, Partie: partie, 'Questions de la partie': attendues, 'Reçu le': recuLe, ...extra });
      }
    },
  };
}

export const COMPTES = ['compte-A', 'compte-B', 'compte-C'];

export const PROFILS = [profil('compte-A'), profil('compte-B'), profil('compte-C', 'autonome'), profil('compte-D', 'service', '')];

// A : pré-test et un post-test ; B : pré-test seul ; C : pré-test et deux post-tests (été 2027).
export function journalDeTroisInternes() {
  const a = journal('compte-A');
  a.jouer('Q-000100', 1, { 'Reçu le': '2027-10-30T12:00:00.000Z' });
  a.test('pré-test', '2027-11-03T12:00:00.000Z', [['Q-000101', 0], ['Q-000102', 1], ['Q-000103', 0]]);
  a.jouer('Q-000101', 1, { 'Reçu le': '2027-11-04T12:00:00.000Z', Temps: 30000 });
  a.jouer('Q-000101', 0, { 'Reçu le': '2027-11-04T13:00:00.000Z', Temps: 30000, 'Re-test': 'oui' });
  a.jouer('Q-000109', 0, { 'Reçu le': '2027-11-05T12:00:00.000Z', Temps: 6000 });
  a.test('post-test', '2028-04-03T12:00:00.000Z', [['Q-000101', 1], ['Q-000102', 1]], { 'Temps': 4500 });
  a.jouer('Q-000103', 1, { 'Reçu le': '2028-04-05T12:00:00.000Z' });

  const b = journal('compte-B');
  b.test('pré-test', '2027-12-01T12:00:00.000Z', [['Q-000101', 1], ['Q-000102', 1]]);
  b.jouer('Q-000101', 0.5, { 'Reçu le': '2027-12-02T12:00:00.000Z', Temps: 3000 });

  const c = journal('compte-C');
  c.test('pré-test', '2027-06-01T12:00:00.000Z', [['Q-000101', 0], ['Q-000102', 0], ['Q-000103', 1]]);
  c.test('post-test', '2027-08-01T12:00:00.000Z', [['Q-000101', 0], ['Q-000102', 0]]);
  c.jouer('Q-000102', 1, { 'Reçu le': '2027-08-02T12:00:00.000Z' });
  c.test('post-test', '2027-09-01T12:00:00.000Z', [['Q-000101', 1], ['Q-000102', 0.66666], ['Q-000103', 1]], { 'Réponse donnée': "'=a;b" });

  return [...a.lignes, ...b.lignes, ...c.lignes];
}

export const QUESTIONS = [101, 102, 103].map((n) => ({
  valeurs: {
    ID: `Q-000${n}`, Monde: 'M-01', 'Mécanique': 'qcu', Palier: '2', 'Énoncé': `Énoncé fictif ${n}`,
    Fait: 'Faits_fictifs:FF-01', Champ: 'Colonne A', 'Archivé le': n === 103 ? '2028-01-01' : '',
  },
}));
export const MONDES = [{ valeurs: { ID: 'M-01', Nom: 'Monde fictif' } }];

export const coder = (idCompte) => 'P-' + idCompte.slice(-1).repeat(10);

export function lire(lignes, profils = PROFILS) {
  const lecture = S.creerLectureDeLExport(S.comptesAExporter(profils).comptes);
  S.lireLignesPourLExport(lecture, lignes);
  return lecture;
}

export function tables(lignes = journalDeTroisInternes(), profils = PROFILS) {
  const { fichiers, ecartees } = S.construireLesTables(lire(lignes, profils), coder, S.infosDesQuestionsDeLExport(QUESTIONS, MONDES));
  // Chaque ligne en objet, pour viser les colonnes par leur nom.
  const t = Object.fromEntries(fichiers.map((f) => [f.nom, f.lignes.map((l) => Object.fromEntries(f.colonnes.map((c, i) => [c, l[i]])))]));
  return { fichiers, ecartees, t };
}
