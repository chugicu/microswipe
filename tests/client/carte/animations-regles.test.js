// Tests 2 à 12 du lot 212 : textes, transitions, étapes, annonces, images, option `trace` de preparerSequence. Données fictives uniquement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { annoncesApresPartie, etapesApresPartie, positionSurLaCourbe, TEXTES_DES_ANIMATIONS, transitionsEntre } from '../../../client/carte/regles-animations.js';
import { preparerSequence } from '../../../client/design/regles-sequence.js';
import { BOSS_1, etatDeLaCarte, index, instantane, jetonsNumeriques, SITUATIONS, transitionDe } from './aides-animations.js';

const J = jetonsNumeriques();
const t = (nom) => transitionDe(nom, { transitionsEntre });
const etapes = (nom) => etapesApresPartie(t(nom), J);
const debutsDe = (r, role) => r.etapes.filter((e) => e.role === role).map((e) => e.debut);

test('2. TEXTES_DES_ANIMATIONS gelé, clés et textes du § 6.2', () => {
  assert.ok(Object.isFrozen(TEXTES_DES_ANIMATIONS));
  assert.deepEqual({ ...TEXTES_DES_ANIMATIONS }, {
    niveauReussi: 'Niveau réussi · {e} étoile',
    niveauReussiPluriel: 'Niveau réussi · {e} étoiles',
    bossMondeSuivant: "Boss réussi · le monde {n} s'ouvre",
    bossReussi: 'Boss réussi',
    mondeMaitrise: 'Monde {n} maîtrisé',
  });
});

test('3. transitionsEntre : premier niveau réussi', () => {
  const un = t('premier');
  assert.equal(un.type, 'niveau');
  assert.equal(un.colonie, true);
  assert.deepEqual([...un.etoiles], [0]);
  assert.deepEqual({ ...un.strie }, { depuis: 0, vers: 1 / 3 });
  assert.deepEqual([...un.pointsAllumes], ['NIV-0002']);
  assert.equal(un.boss, null);
  assert.equal(un.maitrise, false);
  assert.deepEqual([...t('trois').etoiles], [0, 1, 2]);
  assert.ok(Object.isFrozen(un) && Object.isFrozen(un.etoiles));
});

test('4. niveau rejoué', () => {
  const r = t('rejoue');
  assert.equal(r.colonie, false);
  assert.deepEqual([...r.etoiles], [1, 2]);
  assert.equal(r.strie, null);
  assert.deepEqual([...r.pointsAllumes], []);
  assert.equal(t('sansGain'), null);
  assert.equal(t('rien'), null);
});

test('5. boss', () => {
  const b = t('boss');
  assert.equal(b.type, 'boss');
  assert.equal(b.boss.mondeSuivant, 'MON-02');
  assert.equal(b.numeros.suivant, 2);
  assert.equal(t('bossMondeDejaOuvert').boss.mondeSuivant, null);
  assert.equal(t('bossDernier').boss.mondeSuivant, null);
  assert.equal(t('bossDernier').numeros.suivant, null);
  assert.equal(t('bossRate'), null);
});

test('6. maîtrise', () => {
  const mb = t('maitriseBoss');
  assert.equal(mb.maitrise, true);
  assert.deepEqual([...mb.colonies], ['NIV-0001', 'NIV-0002', 'NIV-0003', BOSS_1]);
  const mr = t('maitriseRejoue');
  assert.equal(mr.maitrise, true);
  assert.deepEqual([...mr.colonies], ['NIV-0001', 'NIV-0002', 'NIV-0003'], 'un boss réussi est déjà en or');
  assert.equal(t('dejaMaitrise'), null);
});

