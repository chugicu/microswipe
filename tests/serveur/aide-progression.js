// Aides des tests du lot 310 : règles fictives, réponses, onglets en mémoire et serveur de synchronisation complet avec le vrai traitement `progression`.
import { createRequire } from 'node:module';
import { chargerServeur } from './charger-serveur.js';

const S = chargerServeur();
export const { creerTraitementProgression, creerLectureDeLEtat } = createRequire(import.meta.url)('../../serveur/progression.js');

export const onglet = (enTete, lignes) => ({
  enTete,
  lignes: lignes.map((valeurs, i) => ({ numero: i + 2, valeurs: { ...Object.fromEntries(enTete.map((nom) => [nom, ''])), ...valeurs } })),
});

export function contenu({ seuils = ['60', '80', '100'], seuilDuBoss = '90' } = {}) {
  return {
    reglages: onglet(['Clé', 'Valeur'], seuils.map((Valeur, i) => ({ 'Clé': `etoiles.seuil_${i + 1}`, Valeur }))),
    mondes: onglet(['ID', 'Visible', 'Seuil du boss', 'Archivé le'], [
      { ID: 'MON-01', Visible: 'oui', 'Seuil du boss': seuilDuBoss },
      { ID: 'MON-02', Visible: 'non', 'Seuil du boss': seuilDuBoss },
      { ID: 'MON-03', Visible: 'oui', 'Seuil du boss': seuilDuBoss, 'Archivé le': '2027-01-01' },
    ]),
    niveaux: onglet(['ID', 'Monde', 'Type', 'Archivé le'], [
      { ID: 'NIV-0001', Monde: 'MON-01', Type: 'normal' },
      { ID: 'NIV-0002', Monde: 'MON-01', Type: 'révélation' },
      { ID: 'NIV-0003', Monde: 'MON-01', Type: 'boss' },
      { ID: 'NIV-0004', Monde: 'MON-01', Type: 'normal', 'Archivé le': '2027-01-01' },
      { ID: 'NIV-0005', Monde: 'MON-02', Type: 'normal' },
      { ID: 'NIV-0006', Monde: 'MON-01', Type: 'test' },
      { ID: 'NIV-0007', Monde: 'MON-03', Type: 'normal' },
    ]),
  };
}
export const regles = (options) => S.lireReglesDeProgression(contenu(options));

export const q = (n) => `Q-${String(n).padStart(6, '0')}`;
export const date = (n) => new Date(Date.UTC(2027, 0, 12, 14, 0, n)).toISOString();

// Les réponses d'une partie : question n° rang + 1, une seconde d'écart.
export function partie(id, niveau, resultats, surcharge = {}) {
  return resultats.map((resultat, i) => ({
    question: q(i + 1), mode: 'campagne', niveau, partie: id, questionsDeLaPartie: resultats.length, resultat, reTest: false, dateTelephone: date(i + 1), ...surcharge,
  }));
}

// Fichier Joueurs, journal et Contenu en mémoire ; `compteDeLaSession` se change entre deux appels.
export function serveurEnMemoire({ options = {}, surcharge = {} } = {}) {
  const s = {
    compteDeLaSession: 'compte-A', journal: [], suivi: {}, onglets: {}, note: null, erreurs: [], lectures: { contenu: 0, progression: 0 }, verrous: 0, contenu: contenu(options),
  };
  const lignesDe = (nom, enTete, compte) => {
    const o = s.onglets[nom];
    if (!o) return [];
    if (JSON.stringify(o.enTete) !== JSON.stringify(enTete)) throw S.creerErreur('entete_inattendu');
    return o.lignes.map((l, i) => ({ numeroDeLigne: i + 2, cellules: Object.fromEntries(enTete.map((n, c) => [n, l[c]])) })).filter((l) => l.cellules['ID compte'] === compte);
  };
  const ajouter = (nom, enTete, cellules) => {
    s.onglets[nom] ??= { enTete: [...enTete], lignes: [] };
    s.onglets[nom].lignes.push(cellules);
  };
  const d = {
    lireReglesDuContenu: () => { s.lectures.contenu += 1; return S.lireReglesDeProgression(s.contenu); },
    lireLignesDeProgression: (compte) => { s.lectures.progression += 1; return lignesDe('Progression', S.EN_TETE_PROGRESSION, compte); },
    ecrireLigneDeProgression: (numero, cellules) => {
      if (numero === null) ajouter('Progression', S.EN_TETE_PROGRESSION, cellules);
      else s.onglets.Progression.lignes[numero - 2] = cellules;
    },
    lireLigneDeScores: (compte) => lignesDe('Scores', S.EN_TETE_SCORES, compte)[0] ?? null,
    ecrireEtoilesDeScores: (numero, compte, total) => {
      if (numero === null) ajouter('Scores', S.EN_TETE_SCORES, S.EN_TETE_SCORES.map((n) => ({ 'ID compte': compte, 'Étoiles': String(total) })[n] ?? ''));
      else s.onglets.Scores.lignes[numero - 2][S.EN_TETE_SCORES.indexOf('Étoiles')] = String(total);
    },
    noterProgressionARecalculer: (raison, recuLe) => { s.note = `${raison};${recuLe}`; },
    journaliserErreur: (contexte, erreur) => s.erreurs.push([contexte, erreur.code ?? erreur.message]),
    ...surcharge,
  };
  const dependances = {
    verifierSession: () => s.compteDeLaSession,
    maintenant: () => '2027-01-12T15:00:00.000Z',
    lireVersionContenu: () => 37,
    lireQuestionsConnues: () => new Set(Array.from({ length: 40 }, (_, i) => q(i + 1))),
    sousVerrou: (fn) => { s.verrous += 1; return fn(); },
    lireSuivi: (compte) => s.suivi[compte] ?? [],
    ecrireSuivi: (compte, _, morceaux) => { s.suivi[compte] = morceaux; },
    ajouterAuJournal: (_, lignes) => s.journal.push(...lignes),
    lireEloOfficiel: () => null,
    lireEtatDeLInterne: creerLectureDeLEtat({ lireLignesDeProgression: d.lireLignesDeProgression, lireSuivi: (compte) => s.suivi[compte] ?? [], journaliserErreur: d.journaliserErreur }),
    listerTraitementsDerives: () => [creerTraitementProgression(d)],
    journaliserErreur: d.journaliserErreur,
    ...surcharge,
  };
  // Un aller et retour en JSON, comme sur le réseau.
  s.synchroniser = (corps) => JSON.parse(JSON.stringify(S.traiterSynchronisation(JSON.parse(JSON.stringify({ action: 'synchroniser', session: 'jeton', ...corps })), dependances)));
  s.etat = (compte = 'compte-A') => S.lireEtatSuivi(s.suivi[compte] ?? []);
  s.lignes = (compte = 'compte-A') => lignesDe('Progression', S.EN_TETE_PROGRESSION, compte).map((l) => l.cellules);
  s.etoiles = (compte = 'compte-A') => lignesDe('Scores', S.EN_TETE_SCORES, compte)[0]?.cellules['Étoiles'];
  return s;
}

// Numérote des réponses pour un message, à la suite de `depuis`.
export function message(reponses, { depuis = 1, installation = 'k3f9x2ab7q', ...reste } = {}) {
  return {
    installation,
    elements: reponses.map((r, i) => ({
      type: 'reponse', id: `${installation}-${String(depuis + i).padStart(6, '0')}`, reponseDonnee: 'Réponse A', temps: 1200, certitude: '', versionContenu: 37, reponsesProposees: 2, ...r,
    })),
    ...reste,
  };
}
