// Tests du second contrôle du paquet « internes » (lot-306.md § 8.3, tests 22 à 25 et 44).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chargerServeur } from './charger-serveur.js';

const serveur = chargerServeur();
const { construirePaquet, controlerPaquetInternes, contenuFictifDEssai } = serveur;

const GENERE_LE = '2027-01-12T14:03:22.000Z';
const contenu = contenuFictifDEssai();
// Copie profonde : chaque test altère son propre paquet.
const paquet = () => JSON.parse(JSON.stringify(construirePaquet(contenu, 'internes', 37, GENERE_LE)));
const regles = (defauts) => defauts.map((d) => d.regle);

test('22. le paquet « internes » du contenu fictif n\'a aucun défaut', () => {
  assert.deepEqual(controlerPaquetInternes(paquet(), contenu), []);
});

test('23. chaque règle du § 6.6 signale une altération faite à la main', () => {
  const cas = [
    ['type', (p) => { p.type = 'admin'; }],
    ['colonne_reservee', (p) => { p.questions[0]['Validé par'] = 'x'; }],
    ['valeur_non_texte', (p) => { p.questions[0].Monde = 5; }],
    ['monde', (p) => { p.mondes.push({ ID: 'MON-02', Visible: 'non' }); }],
    ['niveau', (p) => { p.niveaux.push({ ID: 'NIV-0003', Monde: 'MON-01', Type: 'test' }); }],
    ['question', (p) => { p.questions.push({ ID: 'Q-000002', Monde: 'MON-01', Fait: 'Faits_fictifs:FF-01', Champ: 'Colonne A' }); }],
    ['composition', (p) => { p.composition.push({ ID: 'CMP-000005', Niveau: 'NIV-0001', Question: 'Q-000009' }); }],
    ['fait', (p) => { p.faits.Faits_fictifs.push({ ID: 'FF-04' }); }],
    ['champ_non_valide', (p) => { p.faits.Faits_fictifs.find((l) => l.ID === 'FF-02')['Colonne B'] = 'Valeur B2'; }],
    ['valeur_modifiee', (p) => { p.faits.Faits_fictifs.find((l) => l.ID === 'FF-01')['Colonne A'] = 'Autre'; }],
    ['question_sans_fait', (p) => { p.faits.Faits_fictifs = p.faits.Faits_fictifs.filter((l) => l.ID !== 'FF-02'); }],
  ];
  for (const [regle, alterer] of cas) {
    const p = paquet();
    alterer(p);
    assert.ok(regles(controlerPaquetInternes(p, contenu)).includes(regle), regle);
  }
});

test('24. aucun défaut ne contient une valeur du contenu', () => {
  const p = paquet();
  p.type = 'admin';
  p.questions[0]['Validé par'] = 'x';
  p.faits.Faits_fictifs.find((l) => l.ID === 'FF-02')['Colonne B'] = 'Valeur B2';
  p.faits.Faits_fictifs.find((l) => l.ID === 'FF-01')['Colonne A'] = 'Autre';
  p.reglages['reglage.fictif'] = 'Changé';
  const texte = JSON.stringify(controlerPaquetInternes(p, contenu));
  assert.ok(texte.length > 10);
  assert.ok(!/Valeur|Bactérie|Changé|Autre/.test(texte), texte);
});

test('25. paquets-controle.js ne contient le nom d\'aucune fonction de paquets-filtre.js', () => {
  const dossier = fileURLToPath(new URL('../../serveur/logique/', import.meta.url));
  const filtre = readFileSync(dossier + 'paquets-filtre.js', 'utf8');
  const controle = readFileSync(dossier + 'paquets-controle.js', 'utf8');
  const noms = [...filtre.matchAll(/^function (\w+)/gm)].map((m) => m[1]);
  assert.ok(noms.length > 10);
  for (const nom of noms) assert.ok(!new RegExp('\\b' + nom + '\\b').test(controle), nom);
});

test('44. règle reglage : altérations de la section reglages', () => {
  const cas = [
    [(p) => { delete p.reglages; }, ''],
    [(p) => { p.reglages = []; }, ''],
    [(p) => { p.reglages['reglage.inconnu'] = 'x'; }, 'reglage.inconnu'],
    [(p) => { p.reglages['reglage.fictif'] = 'Autre'; }, 'reglage.fictif'],
    [(p) => { delete p.reglages['etoiles.seuil_1']; }, 'etoiles.seuil_1'],
  ];
  for (const [alterer, id] of cas) {
    const p = paquet();
    alterer(p);
    const defauts = controlerPaquetInternes(p, contenu);
    const defaut = defauts.find((d) => d.regle === 'reglage');
    assert.ok(defaut, id);
    assert.equal(defaut.onglet, 'Reglages');
    assert.equal(defaut.id, id);
    assert.ok(!JSON.stringify(defauts).includes('Valeur fictive'));
  }
  const p = paquet();
  p.reglages['reglage.fictif'] = 12;
  const defauts = controlerPaquetInternes(p, contenu);
  assert.ok(regles(defauts).includes('valeur_non_texte'));
  assert.ok(!JSON.stringify(defauts).includes('Valeur fictive'));
});
