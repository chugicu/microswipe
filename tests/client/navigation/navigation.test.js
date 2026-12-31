// Tests 7 à 13 du lot 106 : onglets, Retour entre onglets, titre de la barre, lignes de Profil, invitation, icônes, structure, animations en JavaScript.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ONGLETS_DE_BASE, ONGLET_D_ACCUEIL, TEXTES_ECRANS_VIDES, listeDesOnglets, effetDuChangementDOnglet, titreDeLaBarre, ordonnerLignes, ligneDInstallation,
} from '../../../client/navigation/regles.js';
import { contenuDeLInvitation, TEXTES_ETAPES_IPHONE } from '../../../client/design/invitation.js';
import { ICONES } from '../../../client/design/icones.js';
import { TEXTES_INSTALLATION } from '../../../client/coquille/regles.js';
import { lire, fichiersDe, retirerCommentairesJs, retirerCommentairesCss } from '../design/aides-css.js';

test('7. onglets', () => {
  assert.deepEqual(ONGLETS_DE_BASE.map((o) => [o.id, o.libelle, o.icone]), [
    ['carte', 'Carte', 'carte'], ['modes', 'Modes', 'modes'], ['collection', 'Collection', 'collection'], ['profil', 'Profil', 'profil'],
  ]);
  assert.ok(Object.isFrozen(ONGLETS_DE_BASE));
  assert.equal(ONGLET_D_ACCUEIL, 'carte');
  const liste = listeDesOnglets([{ id: 'admin', libelle: 'Admin', icone: 'carte' }]);
  assert.equal(liste.length, 5);
  assert.equal(liste.at(-1).id, 'admin');
  assert.throws(() => listeDesOnglets([{ id: 'profil', libelle: 'X', icone: 'carte' }]), { code: 'onglet_en_double' });
  assert.throws(() => listeDesOnglets([{ id: 'a' }, { id: 'a' }]), { code: 'onglet_en_double' });
});

test('8. effetDuChangementDOnglet et titreDeLaBarre', () => {
  assert.equal(effetDuChangementDOnglet('carte', 'profil'), 'empiler');
  assert.equal(effetDuChangementDOnglet('profil', 'carte'), 'retirer');
  assert.equal(effetDuChangementDOnglet('modes', 'profil'), 'rien');
  assert.equal(effetDuChangementDOnglet('carte', 'carte'), 'rien');
  const [carte, , , profil] = ONGLETS_DE_BASE;
  assert.deepEqual({ ...titreDeLaBarre(carte, 'Monde 2 · Essai') }, { surtitre: 'Carte', titre: 'Monde 2 · Essai' });
  assert.deepEqual({ ...titreDeLaBarre(carte, null) }, { surtitre: 'MicroSwipe', titre: 'Carte' });
  assert.deepEqual({ ...titreDeLaBarre(carte, '  ') }, { surtitre: 'MicroSwipe', titre: 'Carte' });
  assert.deepEqual({ ...titreDeLaBarre(profil, 'Monde 2') }, { surtitre: 'MicroSwipe', titre: 'Profil' });
});

test('9. lignes de Profil', () => {
  const l = (id, ordre) => ({ id, ordre, lire: () => null });
  assert.deepEqual(ordonnerLignes([l('c', 30), l('b', 10), l('a', 10), l('d', 20)]).map((x) => x.id), ['a', 'b', 'd', 'c']);
  assert.throws(() => ordonnerLignes([l('a', 10), l('a', 20)]), { code: 'ligne_en_double' });
  for (const moyen of ['bouton', 'consignes']) {
    assert.deepEqual({ ...ligneDInstallation({ installee: false, moyen }) }, { icone: 'installer', texte: TEXTES_INSTALLATION.ligneProfil });
  }
  assert.equal(TEXTES_INSTALLATION.ligneProfil, "Installer l'appli sur l'écran d'accueil");
  assert.equal(ligneDInstallation({ installee: true, moyen: 'bouton' }), null);
  assert.equal(ligneDInstallation({ installee: false, moyen: 'aucun' }), null);
});

