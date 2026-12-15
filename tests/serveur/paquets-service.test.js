// Tests du service de l'action `contenu` (lot-306.md § 8.4, tests 26 à 39 et 45), avec des doublures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chargerServeur } from './charger-serveur.js';

const {
  validerDemande,
  servirContenu,
  codeDeLErreur,
  contenuFictifDEssai,
  traiterRequete,
} = chargerServeur();

const leveCode = (fonction, code) => assert.throws(fonction, (erreur) => codeDeLErreur(erreur) === code);

// Doublure du serveur : version du contenu, fichiers de paquets, journal des appels.
function monde(surcharge = {}) {
  const etat = { version: 37, versionPaquets: null, fichiers: {}, appels: [], journal: [] };
  const noter = (nom) => etat.appels.push(nom);
  const dependances = {
    exigerDroit: () => noter('exigerDroit'),
    lireVersion: () => { noter('lireVersion'); return etat.version; },
    lireVersionDesPaquets: () => etat.versionPaquets,
    sousVerrou: (fn, attente) => { noter('sousVerrou'); etat.attente = attente; return fn(); },
    lireContenu: () => { noter('lireContenu'); return contenuFictifDEssai(); },
    ecrirePaquet: (type, texte) => { noter('ecrirePaquet:' + type); etat.fichiers[type] = texte; },
    ecrireVersionDesPaquets: (version) => { noter('ecrireVersionDesPaquets'); etat.versionPaquets = version; },
    lirePaquet: (type) => { noter('lirePaquet'); return etat.fichiers[type]; },
    maintenant: () => '2027-01-12T14:03:22.000Z',
    journaliserErreur: (contexte, erreur) => etat.journal.push({ contexte, erreur }),
    ...surcharge,
  };
  return { etat, dependances };
}
const demande = (paquet = 'internes', versionLocale = null) => ({ action: 'contenu', paquet, versionLocale });
const appelsDe = (etat, nom) => etat.appels.filter((a) => a.startsWith(nom));

test('26. validerDemande', () => {
  assert.deepEqual(validerDemande({ paquet: 'internes' }), { type: 'internes', versionLocale: null });
  assert.deepEqual(validerDemande({ paquet: 'admin', versionLocale: null }), { type: 'admin', versionLocale: null });
  assert.equal(validerDemande({ paquet: 'internes', versionLocale: 0 }).versionLocale, 0);
  assert.equal(validerDemande({ paquet: 'internes', versionLocale: 37 }).versionLocale, 37);
  for (const mauvais of [{}, { paquet: 'autre' }, { paquet: 3 }, null]) leveCode(() => validerDemande(mauvais), 'message_invalide');
  for (const v of [-1, 1.5, '37']) leveCode(() => validerDemande({ paquet: 'internes', versionLocale: v }), 'message_invalide');
});

test('27. première demande : deux paquets puis la version écrits ; réponse avec paquet', () => {
  const { etat, dependances } = monde();
  const reponse = servirContenu(demande(), 'compte-A', dependances);
  assert.equal(reponse.ok, true);
  assert.equal(reponse.aJour, false);
  assert.equal(reponse.versionContenu, 37);
  assert.equal(reponse.paquet.type, 'internes');
  assert.equal(reponse.paquet.versionContenu, 37);
  assert.equal(etat.versionPaquets, 37);
  assert.equal(etat.attente, 20000);
});

test('28. seconde demande, même version : ni lecture du contenu, ni écriture, ni verrou', () => {
  const { etat, dependances } = monde();
  servirContenu(demande(), 'compte-A', dependances);
  etat.appels.length = 0;
  const reponse = servirContenu(demande(), 'compte-A', dependances);
  assert.equal(reponse.aJour, false);
  for (const nom of ['lireContenu', 'ecrirePaquet', 'sousVerrou']) assert.equal(appelsDe(etat, nom).length, 0, nom);
});

test('29. versionLocale égale à la version : aJour sans paquet, lirePaquet jamais appelé', () => {
  const { etat, dependances } = monde();
  const reponse = servirContenu(demande('internes', 37), 'compte-A', dependances);
  assert.deepEqual(reponse, { ok: true, aJour: true, versionContenu: 37 });
  assert.equal(appelsDe(etat, 'lirePaquet').length, 0);
});

test('30. droit : admin sans droit → droit_refuse, rien n\'est lu ; avec droit → admin ; internes → droit jamais demandé', () => {
  const refus = monde({ exigerDroit: () => { throw Object.assign(new Error('droit_refuse'), { code: 'droit_refuse' }); } });
  leveCode(() => servirContenu(demande('admin'), 'compte-A', refus.dependances), 'droit_refuse');
  for (const nom of ['lireVersion', 'lireContenu', 'lirePaquet']) assert.equal(appelsDe(refus.etat, nom).length, 0, nom);

  const ok = monde();
  assert.equal(servirContenu(demande('admin'), 'compte-A', ok.dependances).paquet.type, 'admin');
  assert.equal(appelsDe(ok.etat, 'exigerDroit').length, 1);

  const internes = monde();
  servirContenu(demande('internes'), 'compte-A', internes.dependances);
  assert.equal(appelsDe(internes.etat, 'exigerDroit').length, 0);
});

test('31. changement de version : la demande suivante reconstruit', () => {
  const { etat, dependances } = monde();
  servirContenu(demande(), 'compte-A', dependances);
  etat.version = 38;
  const reponse = servirContenu(demande(), 'compte-A', dependances);
  assert.equal(reponse.versionContenu, 38);
  assert.equal(reponse.paquet.versionContenu, 38);
  assert.equal(etat.versionPaquets, 38);
});

