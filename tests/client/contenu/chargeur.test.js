// Tests 6 à 19 et 24 du lot 107 (le 17 est retiré par le lot 307) et tests 8 à 14 du lot 307 : le chargeur de contenu, sur la base en mémoire du lot 104 et une source doublée.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerChargeurDeContenu } from '../../../client/contenu/chargeur.js';
import { creerEnregistrement } from '../../../client/contenu/regles.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { chargerServeur } from '../../serveur/charger-serveur.js';
import { demarrerIndexEnCours, indexEnCours, reinitialiserLIndexPourLesTests } from '../../../client/contenu/index-en-cours.js';
import { MIGRATIONS } from '../../../client/stockage/migrations.js';
import { creerBaseEnMemoire } from '../stockage/base-memoire.js';
import { MIGRATIONS_D_ESSAI } from '../stockage/scenarios.js';

const MAINTENANT = () => '2026-11-24T08:00:00.000Z';
const CTX = { origine: 'serveur', compte: 'compte-A' };

function paquetDeVersion(version) {
  const paquet = paquetInternesFictif();
  paquet.versionContenu = version;
  return paquet;
}

// Source doublée : rend un paquet de la version voulue, ou à jour si la version locale est la même.
function creerSource(versionServeur = 1, surAppel = () => {}) {
  const appels = [];
  const source = async (type, versionLocale) => {
    appels.push({ type, versionLocale });
    surAppel();
    if (versionLocale === versionServeur) return { ok: true, aJour: true, versionContenu: versionServeur };
    return { ok: true, aJour: false, versionContenu: versionServeur, paquet: paquetDeVersion(versionServeur) };
  };
  return { source, appels };
}

function chargeurSur(base, source, extra = {}) {
  return creerChargeurDeContenu({ obtenirBase: async () => base, source, maintenant: MAINTENANT, origine: 'serveur', compteCourant: () => 'compte-A', ...extra });
}

function compter(chargeur, nom = 'contenu-change') {
  const vus = [];
  chargeur.evenements.addEventListener(nom, (e) => vus.push(e.detail));
  return vus;
}

// Doublure de console.error : rend les messages écrits.
function espionnerConsole(t) {
  const messages = [];
  t.mock.method(console, 'error', (...args) => messages.push(args.join(' ')));
  return messages;
}

test('6. première ouverture', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const { source } = creerSource(1);
  const chargeur = chargeurSur(base, source);
  const changements = compter(chargeur);
  await chargeur.pret;
  assert.equal(chargeur.lirePaquet(), null);
  assert.equal(chargeur.versionContenuLocale(), null);
  const resultat = await chargeur.charger();
  assert.deepEqual(resultat, { resultat: 'remplace', motif: 'nouvelle_version' });
  const enregistrement = await base.lire('contenu', 'internes');
  assert.equal(enregistrement.versionContenu, 1);
  assert.equal(enregistrement.recuLe, MAINTENANT());
  assert.deepEqual(chargeur.lirePaquet(), paquetDeVersion(1));
  assert.deepEqual(changements, [{ type: 'internes', versionContenu: 1 }]);
  assert.deepEqual(chargeur.etat(), { present: true, versionContenu: 1, range: true, dernierResultat: resultat });
});

test('7. ouverture suivante', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  await chargeurSur(base, creerSource(1).source).charger();
  let changementsAvantSource = null;
  let chargeur;
  const { source, appels } = creerSource(1, () => {
    changementsAvantSource = changements.length;
  });
  chargeur = chargeurSur(base, source);
  const changements = compter(chargeur);
  await chargeur.pret;
  assert.deepEqual(chargeur.lirePaquet(), paquetDeVersion(1));
  assert.equal(appels.length, 0);
  assert.equal(changements.length, 1);
  let ecritures = 0;
  const ecrireOrigine = base.ecrire.bind(base);
  base.ecrire = (...args) => {
    ecritures += 1;
    return ecrireOrigine(...args);
  };
  const resultat = await chargeur.charger();
  assert.equal(resultat.resultat, 'a_jour');
  assert.equal(changementsAvantSource, 1, 'contenu-change émis avant tout appel à la source');
  assert.deepEqual(appels, [{ type: 'internes', versionLocale: 1 }]);
  assert.equal(ecritures, 0);
});

