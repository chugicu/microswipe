// Aides des tests du lot 315 : fichier Contenu fictif en mémoire, stockage et verrou en doublures, vrais branchements du serveur chargés par-dessus.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { chargerServeur } from './charger-serveur.js';

const S = chargerServeur();
export const INSTANT = '2027-01-12T10:00:00.000Z';

// Sheets retire l'apostrophe de protection à la lecture.
const lue = (v) => (typeof v === 'string' ? v.replace(/^'(?=[=+\-@])/, '') : v);

export function mondeDEcriture({ questions = {}, droit = true } = {}) {
  const contenu = S.contenuFictifDEssai();
  for (const [id, valeurs] of Object.entries(questions)) Object.assign(contenu.questions.lignes.find((l) => l.valeurs.ID === id).valeurs, valeurs);
  const feuille = (onglet) => ({ enTete: [...onglet.enTete], lignes: onglet.lignes.map((l) => onglet.enTete.map((n) => l.valeurs[n] ?? '')) });
  const feuilles = { Reglages: feuille(contenu.reglages), Questions: feuille(contenu.questions) };
  const etat = { feuilles, proprietes: { ID_CONTENU: 'contenu' }, appels: [], erreurs: [], droit, instant: INSTANT, tenu: { tenu: false } };

  const objet = (onglet, i) => ({ numero: i + 2, valeurs: Object.fromEntries(feuilles[onglet].enTete.map((n, c) => [n, feuilles[onglet].lignes[i][c]])) });
  const noter = (nom, fn) => (...a) => { etat.appels.push(nom); return fn(...a); };
  const contexte = {
    ...S,
    ETAT_DU_VERROU: etat.tenu,
    MOTIF_QUESTION: S.MOTIF_QUESTION,
    lirePropriete: (nom) => etat.proprietes[nom] ?? null,
    exigerDroit: noter('exigerDroit', () => { if (!etat.droit) throw S.creerErreur('droit_refuse'); }),
    sousVerrou: noter('sousVerrou', (fn) => {
      etat.tenu.tenu = true;
      try { return fn(); } finally { etat.tenu.tenu = false; }
    }),
    maintenant: () => etat.instant,
    lireVersionDe: () => Number(feuilles.Reglages.lignes[0][1]),
    oublierReglages: () => {},
    journaliserErreur: (contexteErreur, erreur) => etat.erreurs.push(erreur.message),
    forcerEcriture: noter('forcerEcriture', () => {}),
    ongletExiste: (_, onglet) => Boolean(feuilles[onglet]),
    lireEnTete: (_, onglet) => [...feuilles[onglet].enTete],
    trouverLigne: noter('trouverLigne', (_, onglet, colonne, valeur) => {
      const c = feuilles[onglet].enTete.indexOf(colonne);
      const i = feuilles[onglet].lignes.findIndex((l) => String(l[c]) === String(valeur));
      return i < 0 ? null : objet(onglet, i);
    }),
    creerOnglet: noter('creerOnglet', (_, onglet, enTete) => { feuilles[onglet] = { enTete: [...enTete], lignes: [] }; }),
    ecrireLigne: noter('ecrireLigne', (_, onglet, numero, valeurs) => {
      for (const [nom, v] of Object.entries(valeurs)) feuilles[onglet].lignes[numero - 2][feuilles[onglet].enTete.indexOf(nom)] = lue(v);
    }),
    ecrireLigneEntiere: noter('ecrireLigneEntiere', (_, onglet, numero, cellules) => { feuilles[onglet].lignes[numero - 2] = cellules.map(lue); }),
    ajouterLignes: noter('ajouterLignes', (_, onglet, lignes) => { feuilles[onglet].lignes.push(...lignes.map((l) => l.map(lue))); }),
  };
  vm.createContext(contexte);
  vm.runInContext(readFileSync(new URL('../../serveur/ecriture-contenu.js', import.meta.url), 'utf8'), contexte);

  const executer = (action, message) => contexte[action](JSON.parse(JSON.stringify(message)), { idCompte: 'compte-A' });
  const question = (id) => {
    const c = feuilles.Questions.enTete.indexOf('ID');
    return objet('Questions', feuilles.Questions.lignes.findIndex((l) => l[c] === id)).valeurs;
  };
  const version = () => Number(feuilles.Reglages.lignes[0][1]);
  const historique = () => feuilles.Historique?.lignes ?? [];
  // Le contenu brut d'après les écritures, tel que le filtre le lirait.
  const contenuActuel = () => {
    const relu = S.contenuFictifDEssai();
    for (const [cle, onglet] of [['questions', 'Questions'], ['reglages', 'Reglages']]) {
      relu[cle] = { enTete: [...feuilles[onglet].enTete], lignes: feuilles[onglet].lignes.map((_, i) => objet(onglet, i)) };
    }
    return relu;
  };
  const paquet = (type) => S.construirePaquet(contenuActuel(), type, version(), etat.instant);
  return { etat, contexte, executer, question, version, historique, paquet, contenuActuel };
}

export const corriger = (question, ...changements) => ({
  action: 'corrigerQuestion', question, changements: changements.map(([colonne, avant, apres]) => ({ colonne, avant, apres })),
});

export const codeDe = (fn) => {
  try {
    fn();
  } catch (erreur) {
    return erreur.code;
  }
  return null;
};
