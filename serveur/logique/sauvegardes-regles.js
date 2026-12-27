// Règles pures des sauvegardes : noms, familles, copies à refaire, copies périmées, état montré à l'admin (lot-317.md § 6.2 à § 6.4).

const FAMILLE_CONTENU = 'Contenu';
const FAMILLE_JOUEURS = 'Joueurs';
const FAMILLE_PROPRIETES = 'Proprietes';
const MODELE_NOM_DE_SAUVEGARDE = /^(Contenu|Joueurs|Journal [0-9]{4}|Proprietes) ([0-9]{4}-[0-9]{2}-[0-9]{2}) ([0-9]{2})h([0-9]{2})$/;
const MODELE_JOURNAL_A_SAUVEGARDER = /^JOURNAL_([0-9]{4})$/;
const PROPRIETES_NON_COPIEES = ['SAUVEGARDES_ETAT', 'SAUVEGARDES_TELECHARGEES_LE'];
const MARGE_DE_MODIFICATION_MS = 60 * 60 * 1000;
const JOURS_GARDES = 14;
const MOIS_GARDES = 12;
const HEURES_AVANT_ALERTE = 50;
const JOURS_ENTRE_TELECHARGEMENTS = 30;
const DECALAGE_GUADELOUPE_MS = 4 * 60 * 60 * 1000;
const UN_JOUR_MS = 24 * 60 * 60 * 1000;

function horodatageEnGuadeloupe(iso) {
  const local = new Date(Date.parse(iso) - DECALAGE_GUADELOUPE_MS).toISOString();
  return { jour: local.slice(0, 10), heure: local.slice(11, 13) + 'h' + local.slice(14, 16) };
}

function nomDeSauvegarde(famille, iso) {
  const { jour, heure } = horodatageEnGuadeloupe(iso);
  return famille + ' ' + jour + ' ' + heure;
}

function lireNomDeSauvegarde(nom) {
  const m = MODELE_NOM_DE_SAUVEGARDE.exec(nom);
  if (m === null) return null;
  const instant = Date.parse(m[2] + 'T' + m[3] + ':' + m[4] + ':00.000Z');
  if (Number.isNaN(instant) || new Date(instant).toISOString().slice(0, 10) !== m[2]) return null;
  return { famille: m[1], jour: m[2], instant: instant + DECALAGE_GUADELOUPE_MS };
}

function fichiersASauvegarder(proprietes) {
  const journaux = Object.keys(proprietes)
    .map((nom) => MODELE_JOURNAL_A_SAUVEGARDER.exec(nom))
    .filter((m) => m !== null && proprietes[m[0]])
    .sort((a, b) => Number(a[1]) - Number(b[1]))
    .map((m) => ({ famille: 'Journal ' + m[1], propriete: m[0], id: proprietes[m[0]] }));
  return [
    { famille: FAMILLE_CONTENU, propriete: 'ID_CONTENU', id: proprietes.ID_CONTENU },
    { famille: FAMILLE_JOUEURS, propriete: 'ID_JOUEURS', id: proprietes.ID_JOUEURS },
    ...journaux,
  ];
}

function copiesReconnues(fichiers) {
  return fichiers
    .map((f) => ({ id: f.id, nom: f.nom, lu: lireNomDeSauvegarde(f.nom) }))
    .filter((f) => f.lu !== null)
    .map((f) => ({ id: f.id, nom: f.nom, famille: f.lu.famille, jour: f.lu.jour, instant: f.lu.instant }))
    .sort((a, b) => a.instant - b.instant || (a.id < b.id ? -1 : 1));
}

function derniereCopie(copies, famille) {
  const siennes = copies.filter((c) => c.famille === famille);
  return siennes.length === 0 ? null : siennes[siennes.length - 1];
}

function doitEtreCopie(modifieLe, derniere, margeMs) {
  if (derniere === null) return true;
  const instant = Date.parse(modifieLe);
  return Number.isNaN(instant) || instant > derniere.instant - margeMs;
}

function numeroDuMois(jour) {
  return Number(jour.slice(0, 4)) * 12 + Number(jour.slice(5, 7)) - 1;
}