test('7. non comparables ; révélation comme un niveau normal', () => {
  const [avant, apres, niveau] = SITUATIONS.premier();
  assert.equal(transitionsEntre({ avant: instantane(avant, { etoilesVisibles: false }), apres: instantane(apres), niveau }), null);
  assert.equal(transitionsEntre({ avant: instantane(avant), apres: instantane(apres, { apparence: 'test' }), niveau }), null);
  const autreIndex = { ...index };
  assert.equal(transitionsEntre({ avant: instantane(avant), apres: instantane(apres, { idx: autreIndex }), niveau }), null);
  assert.equal(transitionsEntre({ avant: instantane(avant), apres: instantane(apres), niveau: null }), null);
  assert.equal(transitionsEntre({ avant: instantane(avant), apres: instantane(apres), niveau: 'NIV-9999' }), null);
  assert.equal(transitionsEntre({ avant: { modele: null, index: null }, apres: instantane(apres), niveau }), null);
  const rev = (d) => etatDeLaCarte({ niveaux: d, types: ['révélation'] });
  const r = transitionsEntre({ avant: instantane(rev(['ouvert', 'verrouille', 'verrouille'])), apres: instantane(rev([2, 'ouvert', 'verrouille'])), niveau: 'NIV-0001' });
  assert.deepEqual(r, t('deux'));
});

test('8. etapesApresPartie : plafond', () => {
  for (const nom of Object.keys(SITUATIONS)) {
    const tr = t(nom);
    if (!tr) continue;
    const r = etapesApresPartie(tr, J);
    assert.ok(r.dureeTotale <= J.max, `${nom} : ${r.dureeTotale} > ${J.max}`);
  }
  assert.equal(etapes('boss').dureeTotale, 2625);
  assert.equal(etapes('maitriseBoss').dureeTotale, 4200);
  assert.equal(etapes('trois').dureeTotale, 2695);
  assert.equal(etapes('maitriseRejoue').dureeTotale, 3973);
  assert.equal(etapes('maitriseRejoueTrois').dureeTotale, J.max, 'reflet avancé pour tenir sous le plafond');
});

test('9. ordre et débuts', () => {
  const trois = etapes('trois');
  assert.deepEqual(trois.etapes.filter((e) => e.role === 'etoile').map((e) => [e.cible.indice, e.debut]), [[0, 525], [1, 1138], [2, 1751]]);
  assert.deepEqual(debutsDe(trois, 'colonie'), [0]);
  assert.deepEqual(debutsDe(trois, 'strie'), [1225]);
  assert.deepEqual(debutsDe(trois, 'point'), [2275]);
  assert.deepEqual(debutsDe(trois, 'fantome-point'), [2275]);
  const mb = etapes('maitriseBoss');
  assert.deepEqual([...new Set(debutsDe(mb, 'reflet'))], [0]);
  assert.deepEqual(debutsDe(mb, 'descente'), [2100]);
  assert.deepEqual(debutsDe(mb, 'couvercle-levee'), [3325]);
  assert.deepEqual(debutsDe(mb, 'couvercle-depart'), [3605]);
  assert.equal(mb.debuts.reflet, 0);
  assert.equal(mb.debuts.descente, 2100);
  // le boss a son fantôme ; seules les trois colonies ont un fantôme d'or
  assert.deepEqual(mb.etapes.filter((e) => e.role === 'fantome-or').map((e) => e.cible.niveau), ['NIV-0001', 'NIV-0002', 'NIV-0003']);
  const b = etapes('boss');
  assert.deepEqual(debutsDe(b, 'descente'), [525]);
  assert.deepEqual(debutsDe(b, 'couvercle-levee'), [1750]);
  assert.deepEqual(debutsDe(b, 'fantome-point'), [0]);
  assert.equal(b.debuts.reflet, null);
  // une rangée rejouée : seules les étoiles gagnées, de gauche à droite
  assert.deepEqual(etapes('rejoue').etapes.map((e) => [e.role, e.cible.indice, e.debut]), [['etoile', 1, 525], ['etoile', 2, 1138]]);
});

