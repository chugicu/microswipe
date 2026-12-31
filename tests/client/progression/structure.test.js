// Tests 51 à 55 du lot 208 : structure, valeurs en dur, état provisoire retiré, fichiers hors lot, annonce des points.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fichiersDe, lire, RACINE, retirerCommentairesJs } from '../design/aides-css.js';
import { modeleDeLaCarte, TEXTES_DE_LA_CARTE } from '../../../client/carte/regles-carte.js';
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';

const FICHIERS = fichiersDe('client/progression');
const sans = (f) => retirerCommentairesJs(lire(f));
// Commit de `dev` au début du lot 208 ; noté dans PROGRESS.md.
const COMMIT_DE_DEPART = '197ea010adc34f126ea948390eaaea2ce7bf8ab1';

test('51. regles.js est pur ; suivi.js sans page ; aucun stockage local', () => {
  assert.ok(!/\bdocument\b|\bwindow\b|\bindexedDB\b|\blocalStorage\b|\bDate\b|Math\.random|\bcrypto\b/.test(sans('client/progression/regles.js')));
  assert.ok(!/\bdocument\b|\bwindow\b|\blocalStorage\b|Math\.random/.test(sans('client/progression/suivi.js')));
  for (const f of FICHIERS) assert.ok(!/localStorage|sessionStorage/.test(sans(f)), f);
});

test('52. aucun identifiant de monde ou de niveau, aucune valeur de boss en dur', () => {
  for (const f of FICHIERS) {
    const code = sans(f);
    assert.ok(!/MON-|NIV-/.test(code), f);
    assert.ok(!/(seuil|questions|etoilesRequises)\s*[:=]\s*\d/.test(code), f);
  }
});

test('53. état provisoire retiré, démarrage et coquille', () => {
  assert.ok(!existsSync(join(RACINE, 'client/carte/etat-provisoire.js')));
  for (const f of fichiersDe('client')) assert.ok(!/sourceProvisoire/.test(lire(f)), f);
  const demarrage = lire('client/demarrage.js');
  assert.match(demarrage, /DEMARRAGES_BRANCHES = \[[^\]]*, demarrerProgression(, demarrerReprise(, demarrerBestiaire(, demarrerRevelation(, demarrerAnimationsDeLaCarte(, demarrerVibration(, demarrerStyle(, demarrerSynchronisation(, demarrerEtatDeLInterne(, demarrerSignalement)?)?)?)?)?)?)?)?)?\];/); // lots 209 à 212
  assert.match(demarrage, /import \{ demarrerProgression \} from '\.\/progression\/demarrage\.js'/);
  const coquille = lire('client/coquille/sw/regles-sw.js');
  for (const f of ['regles', 'depot-indexeddb', 'suivi', 'demarrage']) assert.ok(coquille.includes(`'client/progression/${f}.js'`), f);
  assert.ok(!coquille.includes('etat-provisoire'));
  const client = Number(/VERSION_CLIENT = (\d+)/.exec(lire('client/version.js'))[1]);
  assert.equal(client, 101); // lot 403, recalcul de l'ELO
  assert.equal(Number(/VERSION_DE_LA_COQUILLE = (\d+)/.exec(lire('sw.js'))[1]), client);
});

