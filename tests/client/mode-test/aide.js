// Aides des tests du lot 213 : paquet « admin » fictif écrit ici (lot-213.md § 8), parties jouées par le vrai moteur. Aucun contenu médical.
import { gelerEnProfondeur } from '../../../client/contenu/regles.js';
import { indexerPaquet } from '../../../client/jeu/moteur/lecture.js';
import { creerPartie, optionsDuNiveau, questionsARetester } from '../../../client/jeu/moteur/partie.js';
import { appliquerReponse, appliquerReTest } from '../../../client/jeu/moteur/conduite.js';
import { registreDesMecaniques } from '../../../client/jeu/ecran/mecaniques.js';
import { preparerNiveauPourLeJeu } from '../../../client/jeu/ecran/regles-ecran.js';
import { construireChemin, mondeDuNiveau } from '../../../client/progression/regles.js';
import { preparerPourLeChemin } from '../../../client/progression/suivi.js';
import { optionsDePartieDeTest } from '../../../client/mode-test/regles.js';
import '../../../client/jeu/swipe/swipe.js';
import '../../../client/jeu/qcu/qcu.js';
import '../../../client/jeu/qcm/qcm.js';
import '../../../client/jeu/tri/tri.js';

export const COMPTE = 'compte-A';

const REGLAGES_SWIPE = JSON.stringify({
  v: 1,
  correspondances: { 'Faits_fictifs:Colonne A': { 'Valeur A1': 'Réponse 1', 'Valeur A2': 'Réponse 1', 'Valeur A3': 'Réponse 2' } },
  swipe: { directions: [{ sens: 'gauche', reponse: 'Réponse 1', libelle: 'Réponse 1' }, { sens: 'droite', reponse: 'Réponse 2', libelle: 'Réponse 2' }] },
});

const monde = (ID, Ordre, Visible, etoiles, seuil, questions) => ({
  ID, Parcours: 'microbiologie', Ordre, Nom: `Monde fictif ${Ordre}`, Visible, Milieu: 'sang',
  'Étoiles pour le boss': etoiles, 'Seuil du boss': seuil, 'Questions du boss': questions,
});
const niveau = (ID, Monde, Ordre, Type) => ({
  ID, Monde, Ordre, Type, 'Mécanique': 'swipe', Titre: `Niveau fictif ${ID}`, Consigne: 'Consigne fictive', 'Simplifié': 'non', Certitude: 'non', 'Réglages': REGLAGES_SWIPE,
});
const question = (ID, Monde, fait, Statut) => ({
  ID, Monde, 'Mécanique': 'swipe', 'Énoncé': `Énoncé fictif ${ID}`, Fait: `Faits_fictifs:${fait}`, Champ: 'Colonne A',
  'Réponse propre': '', Leurres: '', Explication: '', 'Simplifiée': 'non', Statut,
});
let rang = 0;
const compo = (Niveau, ...ids) => ids.map((Question, i) => {
  rang += 1;
  return { ID: `CMP-${String(rang).padStart(6, '0')}`, Niveau, Question, Ordre: String(i + 1) };
});