test('10. annoncesApresPartie', () => {
  const a = (nom) => { const tr = t(nom); return annoncesApresPartie(tr, etapesApresPartie(tr, J).debuts).map((x) => [x.texte, x.debut]); };
  assert.deepEqual(a('premier'), [['Niveau réussi · 1 étoile', 525]]);
  assert.deepEqual(a('trois'), [['Niveau réussi · 3 étoiles', 525]]);
  assert.deepEqual(a('rejoue'), []);
  assert.deepEqual(a('boss'), [["Boss réussi · le monde 2 s'ouvre", 525]]);
  assert.deepEqual(a('bossDernier'), [['Boss réussi', 0]]);
  assert.deepEqual(a('bossMondeDejaOuvert'), [['Boss réussi', 0]]);
  assert.deepEqual(a('maitriseRejoue'), [['Monde 1 maîtrisé', 1873]]);
  assert.deepEqual(a('maitriseBoss'), [['Monde 1 maîtrisé', 0], ["Boss réussi · le monde 2 s'ouvre", 2100]]);
  assert.deepEqual(a('maitriseBossDernier'), [['Monde 1 maîtrisé', 0]]);
  // 33 caractères, gardé tel quel (décision 2)
  const douze = { ...t('boss'), numeros: { monde: 11, suivant: 12 } };
  const texte = annoncesApresPartie(douze, { descente: 525 })[0].texte;
  assert.equal(texte, "Boss réussi · le monde 12 s'ouvre");
  assert.equal(texte.length, 33);
});

test('11. images : transform et opacity, sauf la strie (strokeDasharray, `trace`)', () => {
  for (const nom of Object.keys(SITUATIONS)) {
    const tr = t(nom);
    if (!tr) continue;
    const r = etapesApresPartie(tr, J);
    for (const e of r.etapes) {
      if (!e.images) { assert.equal(e.role, 'descente'); continue; }
      const cles = new Set(e.images.flatMap((i) => Object.keys(i)));
      if (e.trace) {
        assert.equal(e.role, 'strie');
        assert.deepEqual([...cles].filter((c) => c !== 'offset' && c !== 'easing'), ['strokeDasharray']);
      } else {
        for (const c of cles) assert.ok(['transform', 'opacity', 'offset', 'easing'].includes(c), `${nom} ${e.role} : ${c}`);
      }
    }
    preparerSequence(r.etapes.filter((e) => e.images), { maximum: J.max, seuilPassable: J.dureeLongue });
  }
  const strie = etapes('premier').etapes.find((e) => e.role === 'strie');
  assert.equal(strie.trace, true);
  assert.deepEqual(strie.images.map((i) => i.strokeDasharray), ['0 1', '0.333 1']);
});

test('12 bis. positionSurLaCourbe : courbe CSS lue dans jetons.css', () => {
  const courbe = 'cubic-bezier(0.4, 0, 0.2, 1)';
  assert.equal(positionSurLaCourbe(courbe, 0), 0);
  assert.equal(positionSurLaCourbe(courbe, 1), 1);
  assert.ok(Math.abs(positionSurLaCourbe(courbe, 0.5) - 0.7752) < 0.002);
  let avant = 0;
  for (let p = 0.05; p < 1; p += 0.05) { const y = positionSurLaCourbe(courbe, p); assert.ok(y >= avant); avant = y; }
  assert.equal(positionSurLaCourbe('ease', 0.3), 0.3, 'autre forme : linéaire');
});

test('12. preparerSequence : option `trace`', () => {
  const opts = { maximum: J.max, seuilPassable: J.dureeLongue };
  const e = (images, trace) => [{ images, debut: 0, duree: 100, ...(trace ? { trace: true } : {}) }];
  assert.throws(() => preparerSequence(e([{ strokeDasharray: '0 1' }, { strokeDasharray: '1 1' }]), opts), { code: 'sequence_mal_formee' });
  assert.doesNotThrow(() => preparerSequence(e([{ strokeDasharray: '0 1' }, { strokeDasharray: '1 1', easing: 'linear' }], true), opts));
  assert.throws(() => preparerSequence(e([{ strokeDasharray: '0 1', transform: 'none' }], true), opts), { code: 'sequence_mal_formee' });
  assert.throws(() => preparerSequence(e([{ fill: 'red' }], true), opts), { code: 'sequence_mal_formee' });
  assert.doesNotThrow(() => preparerSequence(e([{ opacity: 0 }, { opacity: 1 }]), opts));
});

