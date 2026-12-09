// Règles pures de la progression (lot 208 § 6.3 à § 6.7) : chemin, état de la carte, mise à jour d'une ligne, options du boss, déblocage. Aucun accès à la page, à l'heure ni au hasard.
import { creerErreurDeJeu, lireEntier, texte } from '../jeu/moteur/lecture.js';
import { lireReglesDuBoss } from './regles-du-boss.js';

export { lireReglesDuBoss };

export const TEXTES_DE_LA_PROGRESSION = Object.freeze({
  niveau: 'Niveau suivant débloqué',
  boss: 'Boss débloqué',
  monde: 'Monde suivant débloqué',
});

export function texteDuDeblocage(sorte) {
  return typeof sorte === 'string' && Object.hasOwn(TEXTES_DE_LA_PROGRESSION, sorte) ? TEXTES_DE_LA_PROGRESSION[sorte] : null;
}

// Classement par Ordre croissant ; un Ordre illisible passe après les autres ; à égalité, l'ordre du paquet (le tri est stable).
function trierParOrdre(lignes) {
  return lignes
    .map((ligne) => ({ ligne, ordre: lireEntier(ligne.Ordre) }))
    .sort((a, b) => {
      if (a.ordre === null && b.ordre === null) return 0;
      if (a.ordre === null) return 1;
      if (b.ordre === null) return -1;
      return a.ordre - b.ordre;
    })
    .map(({ ligne }) => ligne);
}

export function construireChemin(index, preparer) {
  const lignesDeNiveaux = index?.niveaux ?? [];
  return trierParOrdre(index?.mondes ?? []).map((ligneDuMonde) => {
    const id = texte(ligneDuMonde.ID);
    const regles = lireReglesDuBoss(ligneDuMonde);
    const duMonde = lignesDeNiveaux.filter((l) => texte(l.Monde) === id);
    const niveaux = trierParOrdre(duMonde.filter((l) => ['normal', 'révélation'].includes(texte(l.Type)))).map((l) => {
      const p = preparer(texte(l.ID));
      return { niveau: texte(l.ID), type: texte(l.Type), jouable: p?.jouable === true, questions: Array.isArray(p?.questions) ? p.questions.length : 0 };
    });
    const anomalies = [];
    const lignesDuBoss = trierParOrdre(duMonde.filter((l) => texte(l.Type) === 'boss'));
    let boss = null;
    if (lignesDuBoss.length === 0) anomalies.push('sans_boss');
    else {
      if (lignesDuBoss.length > 1) anomalies.push('boss_en_double');
      const idDuBoss = texte(lignesDuBoss[0].ID);
      const p = preparer(idDuBoss);
      const reserve = p?.jouable === true && Array.isArray(p.questions) ? p.questions.length : 0;
      boss = { niveau: idDuBoss, jouable: regles !== null && reserve >= regles.questions, reserve };
    }
    if (regles === null) anomalies.push('regles_du_boss_illisibles');
    else if (boss && boss.reserve < regles.questions) anomalies.push('reserve_insuffisante');
    return { monde: id, regles, niveaux, boss, anomalies };
  });
}

export function mondeDuNiveau(chemin, idNiveau) {
  return (chemin ?? []).find((m) => m.boss?.niveau === idNiveau || m.niveaux.some((n) => n.niveau === idNiveau)) ?? null;
}

export function estReussi(ligne) {
  return !!ligne && ligne.reussites >= 1;
}

