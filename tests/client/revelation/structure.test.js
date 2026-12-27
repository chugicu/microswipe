// Tests 14 et 15 du lot 211 : ajouts du jeu fictif (seulement ceux du § 6.11) et structure du lot (règles pures, aucun nom de faits, démarrage, coquille, versions).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { paquetAdminFictif, paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { LIGNES_COMPOSITION, LIGNES_NIVEAUX, LIGNES_NOTIONS, REGLAGES_FICTIFS, VERSION_CONTENU } from '../../../client/donnees-fictives/lignes-fictives.js';
import { fichiersDe, lire, retirerCommentairesCss, retirerCommentairesJs } from '../design/aides-css.js';

// Empreintes de la version 14 (lot 210, test 19 du lot 207) : tout sauf `sources`, `versionContenu` et `contenu.version`.
const EMPREINTES_V14 = {
  internes: '896130dc81e4272b8eba53de57f6639f98f9b70abc44a61246e96971405c0e2a',
  admin: '1595a85bceb365d63ec0ed229511e725abbb98b95f9b910043d967225208ec46',
};
const empreinte = (o) => createHash('sha256').update(JSON.stringify(o)).digest('hex');

test('14. jeu fictif : version 15, seules les lignes du § 6.11 ajoutées, aucun mot hors du vocabulaire fictif', () => {
  assert.equal(VERSION_CONTENU, 15);
  assert.equal(REGLAGES_FICTIFS['contenu.version'], '15');
  for (const [nom, fabrique] of [['internes', paquetInternesFictif], ['admin', paquetAdminFictif]]) {
    const { versionContenu, reglages, sources, ...reste } = fabrique();
    void versionContenu; void reglages; void sources;
    // Sans les ajouts du lot, le paquet est celui de la version 14.
    reste.niveaux = reste.niveaux.filter((n) => n.ID !== 'NIV-0013');
    reste.composition = reste.composition.filter((c) => !['CMP-000042', 'CMP-000043'].includes(c.ID));
    delete reste.faits.Notions;
    delete reste.compositionPrevue['NIV-0013'];
    assert.equal(empreinte(reste), EMPREINTES_V14[nom], `${nom} : rien d'autre ne change`);
  }
  const niveau = LIGNES_NIVEAUX.find((n) => n.ID === 'NIV-0013');
  assert.equal(niveau.Monde, 'MON-01');
  assert.equal(niveau.Type, 'révélation');
  assert.equal(niveau['Mécanique'], 'qcu');
  assert.equal(niveau['Simplifié'], 'non');
  const normaux = LIGNES_NIVEAUX.filter((n) => n.Monde === 'MON-01' && n.Type === 'normal').map((n) => Number(n.Ordre));
  assert.equal(Number(niveau.Ordre), Math.max(...normaux) + 1);
  const reglages = JSON.parse(niveau['Réglages']);
  assert.deepEqual(reglages.qcu, JSON.parse(LIGNES_NIVEAUX.find((n) => n.ID === 'NIV-0003')['Réglages']).qcu);
  assert.deepEqual(reglages.revelation, { faits: ['Notions:NOT-0001', 'Notions:NOT-0002'], colonne: 'Énoncé du fait' });
  assert.deepEqual(LIGNES_COMPOSITION.filter((c) => c.Niveau === 'NIV-0013').map((c) => [c.ID, c.Question, c.Ordre]), [['CMP-000042', 'Q-000008', '1'], ['CMP-000043', 'Q-000009', '2']]);
  // Paquets : NOT-0001 entière dans « internes », NOT-0002 réduite à son `ID` ; toutes deux entières dans « admin ».
  assert.deepEqual(paquetInternesFictif().faits.Notions, [
    { ID: 'NOT-0001', Thème: 'Thème fictif', 'Énoncé du fait': 'Nuance fictive 1', Source: 'S1', Page: '7' },
    { ID: 'NOT-0002' },
  ]);
  assert.deepEqual(paquetAdminFictif().faits.Notions.map((l) => [l.ID, l['Énoncé du fait'], l.Statut]), [['NOT-0001', 'Nuance fictive 1', 'Validé'], ['NOT-0002', 'Nuance fictive 2', 'À valider']]);
  // Vocabulaire des lignes ajoutées : textes fictifs, identifiants, chiffres, valeurs de colonnes de structure.
  const permis = /^(|Niveau fictif \d+|Consigne fictive \d+|Thème fictif|Nuance fictive \d+|[A-Z]+-\d+|S\d|\d+|MON-01|révélation|qcu|non|Validé|À valider|validateur-fictif|auteur-fictif|\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?)$/;
  for (const l of [niveau, ...LIGNES_NOTIONS, ...LIGNES_COMPOSITION.filter((c) => c.Niveau === 'NIV-0013')]) {
    for (const [colonne, valeur] of Object.entries(l)) {
      if (colonne === 'Réglages') continue;
      assert.match(valeur, permis, `${l.ID} / ${colonne}`);
    }
  }
});

