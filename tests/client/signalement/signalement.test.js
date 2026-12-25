// Tests 22 à 25 du lot 311 : le lien, l'envoi et la pause avec des doublures ; structure du lot.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { FICHIERS_DE_LA_COQUILLE } from '../../../client/coquille/sw/regles-sw.js';
import { creerRegistreDesSignales, TEXTES_DU_SIGNALEMENT as T } from '../../../client/signalement/regles.js';
import { VERSION_CLIENT } from '../../../client/version.js';
import { fichiersDe, lire, retirerCommentairesJs } from '../design/aides-css.js';

class Element {
  constructor() { Object.assign(this, { attributs: {}, ecouteurs: {}, disabled: false, textContent: '', isConnected: true }); }
  setAttribute(nom, valeur) { this.attributs[nom] = valeur; }
  removeAttribute(nom) { delete this.attributs[nom]; }
  addEventListener(nom, fn) { this.ecouteurs[nom] = fn; }
  focus() {}
  toucher() { this.ecouteurs.click?.(); }
}
globalThis.document = { getElementById: () => null, addEventListener() {}, createElement: () => new Element() };
const { creerSignalement, demarrerSignalement } = await import('../../../client/signalement/signalement.js');

const etat = (partie = 'p1', modeTest = false) => ({ partie, modeTest, niveau: 'NIV-0001', questions: [{ id: 'Q-000001', mecanique: 'qcu' }, { id: 'Q-000002', mecanique: 'qcu' }] });
const INDEX = { niveauxParId: new Map() };

let m;
beforeEach(() => {
  m = { enFile: [], envois: 0, annonces: [], fiches: [], formulaires: [], pauses: [], origine: 'serveur', compte: 'compte-A' };
  m.signalement = creerSignalement({
    registre: creerRegistreDesSignales(),
    synchroniseur: {
      // Ni l'un ni l'autre ne se résout jamais : rien ne doit les attendre.
      mettreSignalementEnFile: (s) => { m.enFile.push(s); return new Promise(() => {}); },
      synchroniser: () => { m.envois += 1; return new Promise(() => {}); },
    },
    origineDuContenu: () => m.origine,
    compteCourant: () => m.compte,
    annoncer: (t) => m.annonces.push(t),
    creerFormulaire: (options) => { const f = { ...options, element: new Element(), focaliser() {} }; m.formulaires.push(f); return f; },
    ouvrirFiche: ({ libelle, surFermeture }) => { const f = { libelle, fermer: () => surFermeture() }; m.fiches.push(f); return f; },
  });
});
const lien = ({ question = 0, partie = 'p1', modeTest = false } = {}) => {
  const e = etat(partie, modeTest);
  return m.signalement.lienPour({
    question: e.questions[question], ligne: { 'Énoncé': 'Énoncé fictif' }, index: INDEX, contexte: {}, etat: e,
    pause: { suspendre: () => m.pauses.push('suspendre'), reprendre: () => m.pauses.push('reprendre') },
  });
};

test('22. Envoyer : file, envoi non attendu, annonce, « Signalé » pour la partie', () => {
  const l = lien();
  assert.deepEqual([l.textContent, l.attributs['aria-label'], 'data-hors-appui' in l.attributs], [T.lien, T.lienLecteur, true]);
  l.toucher();
  assert.deepEqual([m.fiches[0].libelle, m.formulaires[0].titreQuestion], [T.titre, 'Énoncé fictif']);
  m.formulaires[0].surEnvoyer({ message: 'Message A', reponseProposee: '' });
  assert.deepEqual(m.enFile, [{ question: 'Q-000001', message: 'Message A', reponseProposee: '' }]);
  assert.deepEqual([m.envois, m.annonces, l.textContent, l.disabled], [1, [T.merci], T.signale, true]);
  l.toucher();
  assert.equal(m.fiches.length, 1);
  assert.deepEqual([lien().textContent, lien({ question: 1 }).textContent, lien({ partie: 'p2' }).textContent], [T.signale, T.lien, T.lien]);
});

test('22 bis. envoi en échec : un code dans la console, jamais le texte', async (t) => {
  const ecrites = [];
  t.mock.method(console, 'error', (...a) => ecrites.push(a.join(' ')));
  const s = creerSignalement({
    synchroniseur: { mettreSignalementEnFile: async ({ message }) => { throw new Error(message); }, synchroniser: () => { throw new Error('panne'); } },
    registre: creerRegistreDesSignales(), origineDuContenu: () => 'serveur', compteCourant: () => 'compte-A', annoncer: (x) => m.annonces.push(x),
    creerFormulaire: (o) => { m.formulaires.push(o); return { element: new Element(), focaliser() {} }; }, ouvrirFiche: () => ({ fermer() {} }),
  });
  s.lienPour({ question: { id: 'Q-000001' }, ligne: { 'Énoncé': 'E' }, index: INDEX, contexte: {}, etat: etat(), pause: { suspendre() {}, reprendre() {} } }).toucher();
  m.formulaires[0].surEnvoyer({ message: 'Message secret', reponseProposee: '' });
  await new Promise((r) => setImmediate(r));
  assert.equal(m.annonces.length, 1);
  assert.ok(ecrites.length === 2 && ecrites.every((x) => !x.includes('secret')), ecrites.join());
});