test('8. nouvelle version', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  await chargeurSur(base, creerSource(1).source).charger();
  const chargeur = chargeurSur(base, creerSource(2).source);
  await chargeur.pret;
  assert.equal((await chargeur.charger()).resultat, 'remplace');
  assert.equal((await base.lire('contenu', 'internes')).versionContenu, 2);
  assert.equal(chargeur.versionContenuLocale(), 2);
});

test('9. version plus petite', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  await chargeurSur(base, creerSource(2).source).charger();
  const chargeur = chargeurSur(base, creerSource(1).source);
  assert.equal((await chargeur.charger()).resultat, 'remplace');
  assert.equal((await base.lire('contenu', 'internes')).versionContenu, 1);
  assert.equal(chargeur.versionContenuLocale(), 1);
});

async function chargeurAvecPaquet1(source) {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  await chargeurSur(base, creerSource(1).source).charger();
  const chargeur = chargeurSur(base, source);
  await chargeur.pret;
  return { base, chargeur };
}

test('10. source en échec', async () => {
  const { base, chargeur } = await chargeurAvecPaquet1(async () => {
    throw new Error('réseau');
  });
  const changements = compter(chargeur);
  const avant = await base.lire('contenu', 'internes');
  const paquet = chargeur.lirePaquet();
  assert.deepEqual(await chargeur.charger(), { resultat: 'garde', motif: 'source_indisponible' });
  assert.equal(chargeur.lirePaquet(), paquet);
  assert.deepEqual(await base.lire('contenu', 'internes'), avant);
  assert.equal(changements.length, 0, 'aucun contenu-change après la relecture');
});

test('11. refus', async () => {
  const { base, chargeur } = await chargeurAvecPaquet1(async () => ({ ok: false, erreur: 'reglage_invalide' }));
  const avant = await base.lire('contenu', 'internes');
  assert.deepEqual(await chargeur.charger(), { resultat: 'garde', motif: 'refus', erreur: 'reglage_invalide' });
  assert.equal(chargeur.versionContenuLocale(), 1);
  assert.deepEqual(await base.lire('contenu', 'internes'), avant);
});

test('12. paquet mal formé, type inattendu, version incohérente', async () => {
  const cas = [
    ['paquet_mal_forme', () => ({ ok: true, aJour: false, versionContenu: 2, paquet: { ...paquetDeVersion(2), mondes: 'x' } })],
    ['type_inattendu', () => ({ ok: true, aJour: false, versionContenu: 2, paquet: { ...paquetAdminFictif(), versionContenu: 2 } })],
    ['version_incoherente', () => ({ ok: true, aJour: false, versionContenu: 3, paquet: paquetDeVersion(2) })],
  ];
  for (const [motif, fabriquer] of cas) {
    const { base, chargeur } = await chargeurAvecPaquet1(async () => fabriquer());
    const avant = await base.lire('contenu', 'internes');
    const resultat = await chargeur.charger();
    assert.equal(resultat.resultat, 'garde', motif);
    assert.equal(resultat.motif, motif);
    assert.equal(chargeur.versionContenuLocale(), 1);
    assert.deepEqual(await base.lire('contenu', 'internes'), avant);
  }
});

test('13. stockage indisponible', async () => {
  const chargeur = creerChargeurDeContenu({
    obtenirBase: () => Promise.reject(new Error('stockage_indisponible')),
    source: creerSource(1).source,
    maintenant: MAINTENANT,
  });
  await chargeur.pret;
  assert.equal((await chargeur.charger()).resultat, 'remplace');
  assert.equal(chargeur.etat().range, false);
  assert.notEqual(chargeur.lirePaquet(), null);
});