test('10. invitation et textes', () => {
  const b = contenuDeLInvitation('bouton');
  assert.deepEqual({ ...b }, {
    titre: TEXTES_INSTALLATION.titre, texte: TEXTES_INSTALLATION.texte, bouton: TEXTES_INSTALLATION.boutonInstaller, etapes: null, consignes: null, plusTard: TEXTES_INSTALLATION.boutonPlusTard,
  });
  const c = contenuDeLInvitation('consignes');
  assert.deepEqual({ ...c, etapes: [...c.etapes] }, {
    titre: TEXTES_INSTALLATION.titre, texte: TEXTES_INSTALLATION.texte, bouton: null, etapes: ['Partager', "Sur l'écran d'accueil"], consignes: TEXTES_INSTALLATION.consignesIphone, plusTard: TEXTES_INSTALLATION.boutonPlusTard,
  });
  assert.ok(Object.isFrozen(b) && Object.isFrozen(c) && Object.isFrozen(c.etapes));
  for (const moyen of ['aucun', undefined]) assert.throws(() => contenuDeLInvitation(moyen), { code: 'invitation_sans_moyen' });
  assert.deepEqual({ ...TEXTES_ETAPES_IPHONE }, { partager: 'Partager', ecranDAccueil: "Sur l'écran d'accueil" });
  assert.deepEqual({ ...TEXTES_ECRANS_VIDES }, { modes: 'Les modes de jeu arrivent bientôt.', collection: 'Ta collection se remplira au fil des niveaux.' });
  assert.ok(Object.isFrozen(TEXTES_ETAPES_IPHONE) && Object.isFrozen(TEXTES_ECRANS_VIDES));
});