function copiesPerimees(copies, iso) {
  const aujourdhui = horodatageEnGuadeloupe(iso).jour;
  const limite = Date.parse(aujourdhui) - JOURS_GARDES * UN_JOUR_MS;
  const moisCourant = numeroDuMois(aujourdhui);
  const derniereDuMois = {};
  const derniere = {};
  copies.forEach((c) => {
    derniereDuMois[c.famille + ' ' + c.jour.slice(0, 7)] = c.id;
    derniere[c.famille] = c.id;
  });
  return copies.filter((c) => {
    if (Date.parse(c.jour) >= limite) return false;
    if (derniere[c.famille] === c.id) return false;
    const deSonMois = derniereDuMois[c.famille + ' ' + c.jour.slice(0, 7)] === c.id;
    return !(deSonMois && moisCourant - numeroDuMois(c.jour) <= MOIS_GARDES);
  });
}

function memesMesures(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function texteDesProprietes(proprietes) {
  const gardees = {};
  Object.keys(proprietes).filter((n) => !PROPRIETES_NON_COPIEES.includes(n)).sort().forEach((n) => { gardees[n] = proprietes[n]; });
  return JSON.stringify(gardees, null, 2);
}

function lireEtatDesSauvegardes(texte) {
  const vide = { tentee: null, reussie: null, erreurs: [] };
  if (typeof texte !== 'string' || texte === '') return vide;
  try {
    const lu = JSON.parse(texte);
    return {
      tentee: typeof lu.tentee === 'string' ? lu.tentee : null,
      reussie: typeof lu.reussie === 'string' ? lu.reussie : null,
      erreurs: Array.isArray(lu.erreurs) ? lu.erreurs : [],
    };
  } catch (erreur) {
    return vide;
  }
}

function resumeDesSauvegardes(etat, telechargeesLe, iso) {
  const ageMs = (date) => (date === null || Number.isNaN(Date.parse(date)) ? Infinity : Date.parse(iso) - Date.parse(date));
  let probleme = null;
  if (ageMs(etat.tentee) > HEURES_AVANT_ALERTE * 60 * 60 * 1000) probleme = 'retard';
  else if (etat.erreurs.length > 0) probleme = 'erreur';
  return {
    ok: true,
    reussie: etat.reussie === null ? null : horodatageEnGuadeloupe(etat.reussie),
    probleme,
    aTelecharger: etat.reussie !== null && ageMs(telechargeesLe) > JOURS_ENTRE_TELECHARGEMENTS * UN_JOUR_MS,
  };
}

function nomDuFichierEnService(famille, environnement) {
  return famille.indexOf('Journal ') === 0 ? famille : 'Microbio – ' + environnement + ' – ' + famille;
}

// `identifiants` : { Questions: ['Q-000012', …], Niveaux: […] } ; un numéro donné une fois ne ressert jamais, même après un retour en arrière.
function numerosDejaDonnes(texteActuel, identifiants) {
  let connus = {};
  try { connus = JSON.parse(texteActuel || '{}') || {}; } catch (erreur) { connus = {}; }
  Object.keys(identifiants).forEach((onglet) => {
    const numeros = identifiants[onglet].map((id) => /-([0-9]+)$/.exec(id)).filter((m) => m !== null).map((m) => Number(m[1]));
    connus[onglet] = Math.max(Number.isInteger(connus[onglet]) ? connus[onglet] : 0, 0, ...numeros);
  });
  return JSON.stringify(connus);
}

function versionApresRestauration(versions) {
  const lues = versions.filter((v) => Number.isInteger(v) && v >= 0);
  if (lues.length === 0) throw creerErreur('reglage_invalide');
  return Math.max(...lues) + 1;
}

if (typeof module !== 'undefined') {
  module.exports = {
    FAMILLE_CONTENU, FAMILLE_JOUEURS, FAMILLE_PROPRIETES, MARGE_DE_MODIFICATION_MS, JOURS_GARDES, MOIS_GARDES, HEURES_AVANT_ALERTE,
    JOURS_ENTRE_TELECHARGEMENTS, horodatageEnGuadeloupe, nomDeSauvegarde, lireNomDeSauvegarde, fichiersASauvegarder, copiesReconnues,
    derniereCopie, doitEtreCopie, copiesPerimees, memesMesures, texteDesProprietes, lireEtatDesSauvegardes, resumeDesSauvegardes,
    versionApresRestauration, nomDuFichierEnService, numerosDejaDonnes,
  };
}