test('14. écriture en échec', async (t) => {
  espionnerConsole(t);
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const ecrireOrigine = base.ecrire.bind(base);
  let echecs = 2;
  base.ecrire = async (...args) => {
    if (echecs > 0) {
      echecs -= 1;
      throw Object.assign(new Error('quota_depasse'), { code: 'quota_depasse' });
    }
    return ecrireOrigine(...args);
  };
  const chargeur = chargeurSur(base, creerSource(1).source);
  const changements = compter(chargeur);
  await chargeur.charger();
  assert.equal(chargeur.etat().range, false);
  assert.notEqual(chargeur.lirePaquet(), null);
  assert.equal(changements.length, 1);
  assert.equal(await base.lire('contenu', 'internes'), null);

  const base2 = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const origine2 = base2.ecrire.bind(base2);
  let echecs2 = 1;
  base2.ecrire = async (...args) => {
    if (echecs2 > 0) {
      echecs2 -= 1;
      throw Object.assign(new Error('quota_depasse'), { code: 'quota_depasse' });
    }
    return origine2(...args);
  };
  const chargeur2 = chargeurSur(base2, creerSource(1).source);
  await chargeur2.charger();
  assert.equal(chargeur2.etat().range, true);
  assert.equal((await base2.lire('contenu', 'internes')).versionContenu, 1);
});

test('15. enregistrement inutilisable', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const mauvais = creerEnregistrement({ ...paquetDeVersion(1), mondes: 'x' }, MAINTENANT(), CTX);
  await base.ecrire('contenu', mauvais);
  const { source, appels } = creerSource(1);
  const chargeur = chargeurSur(base, source);
  await chargeur.pret;
  assert.equal(chargeur.lirePaquet(), null);
  assert.deepEqual(await base.lire('contenu', 'internes'), mauvais, 'pas supprimé au démarrage');
  await chargeur.charger();
  assert.equal(appels[0].versionLocale, null);
  assert.deepEqual((await base.lire('contenu', 'internes')).paquet, paquetDeVersion(1));
});

test('16. un seul chargement à la fois', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const { source, appels } = creerSource(1);
  const chargeur = chargeurSur(base, source);
  const [a, b] = await Promise.all([chargeur.charger(), chargeur.charger()]);
  assert.equal(appels.length, 1);
  assert.deepEqual(a, b);
});

test('18. paquet gelé', async () => {
  'use strict';
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const chargeur = chargeurSur(base, creerSource(1).source);
  await chargeur.charger();
  const paquet = chargeur.lirePaquet();
  const copie = structuredClone(paquet);
  assert.throws(() => {
    paquet.questions[0].ID = 'autre';
  }, TypeError);
  assert.throws(() => {
    paquet.mondes.push({});
  }, TypeError);
  assert.deepEqual(paquet, copie);
  assert.equal(chargeur.lirePaquet(), paquet, 'même objet tant qu\'il n\'est pas remplacé');
});

test('19. rien de journalisé qui vienne du contenu', async (t) => {
  const messages = espionnerConsole(t);
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  base.ecrire = async () => {
    throw Object.assign(new Error('Valeur repérable 42'), { code: 'quota_depasse' });
  };
  const source = async () => {
    const paquet = paquetDeVersion(1);
    paquet.questions[0]['Énoncé'] = 'Valeur repérable 42';
    return { ok: true, aJour: false, versionContenu: 1, paquet };
  };
  const chargeur = chargeurSur(base, source);
  await chargeur.charger();
  assert.ok(messages.length > 0, 'l\'échec est bien journalisé');
  for (const message of messages) assert.ok(!message.includes('Valeur repérable 42'), message);
});

test('24. base périmée dans le chargeur', async (t) => {
  const messages = espionnerConsole(t);
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  let version = 1;
  const source = async (type, versionLocale) =>
    versionLocale === version
      ? { ok: true, aJour: true, versionContenu: version }
      : { ok: true, aJour: false, versionContenu: version, paquet: paquetDeVersion(version) };
  const chargeur = chargeurSur(base, source);
  await chargeur.pret;
  await chargeur.charger();
  const paquet = chargeur.lirePaquet();
  let signalements = 0;
  chargeur.evenements.addEventListener('base-perimee', () => {
    signalements += 1;
  });
  const migrations = [...MIGRATIONS, ...MIGRATIONS_D_ESSAI.slice(0, 1).map((m) => ({ ...m, version: MIGRATIONS.length + 1 }))];
  const nouvelle = await base.rouvrir(migrations);
  assert.equal(chargeur.basePerimee(), true);
  assert.equal(signalements, 1);
  assert.equal(chargeur.lirePaquet(), paquet);
  assert.equal(chargeur.etat().range, false);
  version = 2;
  assert.equal((await chargeur.charger()).resultat, 'remplace');
  assert.equal(chargeur.etat().range, false);
  assert.equal(chargeur.versionContenuLocale(), 2);
  assert.equal((await nouvelle.lire('contenu', 'internes')).versionContenu, 1, 'rien n\'a été écrit');
  assert.equal(signalements, 1);
  assert.deepEqual(messages, []);
});