test('11. icônes : les tracés de la spec', () => {
  const spec = lire('docs/specs/lot-106.md');
  const section = spec.slice(spec.indexOf('### 6.13 Icônes'), spec.indexOf("L'icône d'Admin n'existe pas"));
  const attendu = {};
  for (const ligne of section.split('\n')) {
    if (!ligne.startsWith('| `')) continue;
    const cellules = ligne.trim().slice(1, -1).split('|').map((c) => c.trim());
    attendu[/`([a-z-]+)`/.exec(cellules[0])[1]] = cellules[1].replace(/^`|`$/g, '');
  }
  // Lot 202 : les trois icônes de son § 6.10 sont lues à la suite (quinze icônes en tout).
  const spec202 = lire('docs/specs/lot-202.md');
  const section202 = spec202.slice(spec202.indexOf('### 6.10 Icônes ajoutées'), spec202.indexOf('Tracés de la toile. Le lot 203'));
  for (const ligne of section202.split('\n')) {
    if (!ligne.startsWith('| `')) continue;
    const cellules = ligne.trim().slice(1, -1).split('|').map((c) => c.trim());
    attendu[/`([a-z-]+)`/.exec(cellules[0])[1]] = cellules[1].replace(/^`|`$/g, '');
  }
  // Lot 203 : les trois icônes de son § 6.10 (dix-huit icônes en tout).
  const spec203 = lire('docs/specs/lot-203.md');
  const section203 = spec203.slice(spec203.indexOf('### 6.10 Icônes ajoutées'), spec203.indexOf('### 6.11'));
  for (const ligne of section203.split('\n')) {
    if (!ligne.startsWith('| `')) continue;
    const cellules = ligne.trim().slice(1, -1).split('|').map((c) => c.trim());
    attendu[/`([a-z-]+)`/.exec(cellules[0])[1]] = cellules[1].replace(/^`|`$/g, '');
  }
  // Lot 215 : l'icône de son § 6.1 (dix-neuf icônes en tout).
  const spec215 = lire('docs/specs/lot-215.md');
  const section215 = spec215.slice(spec215.indexOf('**Icône**'), spec215.indexOf('### 6.2 Textes'));
  for (const ligne of section215.split('\n')) {
    if (!ligne.startsWith('| `')) continue;
    const cellules = ligne.trim().slice(1, -1).split('|').map((c) => c.trim());
    attendu[/`([a-z-]+)`/.exec(cellules[0])[1]] = cellules[1].replace(/^`|`$/g, '');
  }
  // Lot 303 : l'icône de son § 6.1 (vingt icônes en tout).
  const spec303 = lire('docs/specs/lot-303.md');
  const section303 = spec303.slice(spec303.indexOf('Icône (même style'), spec303.indexOf('### 6.2 Textes'));
  for (const ligne of section303.split('\n')) {
    if (!ligne.startsWith('| `')) continue;
    const cellules = ligne.trim().slice(1, -1).split('|').map((c) => c.trim());
    attendu[/`([a-z-]+)`/.exec(cellules[0])[1]] = cellules[1].replace(/^`|`$/g, '');
  }
  // Lot 216 : l'icône de son § 6.1 (vingt et une icônes en tout).
  const spec216 = lire('docs/specs/lot-216.md');
  const section216 = spec216.slice(spec216.indexOf('**Icône**'), spec216.indexOf('### 6.2 Textes'));
  for (const ligne of section216.split('\n')) {
    if (!ligne.startsWith('| `')) continue;
    const cellules = ligne.trim().slice(1, -1).split('|').map((c) => c.trim());
    attendu[/`([a-z-]+)`/.exec(cellules[0])[1]] = cellules[1].replace(/^`|`$/g, '');
  }
  // Lot 312 : les deux icônes de son § 6.1 (vingt-trois icônes en tout).
  const spec312 = lire('docs/specs/lot-312.md');
  const section312 = spec312.slice(spec312.indexOf('### 6.1 Icônes'), spec312.indexOf('### 6.2 Textes'));
  for (const ligne of section312.split('\n')) {
    if (!ligne.startsWith('| `')) continue;
    const cellules = ligne.trim().slice(1, -1).split('|').map((c) => c.trim());
    attendu[/`([a-z-]+)`/.exec(cellules[0])[1]] = cellules[1].replace(/^`|`$/g, '');
  }
  // Lot 713 : les deux icônes de son § 6.1 (vingt-cinq icônes en tout).
  const spec713 = lire('docs/specs/lot-713.md');
  const section713 = spec713.slice(spec713.indexOf('### 6.1 Icônes'), spec713.indexOf('### 6.2 Textes'));
  for (const ligne of section713.split('\n')) {
    if (!ligne.startsWith('| `')) continue;
    const cellules = ligne.trim().slice(1, -1).split('|').map((c) => c.trim());
    attendu[/`([a-z-]+)`/.exec(cellules[0])[1]] = cellules[1].replace(/^`|`$/g, '');
  }
  assert.equal(Object.keys(attendu).length, 25);
  assert.deepEqual(Object.keys(ICONES).sort(), Object.keys(attendu).sort());
  for (const [nom, trace] of Object.entries(attendu)) assert.equal(ICONES[nom], trace, nom);
  for (const trace of Object.values(ICONES)) assert.ok(!/fill="#|stroke="#/.test(trace));
  assert.ok(Object.isFrozen(ICONES));
});

const FICHIERS_DU_LOT = [
  'client/design/ressort.js', 'client/design/mouvement.js', 'client/design/regles-sequence.js', 'client/design/sequence.js',
  'client/design/regles-fiche.js', 'client/design/fiche.js', 'client/design/dialogue.js', 'client/design/retour.js',
  'client/design/icones.js', 'client/design/lame.js', 'client/design/invitation.js', 'client/design/ecran-vide.js',
  ...fichiersDe('client/navigation'), ...fichiersDe('client/ecrans'),
];

test('12. structure', () => {
  const js = fichiersDe('client').filter((f) => f.endsWith('.js'));
  for (const f of js) {
    const avecHistory = /\bhistory\b/.test(retirerCommentairesJs(lire(f)));
    assert.equal(avecHistory, f === 'client/design/retour.js', `history dans ${f}`);
  }
  for (const f of FICHIERS_DU_LOT) assert.ok(!/localStorage|sessionStorage/.test(lire(f)), f);
  const index = lire('index.html');
  const coquille = index.indexOf('href="client/coquille/coquille.css"');
  const navigation = index.indexOf('href="client/navigation/navigation.css"');
  assert.ok(coquille > 0 && navigation > coquille, 'navigation.css après coquille.css');
  const demarrage = retirerCommentairesJs(lire('client/demarrage.js'));
  assert.ok(!demarrage.includes('afficherLaCoquilleVide'));
  assert.match(demarrage, /afficherLaNavigation\(/);
  assert.ok(!retirerCommentairesCss(lire('client/coquille/coquille.css')).includes('.logo-discret'));
});

// Lu dans le texte : chaque objet d'images clés passé à .animate( et chaque affectation style.
// etoiles.js (lot 105) pose des couleurs fixes par style. (fill, stroke) : ce n'est pas une animation, il est hors du lot.
const HORS_DU_TEST_13 = ['client/design/etoiles.js'];

// Texte équilibré qui commence à `debut` (un crochet ouvrant) ; les chaînes ne contiennent pas de crochet.
function bloc(texte, debut) {
  let profondeur = 0;
  for (let i = debut; i < texte.length; i += 1) {
    if ('[({'.includes(texte[i])) profondeur += 1;
    else if (')]}'.includes(texte[i])) {
      profondeur -= 1;
      if (profondeur === 0) return texte.slice(debut, i + 1);
    }
  }
  throw new Error('bloc non fermé');
}

// Les images clés de chaque .animate( : le tableau écrit sur place, ou chaque tableau affecté à la variable passée (`images = [`, `etape.images`).
function imagesCles(texte) {
  const resultat = [];
  for (const m of texte.matchAll(/\.animate\(\s*/g)) {
    const debut = m.index + m[0].length;
    if (texte[debut] === '[') {
      resultat.push(bloc(texte, debut));
      continue;
    }
    const nom = /^[\w.]+/.exec(texte.slice(debut))[0].split('.').at(-1);
    let trouve = false;
    for (const a of texte.matchAll(new RegExp(`\\b${nom}\\s*[=:]\\s*\\[`, 'g'))) {
      resultat.push(bloc(texte, a.index + a[0].length - 1));
      trouve = true;
    }
    // Les images d'une séquence viennent de l'appelant : preparerSequence les contrôle (test 5).
    if (!trouve && nom !== 'images') throw new Error(`images clés introuvables : ${nom}`);
  }
  return resultat;
}

test('13. animations en JavaScript : transform et opacity seulement', () => {
  const fichiers = [...fichiersDe('client/design'), ...fichiersDe('client/navigation')]
    .filter((f) => f.endsWith('.js') && !HORS_DU_TEST_13.includes(f));
  for (const f of fichiers) {
    const texte = retirerCommentairesJs(lire(f));
    for (const images of imagesCles(texte)) {
      for (const cle of images.matchAll(/([A-Za-z]+)\s*:/g)) {
        assert.ok(['transform', 'opacity', 'offset', 'easing'].includes(cle[1]), `${f} : ${cle[1]} animé`);
      }
    }
    for (const m of texte.matchAll(/\bstyle\.([A-Za-z]+)/g)) {
      assert.ok(['transform', 'opacity', 'setProperty', 'pointerEvents'].includes(m[1]), `${f} : style.${m[1]}`);
    }
    for (const m of texte.matchAll(/style\.setProperty\(\s*['`"]([^'`"]*)/g)) assert.ok(m[1].startsWith('--'), `${f} : ${m[1]}`);
  }
});
