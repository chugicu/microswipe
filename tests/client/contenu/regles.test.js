// Tests 1 à 5 du lot 107 (adaptés au lot 307) et tests 5 et 6 du lot 307 : fonctions pures du chargement du contenu et source fictive.
import test from 'node:test';
import assert from 'node:assert/strict';
import { paquetInternesFictif, paquetAdminFictif } from '../../../client/donnees-fictives/paquets-fictifs.js';
import { sourceFictive } from '../../../client/contenu/source-fictive.js';
import {
  creerEnregistrement,
  deciderApresReponse,
  gelerEnProfondeur,
  lireEnregistrement,
  motifDInutilisabilite,
} from '../../../client/contenu/regles.js';

const RECU_LE = '2026-11-24T08:00:00.000Z';
const CTX = { origine: 'serveur', compte: 'compte-A' };

test('1. lireEnregistrement : rend l\'enregistrement utilisable, null sinon', () => {
  const paquet = paquetInternesFictif();
  const enregistrement = creerEnregistrement(paquet, RECU_LE, CTX);
  assert.equal(lireEnregistrement(enregistrement, 'internes', CTX), enregistrement);
  assert.equal(lireEnregistrement(null, 'internes', CTX), null);
  assert.equal(lireEnregistrement('texte', 'internes', CTX), null);
  assert.equal(lireEnregistrement([], 'internes', CTX), null);
  assert.equal(lireEnregistrement(enregistrement, 'admin', CTX), null);
  assert.equal(lireEnregistrement({ ...enregistrement, type: 'admin' }, 'internes', CTX), null);
  assert.equal(lireEnregistrement({ ...enregistrement, versionContenu: '1' }, 'internes', CTX), null);
  assert.equal(lireEnregistrement({ ...enregistrement, versionContenu: -1 }, 'internes', CTX), null);
  assert.equal(lireEnregistrement({ ...enregistrement, recuLe: 5 }, 'internes', CTX), null);
  assert.equal(lireEnregistrement({ ...enregistrement, paquet: { ...paquet, mondes: 'x' } }, 'internes', CTX), null);
  assert.equal(lireEnregistrement({ ...enregistrement, paquet: { ...paquet, type: 'admin' } }, 'internes', CTX), null);
  assert.equal(
    lireEnregistrement({ ...enregistrement, paquet: { ...paquet, versionContenu: paquet.versionContenu + 1 } }, 'internes', CTX),
    null
  );
});

function reponseAJour(extra = {}) {
  const paquet = paquetInternesFictif();
  return { ok: true, aJour: false, versionContenu: paquet.versionContenu, paquet, ...extra };
}

test('2. deciderApresReponse : chaque ligne du tableau, dans l\'ordre', () => {
  const decider = (r) => deciderApresReponse(r, 'internes');
  const garder = (motif, erreur = null) => ({ action: 'garder', motif, erreur });
  assert.deepEqual(decider(null), garder('reponse_illisible'));
  assert.deepEqual(decider('x'), garder('reponse_illisible'));
  assert.deepEqual(decider({ ok: 'oui' }), garder('reponse_illisible'));
  assert.deepEqual(decider({ ok: false, erreur: 'reglage_invalide' }), garder('refus', 'reglage_invalide'));
  assert.deepEqual(decider({ ok: false, erreur: 5 }), garder('refus', ''));
  assert.deepEqual(decider({ ok: false }), garder('refus', ''));
  assert.deepEqual(decider({ ok: true, aJour: true, versionContenu: 1 }), garder('a_jour'));
  assert.deepEqual(decider({ ok: true, aJour: 'non', paquet: paquetInternesFictif() }), garder('reponse_illisible'));
  assert.deepEqual(decider({ ok: true, aJour: false, versionContenu: 1 }), garder('reponse_illisible'));
  assert.deepEqual(decider(reponseAJour({ paquet: { ...paquetInternesFictif(), mondes: 'x' } })), garder('paquet_mal_forme'));
  assert.deepEqual(decider({ ...reponseAJour(), paquet: paquetAdminFictif() }), garder('type_inattendu'));
  assert.deepEqual(decider(reponseAJour({ versionContenu: 'a' })), garder('version_incoherente'));
  assert.deepEqual(decider(reponseAJour({ versionContenu: 99 })), garder('version_incoherente'));
  assert.deepEqual(decider(reponseAJour()), { action: 'remplacer', motif: 'nouvelle_version', erreur: null });
  // deux défauts : le motif de la première ligne qui s'applique
  assert.equal(decider({ ok: false, aJour: true }).motif, 'refus');
  assert.equal(decider(reponseAJour({ versionContenu: 99, paquet: { ...paquetAdminFictif(), mondes: 'x' } })).motif, 'paquet_mal_forme');
  assert.equal(decider({ ...reponseAJour({ versionContenu: 99 }), paquet: paquetAdminFictif() }).motif, 'type_inattendu');
});