// ---- Lot 307 ----

function paquetAdminDeVersion(version) {
  const paquet = paquetAdminFictif();
  paquet.versionContenu = version;
  return paquet;
}

// Source qui sert les deux types, à la version voulue.
function creerSourceDeuxTypes(versions = { internes: 1, admin: 1 }) {
  const appels = [];
  const source = async (type, versionLocale) => {
    appels.push({ type, versionLocale });
    const v = versions[type];
    if (versionLocale === v) return { ok: true, aJour: true, versionContenu: v };
    return { ok: true, aJour: false, versionContenu: v, paquet: type === 'admin' ? paquetAdminDeVersion(v) : paquetDeVersion(v) };
  };
  return { source, appels, versions };
}

test('8. origine : un enregistrement d\'une autre origine, ou sans origine, est ignoré puis remplacé', async () => {
  for (const ancien of [{ ...creerEnregistrement(paquetDeVersion(1), MAINTENANT(), { origine: 'fictif' }) }, (() => { const e = creerEnregistrement(paquetDeVersion(1), MAINTENANT(), CTX); delete e.origine; return e; })()]) {
    const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
    await base.ecrire('contenu', ancien);
    const { source, appels } = creerSource(1);
    const chargeur = chargeurSur(base, source, { recharger: () => {} });
    await chargeur.pret;
    assert.equal(chargeur.lirePaquet(), null);
    await chargeur.charger();
    assert.equal(appels[0].versionLocale, null);
    assert.equal((await base.lire('contenu', 'internes')).origine, 'serveur');
  }
});

test('9. changement d\'origine : effacement puis rechargement, une fois, dans cet ordre', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  await base.ecrire('contenu', creerEnregistrement(paquetDeVersion(1), MAINTENANT(), { origine: 'fictif' }));
  const journal = [];
  const { source } = creerSource(1);
  const chargeur = chargeurSur(base, source, { effacerLesDonneesDeJeu: async () => { journal.push('efface'); }, recharger: () => journal.push('recharge') });
  const changements = compter(chargeur);
  assert.deepEqual(await chargeur.charger(), { resultat: 'remplace', motif: 'origine_changee' });
  assert.deepEqual(journal, ['efface', 'recharge']);
  assert.equal(changements.length, 0);
  assert.equal(chargeur.lirePaquet(), null, 'rien en mémoire : la page repart');
  assert.equal((await base.lire('contenu', 'internes')).origine, 'serveur');

  // écriture refusée deux fois : ni effacement ni rechargement, paquet en mémoire
  const base2 = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  await base2.ecrire('contenu', creerEnregistrement(paquetDeVersion(1), MAINTENANT(), { origine: 'fictif' }));
  const ecrire = base2.ecrire;
  const journal2 = [];
  const chargeur2 = chargeurSur({ ...base2, lire: base2.lire, supprimer: base2.supprimer, evenements: base2.evenements, ecrire: async () => { throw new Error('plein'); } }, creerSource(1).source, { effacerLesDonneesDeJeu: async () => journal2.push('efface'), recharger: () => journal2.push('recharge') });
  const changements2 = compter(chargeur2);
  const silence = console.error; console.error = () => {};
  try { await chargeur2.charger(); } finally { console.error = silence; }
  assert.deepEqual(journal2, []);
  assert.equal(chargeur2.lirePaquet().versionContenu, 1);
  assert.equal(changements2.length, 1);
  void ecrire;

  // base vide au départ, ou même origine : ni l'un ni l'autre
  for (const avant of [null, creerEnregistrement(paquetDeVersion(1), MAINTENANT(), CTX)]) {
    const base3 = await creerBaseEnMemoire({ migrations: MIGRATIONS });
    if (avant) await base3.ecrire('contenu', avant);
    const journal3 = [];
    const chargeur3 = chargeurSur(base3, creerSource(2).source, { effacerLesDonneesDeJeu: async () => journal3.push('efface'), recharger: () => journal3.push('recharge') });
    await chargeur3.charger();
    assert.deepEqual(journal3, []);
  }
});