export function calculerEtatDeLaCarte(chemin, lignesParNiveau) {
  const ligneDe = (id) => lignesParNiveau.get(id) ?? null;
  const mondes = [];
  let precedentReussi = true; // le premier monde est toujours ouvert
  for (const m of chemin) {
    const ligneDuBoss = m.boss ? ligneDe(m.boss.niveau) : null;
    const lignesDesNiveaux = m.niveaux.map((n) => ligneDe(n.niveau));
    const ouvert = precedentReussi || lignesDesNiveaux.some(estReussi) || estReussi(ligneDuBoss);
    const chaine = m.niveaux.filter((n) => n.jouable);
    const etatsDeLaChaine = new Map();
    chaine.forEach((n, k) => {
      const reussi = estReussi(ligneDe(n.niveau));
      const precedent = k === 0 ? true : etatsDeLaChaine.get(chaine[k - 1].niveau) === 'reussi';
      etatsDeLaChaine.set(n.niveau, reussi ? 'reussi' : ouvert && precedent ? 'ouvert' : 'verrouille');
    });
    const niveaux = m.niveaux.map((n) => {
      const ligne = ligneDe(n.niveau);
      const etat = n.jouable ? etatsDeLaChaine.get(n.niveau) : estReussi(ligne) ? 'reussi' : 'verrouille';
      return { niveau: n.niveau, type: n.type, etat, jouable: n.jouable, etoiles: ligne ? ligne.etoiles : 0, meilleurScore: ligne ? ligne.meilleurScore : null };
    });
    const etoiles = niveaux.reduce((somme, n) => somme + n.etoiles, 0);
    const bossReussi = m.boss ? estReussi(ligneDuBoss) : false;
    let boss = null;
    if (m.boss) {
      const raisons = [];
      if (!ouvert) raisons.push('monde_ferme');
      if (chaine.some((n) => etatsDeLaChaine.get(n.niveau) !== 'reussi')) raisons.push('niveaux');
      if (m.regles === null) raisons.push('regles');
      else {
        if (etoiles < m.regles.etoilesRequises) raisons.push('etoiles');
        if (m.boss.reserve < m.regles.questions) raisons.push('reserve');
      }
      boss = {
        niveau: m.boss.niveau,
        etat: bossReussi ? 'reussi' : raisons.length === 0 ? 'ouvert' : 'verrouille',
        jouable: m.boss.jouable,
        raisons,
        meilleurScore: ligneDuBoss ? ligneDuBoss.meilleurScore : null,
      };
    }
    const maitrise = bossReussi && chaine.every((n) => (ligneDe(n.niveau)?.etoiles ?? 0) === 3);
    mondes.push({ monde: m.monde, ouvert, etoiles, etoilesRequises: m.regles ? m.regles.etoilesRequises : null, niveaux, boss, bossReussi, maitrise, anomalies: [...m.anomalies] });
    precedentReussi = bossReussi;
  }
  let niveauCourant = null;
  for (const monde of mondes) {
    const noeuds = [...monde.niveaux, ...(monde.boss ? [monde.boss] : [])];
    const trouve = noeuds.find((n) => n.etat === 'ouvert' && n.jouable);
    if (trouve) {
      niveauCourant = trouve.niveau;
      break;
    }
  }
  return { mondes, totalEtoiles: mondes.reduce((s, m) => s + m.etoiles, 0), niveauCourant };
}

export function peutJouer(etat, idNiveau) {
  for (const m of etat?.mondes ?? []) {
    const noeud = m.niveaux.find((n) => n.niveau === idNiveau) ?? (m.boss?.niveau === idNiveau ? m.boss : null);
    if (noeud) return (noeud.etat === 'ouvert' || noeud.etat === 'reussi') && noeud.jouable === true;
  }
  return false;
}

export function appliquerFinDePartie(ligne, fin, compte, maintenant) {
  if (fin.modeTest === true || fin.mode !== 'campagne') return null;
  const base = ligne ?? { compte, niveau: fin.niveau, etoiles: 0, meilleurScore: 0, tentatives: 0, reussites: 0, derniereReussite: '' };
  const nouvelle = {
    ...base,
    tentatives: base.tentatives + 1,
    meilleurScore: Math.max(base.meilleurScore, fin.score),
    etoiles: Math.max(base.etoiles, fin.etoiles),
  };
  if (fin.reussi) {
    nouvelle.reussites = base.reussites + 1;
    nouvelle.derniereReussite = maintenant;
  }
  return nouvelle;
}

export function optionsDePartie(mondeDuChemin, idNiveau, optionsDeBase, aleatoire) {
  if (!mondeDuChemin || mondeDuChemin.boss?.niveau !== idNiveau) return optionsDeBase;
  if (!mondeDuChemin.boss.jouable) throw creerErreurDeJeu('boss_ferme');
  const { regles } = mondeDuChemin;
  return { ...optionsDeBase, seuilsEtoiles: null, seuilDeReussite: regles.seuil, tirage: { nombre: regles.questions, aleatoire }, reTestAutorise: false };
}

export function ceQueLaPartieDebloque(avant, apres, idNiveau) {
  const monde = (apres?.mondes ?? []).find((m) => m.boss?.niveau === idNiveau || m.niveaux.some((n) => n.niveau === idNiveau));
  if (!monde) return null;
  const dansAvant = (id) => (avant?.mondes ?? []).find((m) => m.monde === id) ?? null;
  const avantDuMonde = dansAvant(monde.monde);
  if (monde.boss?.niveau === idNiveau) {
    const rang = apres.mondes.indexOf(monde);
    const suivant = apres.mondes[rang + 1];
    if (suivant && suivant.ouvert && !(dansAvant(suivant.monde)?.ouvert === true)) return 'monde';
  }
  const etatBossAvant = avantDuMonde?.boss?.etat;
  if (monde.boss && monde.boss.etat === 'ouvert' && etatBossAvant !== 'ouvert' && etatBossAvant !== 'reussi') return 'boss';
  const ouvertsAvant = new Map((avantDuMonde?.niveaux ?? []).map((n) => [n.niveau, n.etat]));
  if (monde.niveaux.some((n) => n.etat === 'ouvert' && (ouvertsAvant.get(n.niveau) ?? 'verrouille') === 'verrouille')) return 'niveau';
  return null;
}