test('15. structure', async () => {
  const { lire, retirerCommentairesCss, retirerCommentairesJs, fichiersDe } = await import('../design/aides-css.js');
  const DU_LOT = ['client/carte/regles-animations.js', 'client/carte/animations.js', 'client/carte/animations.css'];
  const sans = (f) => retirerCommentairesJs(lire(f));
  assert.ok(!/\bdocument\b|\bwindow\b|\bDate\b|Math\.random|setTimeout/.test(sans('client/carte/regles-animations.js')));
  for (const f of DU_LOT) {
    const texte = lire(f);
    assert.ok(!/localStorage|sessionStorage|indexedDB/.test(texte), `${f} : stockage`);
    assert.ok(!/MON-|NIV-/.test(texte), `${f} : identifiant`);
  }
  for (const f of DU_LOT.filter((x) => x.endsWith('.js'))) {
    const js = sans(f);
    assert.ok(!/#[0-9a-fA-F]{3,8}['"]|rgba?\(|hsla?\(/.test(js), `${f} : couleur`);
    assert.ok(!/\b\d+\s*m?s['"`]/.test(js), `${f} : durée en dur`);
    assert.ok(!/font-size|fontSize/.test(js), `${f} : taille de texte`);
  }
  const css = retirerCommentairesCss(lire('client/carte/animations.css'));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css), 'couleur');
  assert.ok(!/[\d.]\s*m?s\b(?!\w)/.test(css.replace(/var\([^)]*\)/g, '')), 'durée');
  assert.ok(!/font-size/.test(css), 'taille de texte');
  // strokeDasharray : seulement les images de la strie et le contrôle de `trace`
  const tousLesJs = fichiersDe('client').filter((f) => f.endsWith('.js'));
  assert.deepEqual(tousLesJs.filter((f) => /strokeDasharray/.test(sans(f))).sort(), ['client/carte/regles-animations.js', 'client/design/regles-sequence.js']);
  // Annonces de fin de partie : sur la carte, seulement depuis regles-animations.js (le libellé « Boss réussi » de l'écran de fin, lot 208, n'est pas une annonce).
  for (const f of [...fichiersDe('client/carte'), ...fichiersDe('client/progression')].filter((x) => x.endsWith('.js') && x !== 'client/carte/regles-animations.js')) {
    assert.ok(!/Niveau réussi|Boss réussi/.test(lire(f)), `${f} : annonce de fin de partie`);
  }
  assert.ok(!/annoncer\([^)]*(Niveau réussi|Boss réussi)/.test(lire('client/jeu/fin/fin.js')));
  const demarrage = lire('client/demarrage.js');
  assert.match(demarrage, /DEMARRAGES_BRANCHES = \[[^\]]*, demarrerRevelation, demarrerAnimationsDeLaCarte(, demarrerVibration(, demarrerStyle(, demarrerSynchronisation(, demarrerEtatDeLInterne(, demarrerSignalement)?)?)?)?)?\];/);
  assert.match(demarrage, /import \{ demarrerAnimationsDeLaCarte \} from '\.\/carte\/animations\.js'/);
  const liens = [...lire('index.html').matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
  assert.equal(liens.at(-1), 'client/carte/animations.css');
  const coquille = lire('client/coquille/sw/regles-sw.js');
  for (const f of DU_LOT) assert.ok(coquille.includes(`'${f}'`), `${f} absent de FICHIERS_DE_LA_COQUILLE`);
  const client = Number(/VERSION_CLIENT = (\d+)/.exec(lire('client/version.js'))[1]);
  assert.equal(client, 97); // lot 316, validation à la suite d'une correction
  assert.equal(Number(/VERSION_DE_LA_COQUILLE = (\d+)/.exec(lire('sw.js'))[1]), client);
});
