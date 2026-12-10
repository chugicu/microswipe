// Test 12 du lot 204 : lancement d'une partie, avec des doublures, sans page. Aucun contenu médical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gelerEnProfondeur } from '../../../../client/contenu/regles.js';
import { REGLAGES_A } from '../../../../client/donnees-fictives/lignes-fictives.js';
import { paquetInternesFictif } from '../../../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet } from '../../../../client/jeu/moteur/lecture.js';
import { optionsDuNiveau } from '../../../../client/jeu/moteur/partie.js';
import { creerLancement, definirFournisseurDOptions } from '../../../../client/jeu/ecran/lancement.js';
import { registreDesMecaniques } from '../../../../client/jeu/ecran/mecaniques.js';
import { TEXTES_DU_JEU } from '../../../../client/jeu/ecran/regles-ecran.js';
import { TEXTES_DE_LA_FICHE } from '../../../../client/fiche/regles-fiche.js';

function indexFictif(modifier = () => {}) {
  const paquet = paquetInternesFictif();
  modifier(paquet);
  return indexerPaquet(gelerEnProfondeur(paquet));
}

function doublures({ index = indexFictif(), source = undefined, fournisseur = null, registre = () => registreDesMecaniques() } = {}) {
  const journal = { fermetures: 0, annonces: [], ecrans: [], reprises: 0, options: [] };
  const deps = {
    lireLaSource: () => (source === undefined ? { index, etat: null, apparence: 'normale', etoilesVisibles: false } : source),
    fermerLaFiche: (puis) => { journal.fermetures += 1; if (puis) puis(); },
    annoncer: (t) => journal.annonces.push(t),
    registre,
    ouvrirEcranDeJeu: (a) => { journal.ecrans.push(a); return { fermer() {} }; },
    octets: () => [1, 2, 3, 4, 5, 6, 7, 8, 9],
    aleatoire: () => 0.5,
    reprendreLeRechargement: () => { journal.reprises += 1; },
  };
  if (fournisseur) deps.fournisseurDOptions = () => fournisseur;
  return { journal, deps };
}

const silence = (fn) => {
  const e = console.error;
  console.error = () => {};
  try { return fn(); } finally { console.error = e; }
};

test('12. sans source : la fiche se ferme, rien d’autre', () => {
  const { journal, deps } = doublures({ source: null });
  creerLancement(deps).lancer({ niveau: 'NIV-0001', monde: 'MON-01', type: 'normal' });
  assert.equal(journal.fermetures, 1);
  assert.deepEqual(journal.annonces, []);
  assert.equal(journal.ecrans.length, 0);
});

test('12. mécanique sans écran : « Le jeu arrive bientôt »', () => {
  // Lot 206 : le Tri a son écran ; une doublure du registre sans lui garde la couverture de « Le jeu arrive bientôt ».
  const sansTri = () => new Map([...registreDesMecaniques()].filter(([nom]) => nom !== 'tri'));
  const { journal, deps } = doublures({ registre: sansTri });
  creerLancement(deps).lancer({ niveau: 'NIV-0005', monde: 'MON-02', type: 'normal' });
  assert.deepEqual(journal.annonces, [TEXTES_DE_LA_FICHE.jeuBientot]);
  assert.equal(journal.ecrans.length, 0);
});

test('12. niveau non jouable, fournisseur qui lève, seuils illisibles : « Ce niveau n’est pas encore prêt. »', () => {
  const sansSwipe = indexFictif((p) => { p.niveaux.find((n) => n.ID === 'NIV-0001')['Réglages'] = REGLAGES_A; });
  const sansSeuils = indexFictif((p) => { delete p.reglages['etoiles.seuil_1']; });
  const cas = [
    doublures({ index: sansSwipe }),
    doublures({ fournisseur: () => { throw new Error('boss_ferme'); } }),
    doublures({ index: sansSeuils, fournisseur: ({ index, idPartie }) => optionsDuNiveau(index, idPartie) }),
  ];
  for (const { journal, deps } of cas) {
    const lancement = creerLancement(deps);
    silence(() => lancement.lancer({ niveau: 'NIV-0001', monde: 'MON-01', type: 'normal' }));
    assert.deepEqual(journal.annonces, [TEXTES_DU_JEU.niveauPasPret]);
    assert.equal(journal.ecrans.length, 0);
    assert.equal(lancement.partieEnCours(), false);
  }
});

test('12. cas normal : une partie, l’écran, la garde du rechargement', () => {
  const options = [];
  const { journal, deps } = doublures({ fournisseur: (a) => { options.push(a); return optionsDuNiveau(a.index, a.idPartie); } });
  const lancement = creerLancement(deps);
  lancement.lancer({ niveau: 'NIV-0001', monde: 'MON-01', type: 'normal' });
  assert.equal(options.length, 1);
  assert.match(options[0].idPartie, /^p[a-z0-9]{9}$/);
  assert.equal(options[0].idNiveau, 'NIV-0001');
  assert.equal(typeof options[0].aleatoire, 'function');
  assert.equal(journal.ecrans.length, 1);
  const ouverture = journal.ecrans[0];
  assert.equal(ouverture.correction, 'immediate');
  assert.equal(ouverture.modeTest, false);
  assert.deepEqual(ouverture.contexte, { niveau: 'NIV-0001', monde: 'MON-01', type: 'normal', titre: 'Niveau fictif 1' });
  assert.equal(ouverture.deroule.total(), 3);
  assert.equal(ouverture.deroule.etat().partie, options[0].idPartie);
  assert.equal(lancement.partieEnCours(), true);
  ouverture.liberer();
  ouverture.liberer();
  assert.equal(lancement.partieEnCours(), false);
  assert.equal(journal.reprises, 1, 'reprendreLeRechargement une fois');
});

test('12. definirFournisseurDOptions remplace le fournisseur', () => {
  const appels = [];
  definirFournisseurDOptions((a) => { appels.push(a.idNiveau); return optionsDuNiveau(a.index, a.idPartie); });
  try {
    const { journal, deps } = doublures();
    creerLancement(deps).lancer({ niveau: 'NIV-0002', monde: 'MON-01', type: 'normal' });
    assert.deepEqual(appels, ['NIV-0002']);
    assert.equal(journal.ecrans.length, 1);
  } finally {
    definirFournisseurDOptions(({ index, idPartie }) => optionsDuNiveau(index, idPartie));
  }
});

// Test 31 du lot 209 : l'option `intercalaire` de ouvrirLaPartie est transmise ; sans elle, elle vaut null.
test('31. ouvrirLaPartie transmet intercalaire à ouvrirEcranDeJeu', async () => {
  const { etatApres } = await import('../../reprise/aide.js');
  const { journal, deps } = doublures();
  const lancement = creerLancement(deps);
  const intercalaire = { titre: 'Titre d’essai', texte: 'Texte d’essai', bouton: 'Bouton d’essai' };
  const contexte = { niveau: 'NIV-0001', monde: 'MON-01', type: 'normal', titre: 'Niveau d’essai' };
  lancement.ouvrirLaPartie({ etat: etatApres(1), index: indexFictif(), contexte, sansEntree: true, intercalaire });
  lancement.ouvrirLaPartie({ etat: etatApres(1), index: indexFictif(), contexte });
  assert.deepEqual(journal.ecrans[0].intercalaire, intercalaire);
  assert.equal(journal.ecrans[0].sansEntree, true);
  assert.equal(journal.ecrans[1].intercalaire, null);
  assert.equal(journal.ecrans[1].sansEntree, false);
});
