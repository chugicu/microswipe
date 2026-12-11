// Tests du lot 214 : génération des paquets locaux, rapport, module, commande (tests 6 à 10). Données fictives, dossiers temporaires du système.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { controlerFormeDuPaquet } from '../../client/contenu/forme-du-paquet.js';
import { paquetsLocauxValides } from '../../client/contenu/regles-source-locale.js';
import { genererPaquetsLocaux, texteDuModule } from '../../outils/paquets-locaux-regles.js';
import { chargerServeur } from '../serveur/charger-serveur.js';
import { fabriquerXlsx, ongletsDepuisContenu } from './fabrique-classeur.js';

const { contenuFictifDEssai, construirePaquet, attenduDuContenuFictif } = chargerServeur();
const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const MAINTENANT = 1765400000000;
const TEXTES_INTERDITS = ['Bactérie', 'Valeur A', 'Valeur B', 'Antibiotique', 'Référentiel fictif', 'Description fictive', 'validateur-fictif'];

const classeur = (contenu = contenuFictifDEssai(), options = {}) => fabriquerXlsx(ongletsDepuisContenu(contenu), options);

function sansReglage(cle) {
  const contenu = contenuFictifDEssai();
  contenu.reglages.lignes = contenu.reglages.lignes.filter((l) => l.valeurs['Clé'] !== cle);
  return contenu;
}

test('6. de bout en bout : le classeur du contenu fictif donne les paquets de construirePaquet', () => {
  for (const options of [{ compression: 'stockee', chainesPartagees: true }, { compression: 'deflate', chainesPartagees: false }]) {
    const resultat = genererPaquetsLocaux({ octets: classeur(contenuFictifDEssai(), options), maintenant: MAINTENANT });
    assert.equal(resultat.ok, true);
    const genereLe = new Date(MAINTENANT).toISOString();
    for (const type of ['internes', 'admin']) {
      const paquet = resultat.paquets[type];
      assert.deepEqual(paquet, construirePaquet(contenuFictifDEssai(), type, MAINTENANT, genereLe));
      assert.equal(paquet.versionContenu, MAINTENANT);
      assert.equal(paquet.genereLe, genereLe);
      assert.deepEqual(controlerFormeDuPaquet(paquet), []);
    }
  }
});

test('7. échecs : seuil absent, Statut dans Niveaux, question en double, paquet mal formé', () => {
  const echec = (contenu, code, autres = {}) => {
    const resultat = genererPaquetsLocaux({ octets: classeur(contenu), maintenant: MAINTENANT, ...autres });
    assert.equal(resultat.ok, false, code);
    assert.equal(resultat.code, code);
    assert.equal(resultat.paquets, null);
    assert.ok(resultat.rapport.includes(code));
    return resultat;
  };
  echec(sansReglage('etoiles.seuil_2'), 'reglage_invalide');
  const avecStatut = contenuFictifDEssai();
  avecStatut.niveaux.enTete.push('Statut');
  echec(avecStatut, 'structure_inattendue');
  const double = contenuFictifDEssai();
  double.questions.lignes.push({ numero: 30, valeurs: { ...double.questions.lignes[0].valeurs } });
  echec(double, 'contenu_incoherent');
  echec(contenuFictifDEssai(), 'paquet_mal_forme', { controlerForme: () => [{ regle: 'objet', chemin: 'paquet' }] });
  const illisible = genererPaquetsLocaux({ octets: Buffer.from('pas un classeur'), maintenant: MAINTENANT });
  assert.equal(illisible.code, 'classeur_illisible');
});