test('23. pause : une suspension, une seule reprise, quelle que soit la fermeture', () => {
  const fermetures = [
    (f) => f.surEnvoyer({ message: 'Message A', reponseProposee: '' }),
    (f) => f.surAnnuler(),
    (_, fiche) => fiche.fermer(),
  ];
  fermetures.forEach((fermer, i) => {
    m.pauses.length = 0;
    lien({ partie: `p${i}` }).toucher();
    assert.deepEqual(m.pauses, ['suspendre']);
    fermer(m.formulaires.at(-1), m.fiches.at(-1));
    m.fiches.at(-1).fermer();
    assert.deepEqual(m.pauses, ['suspendre', 'reprendre']);
  });
});

test('24. aucun lien en mode test, en jeu fictif ou sans compte ; revue : même lien, même registre', () => {
  const revue = (e = etat(), deplier = () => () => {}) => m.signalement.lienDeLaRevue({ entree: { idQuestion: 'Q-000001', titre: 'Titre fictif' }, etat: e, index: INDEX, contexte: {}, deplier });
  assert.deepEqual([lien({ modeTest: true }), revue(etat('p1', true))], [null, null]);
  m.origine = 'fictif';
  assert.deepEqual([lien(), revue()], [null, null]);
  m.origine = 'serveur';
  m.compte = null;
  assert.deepEqual([lien(), revue()], [null, null]);
  m.compte = 'compte-A';
  let replis = 0;
  const l = revue(etat(), () => () => { replis += 1; });
  l.toucher();
  assert.equal(m.formulaires[0].titreQuestion, 'Titre fictif');
  m.formulaires[0].surEnvoyer({ message: 'Message A', reponseProposee: '' });
  assert.deepEqual([replis, m.fiches.length, m.pauses.length, l.textContent, m.enFile.length], [1, 0, 0, T.signale, 1]);
  assert.equal(lien().textContent, T.signale);
  // En jeu fictif, demarrerSynchronisation() rend null.
  assert.doesNotThrow(() => demarrerSignalement({ synchroniseur: null }).arreter());
});

test('25. structure du lot 311', () => {
  assert.ok(!/\bdocument\b|\bwindow\b|\bnavigator\b|\bDate\b|\blocalStorage\b/.test(retirerCommentairesJs(lire('client/signalement/regles.js'))));
  const pures = retirerCommentairesJs(lire('serveur/logique/signalements.js'));
  assert.ok(!/SpreadsheetApp|DriveApp|PropertiesService|CacheService|LockService|UrlFetchApp|ScriptApp|\bnew Date\b|\bDate\.|Math\.random/.test(pures));
  const serveur = fichiersDe('serveur').filter((f) => f.endsWith('.js'));
  for (const f of serveur) if (f !== 'serveur/stockage.js') assert.ok(!/SpreadsheetApp|DriveApp|PropertiesService/.test(retirerCommentairesJs(lire(f))), f);
  for (const nom of ['formaterIdentifiant', 'prochainNumero', 'protegerTexte', 'protegerTexteDuJournal', 'EN_TETE_SIGNALEMENTS']) {
    const declarations = serveur.flatMap((f) => [...lire(f).matchAll(new RegExp(`^\\s*(?:function|const|let|var)\\s+${nom}\\b`, 'gm'))]);
    assert.equal(declarations.length, 1, nom);
  }
  // Les textes de l'interne passent par la protection des quatre caractères (correction 3 de l'auteur).
  assert.ok(/protegerTexteDuJournal\(/.test(pures) && !/protegerTexte\(/.test(pures));
  const fichiers = fichiersDe('client/signalement');
  assert.equal(fichiers.length, 4);
  for (const f of fichiers) assert.ok(FICHIERS_DE_LA_COQUILLE.includes(f), f);
  assert.equal(Number(/VERSION_DE_LA_COQUILLE = (\d+)/.exec(lire('sw.js'))[1]), VERSION_CLIENT);
  assert.match(lire('client/demarrage.js'), /, demarrerSignalement\];/);
  assert.ok(lire('index.html').includes('href="client/signalement/signalement.css"'));
  for (const f of ['serveur/logique/signalements.js', 'serveur/signalements.js']) {
    const code = retirerCommentairesJs(lire(f));
    assert.ok(!/Historique|contenu\.version|ecrireLigne|ecrireCellules|'Reglages'/.test(code), f);
  }
  for (const f of fichiers) assert.ok(!/localStorage|sessionStorage|fetch\(/.test(lire(f)), f);
});