test('54. fichiers hors lot inchangés depuis le commit de départ', (t) => {
  let sortie;
  try {
    sortie = execFileSync('git', ['diff', '--name-only', COMMIT_DE_DEPART, '--', 'client/fiche', 'client/jeu', 'client/contenu', 'client/design', 'client/coquille/installation.js', 'client/coquille/regles.js'], { cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    t.skip('git indisponible');
    return;
  }
  assert.deepEqual(sortie.split('\n').map((l) => l.trim()).filter(Boolean), [
    'client/contenu/chargeur.js', 'client/contenu/declencheurs.js', 'client/contenu/demarrage.js', 'client/contenu/forme-du-paquet.js', 'client/contenu/message-sans-contenu.js', 'client/contenu/paquet-admin.js', 'client/contenu/rechargement.js', 'client/contenu/regles-source.js', 'client/contenu/regles.js', 'client/contenu/source-fictive.js', 'client/contenu/source-serveur.js', 'client/design/composants.css', 'client/design/dialogue.js', 'client/design/fiche.js', 'client/design/icones.js', 'client/design/jetons.css', 'client/design/medaillon.js', 'client/design/objets-cartoon.js', 'client/design/objets.js', 'client/design/regles-dialogue.js', 'client/design/regles-sequence.js', 'client/design/retour.js', 'client/design/style-des-dessins.js',
    'client/fiche/dessin-fiche.js', 'client/fiche/fiche-du-niveau.js', 'client/fiche/fiche.css', 'client/fiche/regles-fiche.js',
    'client/jeu/ecran/ecran-de-jeu.js', 'client/jeu/ecran/lancement.js', 'client/jeu/ecran/mecaniques.js', 'client/jeu/ecran/regles-ecran.js',
    'client/jeu/fin/ecran-de-fin.js', 'client/jeu/fin/fin.css', 'client/jeu/fin/fin.js', 'client/jeu/fin/invitation-fin.js', 'client/jeu/fin/regles-fin.js', 'client/jeu/fin/revue.js',
    'client/jeu/moteur/constantes.js', 'client/jeu/moteur/lecture.js',
    'client/jeu/qcm/qcm.js', 'client/jeu/qcu/qcu.js', 'client/jeu/swipe/swipe.js', 'client/jeu/tri/tri.js',
  ]); // lot 209 : option intercalaire ; lot 210 : section `especes`, index, jetons ; lot 211 : moteur, fiche et fin (§ 6.5 à § 6.8) ; ménage du lot 212 (§ 0) : médaillon `revelation`, `.medaillon-loupe`, `.fiche-mention-revelation` ; lot 212 : option `trace` (§ 6.8) ; lot 214 : bascule vers les paquets locaux (§ 6.9) ; lot 215 : icône vibration ; lot 303 : pause du verrou (`pauseDuVerrou`) et icône compte ; lot 304 : option `sansSecondaire` du dialogue commun ; lot 307 : source du serveur (`regles-source.js` remplace la bascule du lot 214), chargeur, enregistrements, garde et abonnés du rechargement, source fictive du paquet « admin » ; lot 216 : objets cartoon, style en cours, icône et jetons ; lot 311 : lien de signalement (écran de jeu, revue, écran de fin) et jetons ; lot 313 : correction « aucune » et déroulé hors partie ; lot 316 : chaque mécanique déclare les colonnes qu'elle montre ; lot 713 : signal de la fiche (`design/fiche.js`)
});

test('55. annonce des points de la carte', () => {
  assert.equal(TEXTES_DE_LA_CARTE.niveauPasPretAnnonce, "Ce niveau n'est pas encore prêt.");
  const index = indexerPaquet(gelerEnProfondeur(paquetInternesFictif()));
  const niv = (niveau, etat, jouable = true) => ({ niveau, type: 'normal', etat, jouable, etoiles: 0, meilleurScore: null });
  const monde = { monde: 'MON-01', ouvert: true, etoiles: 0, etoilesRequises: 6, niveaux: [niv('NIV-0001', 'ouvert'), niv('NIV-0002', 'verrouille'), niv('NIV-0003', 'verrouille', false)], boss: { niveau: 'NIV-0004', etat: 'verrouille', jouable: true, raisons: ['niveaux'], meilleurScore: null }, bossReussi: false, maitrise: false, anomalies: [] };
  const points = modeleDeLaCarte({ etat: { mondes: [monde], totalEtoiles: 0, niveauCourant: 'NIV-0001' }, index }).mondes[0].points;
  assert.deepEqual(points.map((p) => p.toucher), ['action', 'annonce', 'annonce', 'action']);
  assert.deepEqual(points.map((p) => p.annonce), [null, 'Réussis le niveau précédent', "Ce niveau n'est pas encore prêt.", null]);
});