test('10. attente pendant une partie, puis application', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  let garde = true;
  const versions = { internes: 1, admin: 1 };
  const { source, appels } = creerSourceDeuxTypes(versions);
  const chargeur = chargeurSur(base, source, { peutRemplacer: () => garde });
  const changements = compter(chargeur);
  await chargeur.charger();
  assert.equal(changements.length, 1);
  garde = false;
  versions.internes = 2;
  assert.deepEqual(await chargeur.charger(), { resultat: 'en_attente', motif: 'nouvelle_version' });
  assert.equal((await base.lire('contenu', 'internes')).versionContenu, 2);
  assert.equal(chargeur.lirePaquet().versionContenu, 1);
  assert.equal(chargeur.versionContenuLocale(), 1);
  assert.equal(changements.length, 1);
  assert.equal(chargeur.enAttente(), true);
  // un second charger() envoie la version en attente
  await chargeur.charger();
  assert.equal(appels.at(-1).versionLocale, 2);
  // deux versions pendant la même partie : la dernière seule attend
  versions.internes = 3;
  await chargeur.charger();
  assert.equal((await base.lire('contenu', 'internes')).versionContenu, 3);
  chargeur.reprendre();
  assert.equal(chargeur.lirePaquet().versionContenu, 1, 'garde encore fausse');
  assert.equal(changements.length, 1);
  garde = true;
  chargeur.reprendre();
  assert.equal(chargeur.lirePaquet().versionContenu, 3);
  assert.equal(changements.length, 2);
  assert.equal(chargeur.enAttente(), false);
  chargeur.reprendre();
  assert.equal(changements.length, 2, 'sans attente, rien');
});

test('10 bis. rechargement.js : garde et abonnés à la libération', async () => {
  const document = globalThis.document;
  globalThis.document = { createElement: () => ({}), body: { append() {} } };
  try {
    const { definirGardeDeRechargement, gardeDeRechargement, propositionDeRechargement, surLiberation } = await import('../../../client/contenu/rechargement.js');
    definirGardeDeRechargement(() => false);
    assert.equal(gardeDeRechargement(), false);
    definirGardeDeRechargement(() => true);
    assert.equal(gardeDeRechargement(), true);
    let appels = 0;
    surLiberation(() => { throw new Error('boum'); });
    surLiberation(() => { appels += 1; });
    const silence = console.error; console.error = () => {};
    try { propositionDeRechargement().reprendre(); } finally { console.error = silence; }
    assert.equal(appels, 1, 'un abonné qui lève n\'empêche rien');
  } finally {
    globalThis.document = document;
  }
});

test('11. paquet « admin » : rangé avec le compte, jamais en attente', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const { source } = creerSourceDeuxTypes();
  let garde = true;
  const chargeur = chargeurSur(base, source, { peutRemplacer: () => garde });
  await chargeur.charger('internes');
  garde = false;
  const changements = compter(chargeur);
  assert.deepEqual(await chargeur.charger('admin'), { resultat: 'remplace', motif: 'nouvelle_version' });
  const enregistrement = await base.lire('contenu', 'admin');
  assert.equal(enregistrement.compte, 'compte-A');
  assert.equal(enregistrement.origine, 'serveur');
  assert.equal(chargeur.lirePaquet('admin').type, 'admin');
  assert.equal(chargeur.lirePaquet('internes').type, 'internes');
  assert.equal(chargeur.versionContenuLocale('admin'), 1);
  assert.deepEqual(changements.map((c) => c.type), ['admin']);
  assert.equal(chargeur.enAttente(), false);
});