test('32. la version des paquets s\'écrit après les deux paquets', () => {
  const { etat, dependances } = monde();
  servirContenu(demande(), 'compte-A', dependances);
  const ecritures = etat.appels.filter((a) => a.startsWith('ecrire'));
  assert.deepEqual(ecritures, ['ecrirePaquet:internes', 'ecrirePaquet:admin', 'ecrireVersionDesPaquets']);
});

test('33. ecrirePaquet(admin) échoue : version non écrite, la demande suivante reconstruit', () => {
  let echec = true;
  const base = monde();
  const ecrireOriginal = base.dependances.ecrirePaquet;
  base.dependances.ecrirePaquet = (type, texte) => {
    if (echec && type === 'admin') throw new Error('panne');
    ecrireOriginal(type, texte);
  };
  assert.throws(() => servirContenu(demande(), 'compte-A', base.dependances), /panne/);
  assert.equal(base.etat.versionPaquets, null);
  echec = false;
  assert.equal(servirContenu(demande(), 'compte-A', base.dependances).aJour, false);
  assert.equal(base.etat.versionPaquets, 37);
});

test('34. le second contrôle trouve un défaut → paquet_refuse, rien d\'écrit, erreur journalisée', () => {
  const { etat, dependances } = monde({ controlerPaquetInternes: () => [{ regle: 'type', onglet: '', id: '' }] });
  leveCode(() => servirContenu(demande(), 'compte-A', dependances), 'paquet_refuse');
  assert.equal(appelsDe(etat, 'ecrire').length, 0);
  assert.equal(etat.journal.length, 1);
  assert.ok(etat.journal[0].contexte.includes('"regle":"type"'));
});

test('35. verrou non obtenu → occupe, rien d\'écrit', () => {
  const { etat, dependances } = monde({
    sousVerrou: () => { throw Object.assign(new Error('occupe'), { code: 'occupe' }); },
  });
  leveCode(() => servirContenu(demande(), 'compte-A', dependances), 'occupe');
  assert.equal(appelsDe(etat, 'ecrire').length, 0);
});

test('36. une autre exécution a reconstruit pendant l\'attente : lireContenu jamais appelé', () => {
  const { etat, dependances } = monde();
  const paquetPret = JSON.stringify({ type: 'internes', versionContenu: 37 });
  dependances.sousVerrou = (fn) => {
    etat.versionPaquets = 37;
    etat.fichiers.internes = paquetPret;
    return fn();
  };
  const reponse = servirContenu(demande(), 'compte-A', dependances);
  assert.equal(reponse.paquet.versionContenu, 37);
  assert.equal(appelsDe(etat, 'lireContenu').length, 0);
});

test('37. paquet d\'une autre version : une seconde tentative, puis occupe', () => {
  const { etat, dependances } = monde();
  etat.versionPaquets = 37;
  etat.fichiers.internes = JSON.stringify({ type: 'internes', versionContenu: 12 });
  leveCode(() => servirContenu(demande(), 'compte-A', dependances), 'occupe');
  assert.equal(appelsDe(etat, 'lirePaquet').length, 2);
});

test('38. ID en double dans Questions → contenu_incoherent, rien d\'écrit', () => {
  const { etat, dependances } = monde({
    lireContenu: () => {
      const contenu = contenuFictifDEssai();
      contenu.questions.lignes.push(JSON.parse(JSON.stringify(contenu.questions.lignes[0])));
      return contenu;
    },
  });
  leveCode(() => servirContenu(demande(), 'compte-A', dependances), 'contenu_incoherent');
  assert.equal(appelsDe(etat, 'ecrire').length, 0);
});

test('39. session invalide → session_invalide, servirContenu jamais appelé', () => {
  let appels = 0;
  const actions = { contenu: { publique: false, executer: () => { appels += 1; return { ok: true }; } } };
  const reponse = traiterRequete(JSON.stringify({ action: 'contenu', session: 'x', paquet: 'internes' }), {
    lireConfiguration: () => ({ ENVIRONNEMENT: 'test', ID_DOSSIER_DONNEES: 'd', ID_CONTENU: 'c', ID_JOUEURS: 'j' }),
    actions,
    verifierSession: () => { throw Object.assign(new Error('session_invalide'), { code: 'session_invalide' }); },
    journaliserErreur: () => {},
  });
  assert.deepEqual(reponse, { ok: false, erreur: 'session_invalide' });
  assert.equal(appels, 0);
});

test('39 bis. la table des actions porte `contenu`, privée', () => {
  const texte = readFileSync(fileURLToPath(new URL('../../serveur/actions.js', import.meta.url)), 'utf8');
  assert.match(texte, /contenu: \{ executer: actionContenu, publique: false \}/);
});

test('45. Reglages en double ou seuil absent → aucune écriture, erreur journalisée', () => {
  const cas = [
    ['reglage_en_double', (contenu) => { contenu.reglages.lignes.push(JSON.parse(JSON.stringify(contenu.reglages.lignes[0]))); }],
    ['reglage_invalide', (contenu) => {
      contenu.reglages.lignes = contenu.reglages.lignes.filter((l) => l.valeurs['Clé'] !== 'etoiles.seuil_3');
    }],
  ];
  for (const [code, alterer] of cas) {
    const { etat, dependances } = monde({
      lireContenu: () => { const contenu = contenuFictifDEssai(); alterer(contenu); return contenu; },
    });
    leveCode(() => servirContenu(demande(), 'compte-A', dependances), code);
    assert.equal(appelsDe(etat, 'ecrire').length, 0, code);
    assert.equal(etat.journal.length, 1, code);
  }
});