const FICHIERS = fichiersDe('client/revelation');
const sansJs = (f) => retirerCommentairesJs(lire(f));

test('15. structure : règles pures, aucun nom de faits, aucune valeur en dur, démarrage en dernier, coquille, versions', () => {
  assert.deepEqual([...FICHIERS].sort(), ['client/revelation/demarrage.js', 'client/revelation/feuille-nuance.js', 'client/revelation/regles.js', 'client/revelation/revelation.css']);
  assert.ok(!/\bdocument\b|\bwindow\b|\bDate\b|Math\.random/.test(sansJs('client/revelation/regles.js')));
  for (const f of FICHIERS) {
    const t = lire(f);
    assert.ok(!/Notions|Énoncé du fait|localStorage|sessionStorage/.test(t), `${f} : nom de faits ou stockage`);
    assert.ok(!/MON-|NIV-|Q-0|NOT-|Faits_fictifs/.test(t), `${f} : contenu`);
  }
  const css = retirerCommentairesCss(lire('client/revelation/revelation.css'));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css), 'couleur');
  assert.ok(!/[\d.]\s*m?s\b(?!\w)/.test(css.replace(/var\([^)]*\)/g, '')), 'durée');
  for (const ligne of css.split('\n')) {
    if (/^\s*[a-z-]+\s*:/.test(ligne) && !/^\s*display|flex-direction|text-align|background: none|^\s*margin: 0;/.test(ligne)) assert.match(ligne, /var\(--/, ligne.trim());
  }
  for (const f of FICHIERS.filter((x) => x.endsWith('.js'))) {
    const js = sansJs(f);
    assert.ok(!/#[0-9a-fA-F]{3,8}['"]|rgba?\(|hsla?\(/.test(js), `${f} : couleur`);
    assert.ok(!/innerHTML/.test(js), `${f} : HTML brut`);
  }
  const demarrage = lire('client/demarrage.js');
  assert.match(demarrage, /DEMARRAGES_BRANCHES = \[[^\]]*, demarrerBestiaire, demarrerRevelation(, demarrerAnimationsDeLaCarte(, demarrerVibration(, demarrerStyle(, demarrerSynchronisation(, demarrerEtatDeLInterne(, demarrerSignalement)?)?)?)?)?)?\];/); // lot 212 : demarrerAnimationsDeLaCarte en dernier
  assert.match(demarrage, /import \{ demarrerRevelation \} from '\.\/revelation\/demarrage\.js'/);
  const html = lire('index.html');
  const liens = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
  assert.equal(liens.at(-2), 'client/revelation/revelation.css'); // lot 212 : animations.css après
  const coquille = lire('client/coquille/sw/regles-sw.js');
  for (const f of FICHIERS) assert.ok(coquille.includes(`'${f}'`), `${f} absent de FICHIERS_DE_LA_COQUILLE`);
  const client = Number(/VERSION_CLIENT = (\d+)/.exec(lire('client/version.js'))[1]);
  assert.equal(client, 97); // lot 316, validation à la suite d'une correction
  assert.equal(Number(/VERSION_DE_LA_COQUILLE = (\d+)/.exec(lire('sw.js'))[1]), client);
});