// MON-01 visible, MON-02 invisible ; Q-000002 non validée ; Q-000004 sans correspondance (toujours écartée).
// NIV-0002 n'a aucune question jouable ; le boss NIV-0005 a une réserve d'une question pour trois demandées.
export function paquetAdminDeTest() {
  rang = 0;
  return {
    type: 'admin',
    versionContenu: 1,
    genereLe: '2026-12-11T00:00:00Z',
    mondes: [monde('MON-01', '1', 'oui', '3', '50', '3'), monde('MON-02', '2', 'non', '3', '50', '3')],
    niveaux: [
      niveau('NIV-0001', 'MON-01', '1', 'normal'),
      niveau('NIV-0002', 'MON-01', '2', 'normal'),
      niveau('NIV-0003', 'MON-01', '3', 'boss'),
      niveau('NIV-0004', 'MON-02', '1', 'normal'),
      niveau('NIV-0005', 'MON-02', '2', 'boss'),
    ],
    composition: [
      ...compo('NIV-0001', 'Q-000001', 'Q-000002', 'Q-000003'),
      ...compo('NIV-0002', 'Q-000004'),
      ...compo('NIV-0003', 'Q-000001', 'Q-000002', 'Q-000003'),
      ...compo('NIV-0004', 'Q-000001', 'Q-000002'),
      ...compo('NIV-0005', 'Q-000002'),
    ],
    questions: [
      question('Q-000001', 'MON-01', 'FF-01', 'Validé'),
      question('Q-000002', 'MON-01', 'FF-02', 'À valider'),
      question('Q-000003', 'MON-01', 'FF-03', 'Validé'),
      question('Q-000004', 'MON-01', 'FF-04', 'Validé'),
    ],
    faits: {
      Faits_fictifs: [
        { ID: 'FF-01', 'Libellé': 'Bactérie A', 'Colonne A': 'Valeur A1' },
        { ID: 'FF-02', 'Libellé': 'Bactérie B', 'Colonne A': 'Valeur A2' },
        { ID: 'FF-03', 'Libellé': 'Bactérie C', 'Colonne A': 'Valeur A3' },
        { ID: 'FF-04', 'Libellé': 'Bactérie D', 'Colonne A': 'Valeur A9' },
      ],
    },
    compositionPrevue: { 'NIV-0001': 3, 'NIV-0002': 1, 'NIV-0003': 3, 'NIV-0004': 2, 'NIV-0005': 1 },
    reglages: { 'etoiles.seuil_1': '60', 'etoiles.seuil_2': '80', 'etoiles.seuil_3': '100' },
    sources: [],
    etatDesQuestions: {
      'Q-000001': { servie: true, motifs: [] },
      'Q-000002': { servie: false, motifs: ['question_non_validee', 'monde_invisible'] },
      'Q-000003': { servie: true, motifs: [] },
      'Q-000004': { servie: true, motifs: [] },
    },
  };
}

export const indexAdminDeTest = () => indexerPaquet(gelerEnProfondeur(paquetAdminDeTest()));
export const registre = () => registreDesMecaniques();
export const preparer = (index) => (id) => preparerPourLeChemin(index, id, registre());
export const cheminDeTest = (index = indexAdminDeTest()) => construireChemin(index, preparer(index));

// Suite pseudo-aléatoire fixe (rang k → k/10 modulo 1).
export function suite(depart = 0) {
  let k = depart;
  return () => { k += 1; return (k % 10) / 10; };
}

// Partie du mode test, créée comme le fait le lancement en mode test.
export function partieDeTest(index, idNiveau, { aleatoire = suite(), idPartie = 'ptestaaaaa' } = {}) {
  const prep = preparerNiveauPourLeJeu(index, idNiveau, registre());
  const options = optionsDePartieDeTest(mondeDuNiveau(cheminDeTest(index), idNiveau), idNiveau, optionsDuNiveau(index, idPartie), aleatoire);
  return creerPartie(prep.niveauPrepare, options);
}

// Partie normale (lot 208, hors boss), pour comparer.
export function partieNormale(index, idNiveau, idPartie = 'pnormaleaa') {
  const prep = preparerNiveauPourLeJeu(index, idNiveau, registre());
  return creerPartie(prep.niveauPrepare, optionsDuNiveau(index, idPartie));
}

const saisie = (reponse) => ({ reponse, temps: 1000, reponsesProposees: 2 });
const juste = (q) => q.attendu[0];
const fausse = (q) => (q.attendu[0] === 'Réponse 1' ? 'Réponse 2' : 'Réponse 1');

// Joue la partie jusqu'au bout : réponses fausses aux rangs `fautes`, puis re-test juste de ce qui peut l'être.
export function jouer(etat, emetteur, { fautes = [], reTest = true } = {}) {
  let e = etat;
  let fin = null;
  while (e.reponses.length < e.questions.length) {
    const q = e.questions[e.reponses.length];
    const r = appliquerReponse(e, saisie(fautes.includes(e.reponses.length) ? fausse(q) : juste(q)), emetteur);
    e = r.etat;
    if (r.fin) fin = r.fin;
  }
  if (reTest) {
    for (const id of questionsARetester(e)) {
      const q = e.questions.find((x) => x.id === id);
      e = appliquerReTest(e, id, saisie(juste(q)), emetteur).etat;
    }
  }
  return { etat: e, fin };
}

// Répond à `n` questions sans finir.
export function repondreA(etat, n, emetteur) {
  let e = etat;
  for (let i = 0; i < n; i++) e = appliquerReponse(e, saisie(juste(e.questions[e.reponses.length])), emetteur).etat;
  return e;
}

export const attendre = () => new Promise((resolve) => setImmediate(resolve));