test('8. rapport : questions non servies, moteur, anomalies ; aucune valeur de cellule', () => {
  const contenu = contenuFictifDEssai();
  contenu.questions.lignes[0].valeurs['Énoncé'] = 'Énoncé fictif secret';
  const { rapport } = genererPaquetsLocaux({ octets: classeur(contenu), maintenant: MAINTENANT, nomDuClasseur: 'contenu.xlsx' });
  assert.ok(rapport.includes(new Date(MAINTENANT).toISOString()));
  assert.ok(rapport.includes('`contenu.xlsx`'));
  assert.ok(rapport.includes(String(MAINTENANT)));
  assert.ok(rapport.includes('Paquets écrits'));
  const { motifs } = attenduDuContenuFictif();
  const nonServies = rapport.split('## Questions non servies aux internes')[1].split('## Moteur')[0];
  for (const [id, attendus] of Object.entries(motifs)) {
    if (attendus.length === 0) assert.ok(!nonServies.includes(`\`${id}\``), id);
    else assert.ok(nonServies.includes(`- \`${id}\` : ${attendus.join(', ')}`), id);
  }
  assert.ok(rapport.includes('  - `Q-000001` : '), 'questions écartées par le moteur');
  for (const niveau of ['NIV-0001', 'NIV-0005', 'NIV-0002']) assert.ok(rapport.includes(`\`${niveau}\` — prévues`), niveau);
  assert.ok(rapport.includes('### onglet_de_faits_absent'));
  assert.ok(rapport.includes('Onglet_absent'));
  for (const texte of [...TEXTES_INTERDITS, 'Énoncé fictif secret']) assert.ok(!rapport.includes(texte), texte);
});

test('9. module : texteDuModule importé rend les paquets, acceptés par paquetsLocauxValides', async () => {
  const { paquets } = genererPaquetsLocaux({ octets: classeur(), maintenant: MAINTENANT });
  const dossier = mkdtempSync(join(tmpdir(), 'microswipe-module-'));
  try {
    const fichier = join(dossier, 'paquets-locaux.mjs');
    writeFileSync(fichier, texteDuModule(paquets));
    assert.ok(readFileSync(fichier, 'utf8').startsWith('// Généré par outils/paquets-locaux.js : ne pas modifier, ne jamais versionner.\n'));
    const module = await import(pathToFileURL(fichier).href);
    assert.deepEqual(module.PAQUETS_LOCAUX, { internes: paquets.internes, admin: paquets.admin });
    assert.deepEqual(paquetsLocauxValides(module, controlerFormeDuPaquet), { internes: paquets.internes, admin: paquets.admin });
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
});

test('10. commande : réussite, classeur absent, classeur cassé, option inconnue ; console sans valeur', () => {
  const racine = mkdtempSync(join(tmpdir(), 'microswipe-racine-'));
  const lancer = (...args) => spawnSync(process.execPath, [join(RACINE, 'outils', 'paquets-locaux.js'), ...args], {
    env: { ...process.env, PAQUETS_LOCAUX_RACINE: racine },
    encoding: 'utf8',
  });
  const local = join(racine, 'contenu-local');
  try {
    const absent = lancer();
    assert.equal(absent.status, 1);
    assert.ok(absent.stderr.includes('classeur_absent'));

    mkdirSync(local);
    writeFileSync(join(local, 'contenu.xlsx'), classeur());
    const reussite = lancer();
    assert.equal(reussite.status, 0, reussite.stderr);
    assert.ok(existsSync(join(local, 'paquets-locaux.js')));
    assert.ok(existsSync(join(local, 'rapport.md')));
    assert.ok(reussite.stdout.includes('Détail : contenu-local/rapport.md'));
    assert.ok(reussite.stdout.includes('efface les données du site'));
    const avant = readFileSync(join(local, 'paquets-locaux.js'));

    writeFileSync(join(racine, 'casse.xlsx'), classeur(sansReglage('etoiles.seuil_2')));
    const casse = lancer('--classeur', join(racine, 'casse.xlsx'));
    assert.equal(casse.status, 1);
    assert.ok(casse.stderr.includes('reglage_invalide'));
    assert.ok(readFileSync(join(local, 'rapport.md'), 'utf8').includes('reglage_invalide'));
    assert.ok(readFileSync(join(local, 'paquets-locaux.js')).equals(avant));

    const inconnue = lancer('--inconnue');
    assert.equal(inconnue.status, 2);
    assert.ok(inconnue.stderr.includes('Usage'));
    assert.equal(lancer('--aide').status, 0);

    for (const sortie of [absent, reussite, casse, inconnue]) {
      for (const texte of TEXTES_INTERDITS) assert.ok(!`${sortie.stdout}${sortie.stderr}`.includes(texte), texte);
    }
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});