test('3. deciderApresReponse : une version plus petite remplace', () => {
  const paquet = paquetInternesFictif();
  paquet.versionContenu = 1;
  const decision = deciderApresReponse({ ok: true, aJour: false, versionContenu: 1, paquet }, 'internes');
  assert.equal(decision.action, 'remplacer');
  assert.equal(deciderApresReponse.length, 2, 'la fonction ne reçoit pas la version locale');
});

test('4. gelerEnProfondeur : tous les niveaux, même objet', () => {
  const objet = { a: { b: { c: [1, { d: 2 }] } } };
  assert.equal(gelerEnProfondeur(objet), objet);
  assert.ok(Object.isFrozen(objet) && Object.isFrozen(objet.a) && Object.isFrozen(objet.a.b));
  assert.ok(Object.isFrozen(objet.a.b.c) && Object.isFrozen(objet.a.b.c[1]));
});

test('5. sourceFictive', async () => {
  const modele = paquetInternesFictif();
  const premiere = await sourceFictive('internes', null);
  assert.equal(premiere.ok, true);
  assert.equal(premiere.aJour, false);
  assert.deepEqual(premiere.paquet, modele);
  assert.equal(premiere.versionContenu, modele.versionContenu);
  const aJour = await sourceFictive('internes', modele.versionContenu);
  assert.deepEqual(aJour, { ok: true, aJour: true, versionContenu: modele.versionContenu });
  assert.equal('paquet' in aJour, false);
  const admin = paquetAdminFictif();
  const premiereAdmin = await sourceFictive('admin', null);
  assert.deepEqual(premiereAdmin.paquet, admin);
  assert.deepEqual(await sourceFictive('admin', admin.versionContenu), { ok: true, aJour: true, versionContenu: admin.versionContenu });
  assert.deepEqual(await sourceFictive('autre', null), { ok: false, erreur: 'paquet_indisponible' });
});

test('5 (307). lireEnregistrement et motifDInutilisabilite', () => {
  const internes = creerEnregistrement(paquetInternesFictif(), RECU_LE, CTX);
  const admin = creerEnregistrement(paquetAdminFictif(), RECU_LE, CTX);
  assert.equal(lireEnregistrement(internes, 'internes', CTX), internes);
  assert.equal(motifDInutilisabilite(internes, 'internes', CTX), null);
  assert.equal(lireEnregistrement(admin, 'admin', CTX), admin);
  // origine absente ou autre
  const { origine, ...sansOrigine } = internes;
  assert.equal(lireEnregistrement(sansOrigine, 'internes', CTX), null);
  assert.equal(motifDInutilisabilite(sansOrigine, 'internes', CTX), 'autre_origine');
  assert.equal(lireEnregistrement({ ...internes, origine: 'fictif' }, 'internes', CTX), null);
  assert.equal(motifDInutilisabilite({ ...internes, origine: 'fictif' }, 'internes', CTX), 'autre_origine');
  // admin : compte absent ou autre
  const { compte, ...sansCompte } = admin;
  assert.equal(lireEnregistrement(sansCompte, 'admin', CTX), null);
  assert.equal(motifDInutilisabilite(sansCompte, 'admin', CTX), 'autre_compte');
  assert.equal(motifDInutilisabilite({ ...admin, compte: 'compte-B' }, 'admin', CTX), 'autre_compte');
  assert.equal(motifDInutilisabilite({ ...admin, compte: '' }, 'admin', { ...CTX, compte: '' }), 'autre_compte');
  assert.equal(motifDInutilisabilite({ ...admin, origine: 'fictif' }, 'admin', CTX), 'autre_origine');
  // internes : le compte n'est pas regardé
  assert.equal(motifDInutilisabilite(internes, 'internes', { origine: 'serveur', compte: 'compte-B' }), null);
  // illisible
  assert.equal(motifDInutilisabilite(null, 'internes', CTX), 'illisible');
  assert.equal(motifDInutilisabilite({ ...internes, versionContenu: '1' }, 'internes', CTX), 'illisible');
  assert.equal(motifDInutilisabilite(internes, 'admin', CTX), 'illisible');
});

test('6 (307). creerEnregistrement : compte pour admin seulement, origine toujours', () => {
  const internes = creerEnregistrement(paquetInternesFictif(), RECU_LE, CTX);
  const admin = creerEnregistrement(paquetAdminFictif(), RECU_LE, CTX);
  assert.equal('compte' in internes, false);
  assert.equal(internes.origine, 'serveur');
  assert.equal(admin.compte, 'compte-A');
  assert.equal(admin.origine, 'serveur');
});