test('12. autre compte : l\'enregistrement « admin » est supprimé au démarrage', async () => {
  for (const ancien of [creerEnregistrement(paquetAdminDeVersion(1), MAINTENANT(), { origine: 'serveur', compte: 'compte-B' }), (() => { const e = creerEnregistrement(paquetAdminDeVersion(1), MAINTENANT(), CTX); delete e.compte; return e; })()]) {
    const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
    await base.ecrire('contenu', ancien);
    const chargeur = chargeurSur(base, creerSourceDeuxTypes().source);
    await chargeur.pret;
    assert.equal(chargeur.lirePaquet('admin'), null);
    assert.equal(await base.lire('contenu', 'admin') ?? null, null);
  }
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  await base.ecrire('contenu', creerEnregistrement(paquetAdminDeVersion(1), MAINTENANT(), { origine: 'fictif', compte: 'compte-A' }));
  const chargeur = chargeurSur(base, creerSourceDeuxTypes().source);
  await chargeur.pret;
  assert.equal(chargeur.lirePaquet('admin'), null);
  assert.ok(await base.lire('contenu', 'admin'), 'une autre origine est ignorée, pas supprimée');
});

test('13. droit_refuse efface le paquet « admin » ; occupe le garde', async () => {
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  let reponse = null;
  const { source } = creerSourceDeuxTypes();
  const chargeur = chargeurSur(base, async (type, v) => (reponse && type === 'admin' ? reponse : source(type, v)));
  await chargeur.charger('admin');
  reponse = { ok: false, erreur: 'occupe' };
  assert.deepEqual(await chargeur.charger('admin'), { resultat: 'garde', motif: 'refus', erreur: 'occupe' });
  assert.ok(chargeur.lirePaquet('admin'));
  assert.ok(await base.lire('contenu', 'admin'));
  reponse = { ok: false, erreur: 'droit_refuse' };
  assert.equal((await chargeur.charger('admin')).erreur, 'droit_refuse');
  assert.equal(chargeur.lirePaquet('admin'), null);
  assert.equal(await base.lire('contenu', 'admin') ?? null, null);
});

test('14. filtre : aucune question non validée dans l\'index « internes »', async () => {
  const { construirePaquet, contenuFictifDEssai } = chargerServeur();
  const contenu = contenuFictifDEssai();
  const internes = JSON.parse(JSON.stringify(construirePaquet(contenu, 'internes', 37, '2026-12-12T08:00:00.000Z')));
  const admin = JSON.parse(JSON.stringify(construirePaquet(contenu, 'admin', 37, '2026-12-12T08:00:00.000Z')));
  const base = await creerBaseEnMemoire({ migrations: MIGRATIONS });
  const source = async (type) => ({ ok: true, aJour: false, versionContenu: 37, paquet: type === 'admin' ? admin : internes });
  const chargeur = chargeurSur(base, source);
  reinitialiserLIndexPourLesTests();
  demarrerIndexEnCours({ contenu: chargeur });
  const interdits = ['Q-000002', 'Q-000003', 'MON-02', 'NIV-0002'];
  const verifier = () => {
    const index = indexEnCours();
    assert.ok(index, 'index présent');
    for (const id of interdits) {
      assert.equal(index.questionsParId.has(id), false, id);
      assert.equal(index.niveauxParId.has(id), false, id);
      assert.equal(index.mondes.some((m) => m.ID === id || m.id === id), false, id);
    }
  };
  await chargeur.charger('internes');
  verifier();
  await chargeur.charger('admin');
  verifier();
  assert.equal(chargeur.lirePaquet('admin').type, 'admin');
  assert.equal(chargeur.lirePaquet('internes').type, 'internes');
  // une source qui rend un paquet « admin » à une demande « internes » est refusée
  const mauvais = chargeurSur(await creerBaseEnMemoire({ migrations: MIGRATIONS }), async () => ({ ok: true, aJour: false, versionContenu: 37, paquet: admin }));
  assert.deepEqual(await mauvais.charger('internes'), { resultat: 'garde', motif: 'type_inattendu' });
  assert.equal(mauvais.lirePaquet('internes'), null);
  reinitialiserLIndexPourLesTests();
});
