// Règles pures du mode test (lot 213 § 6.2, § 6.5, § 6.6, § 6.8) : droit provisoire, carte où tout est ouvert, options de partie, textes réservés à l'admin.
// Ni page, ni adresse, ni stockage, ni heure, ni hasard : tout arrive par les paramètres.

export const ORIGINE_PUBLIQUE = 'https://chugicu.github.io';
export const CHEMIN_PUBLIC = '/microswipe/';

// Textes confirmés par l'auteur le 16 novembre (design system § 12.2).
export const TEXTES_DU_MODE_TEST = Object.freeze({
  entree: 'Admin',
  boutonEntrer: 'Entrer en mode test',
  banniere: 'Mode test',
  quitter: 'Quitter',
  droitRefuse: "Ce compte n'a pas le droit de contenu.",
  paquetIndisponible: 'Mode test indisponible : le contenu admin n\'a pas pu être chargé.',
  titreBlocAdmin: 'Admin',
  fermer: 'Fermer',
});

const AUCUN_DROIT = Object.freeze({ contenu: false, resultats: false });

// Phase 2 : le droit « contenu » est refusé sur l'adresse publique de production, accordé partout ailleurs (lot 303 : supprimé).
export function droitProvisoire(emplacement) {
  const origine = typeof emplacement?.origin === 'string' ? emplacement.origin : '';
  const chemin = typeof emplacement?.pathname === 'string' ? emplacement.pathname : '';
  if (origine === ORIGINE_PUBLIQUE && chemin.startsWith(CHEMIN_PUBLIC)) return { ...AUCUN_DROIT };
  return { contenu: true, resultats: false };
}

// État de la carte du mode test, de la forme de calculerEtatDeLaCarte (lot 208 § 6.4) ; aucune ligne de progression n'est lue.
export function calculerEtatDeLaCarteDeTest(chemin) {
  const mondes = (chemin ?? []).map((m) => {
    const niveaux = m.niveaux.map((n) => ({
      niveau: n.niveau,
      type: n.type,
      etat: n.jouable ? 'ouvert' : 'verrouille',
      jouable: n.jouable === true,
      etoiles: 0,
      meilleurScore: null,
    }));
    let boss = null;
    if (m.boss) {
      const ouvert = m.boss.reserve >= 1;
      // Un boss sans question jouable porte la raison « reserve » : sa fiche dit qu'il n'est pas prêt, sans liste de conditions.
      boss = { niveau: m.boss.niveau, etat: ouvert ? 'ouvert' : 'verrouille', jouable: ouvert, raisons: ouvert ? [] : ['reserve'], meilleurScore: null };
    }
    return {
      monde: m.monde,
      ouvert: true,
      etoiles: 0,
      etoilesRequises: m.regles ? m.regles.etoilesRequises : null,
      niveaux,
      boss,
      bossReussi: false,
      maitrise: false,
      anomalies: [...m.anomalies],
    };
  });
  return { mondes, totalEtoiles: 0, niveauCourant: null };
}

// Options de creerPartie en mode test : toujours `modeTest: true` ; le boss se joue sans étoiles ni re-test, avec ce que sa réserve permet.
export function optionsDePartieDeTest(mondeDuChemin, idNiveau, optionsDeBase, aleatoire) {
  if (!mondeDuChemin || !mondeDuChemin.boss || mondeDuChemin.boss.niveau !== idNiveau) return { ...optionsDeBase, modeTest: true };
  const { regles, boss } = mondeDuChemin;
  const nombre = regles ? Math.min(regles.questions, boss.reserve) : boss.reserve;
  return {
    ...optionsDeBase,
    modeTest: true,
    seuilsEtoiles: null,
    reTestAutorise: false,
    seuilDeReussite: regles ? regles.seuil : optionsDeBase.seuilDeReussite,
    tirage: { nombre, aleatoire },
  };
}

function entreeDe(idQuestion, etatDesQuestions) {
  if (!etatDesQuestions || typeof etatDesQuestions !== 'object') return null;
  if (!Object.prototype.hasOwnProperty.call(etatDesQuestions, idQuestion)) return null;
  const entree = etatDesQuestions[idQuestion];
  return entree && typeof entree === 'object' ? entree : null;
}

// Seconde ligne de la bannière pendant une question : identifiant et codes seulement.
export function texteEtatDeLaQuestion(idQuestion, etatDesQuestions) {
  const entree = entreeDe(idQuestion, etatDesQuestions);
  if (entree && entree.servie === true) return `${idQuestion} · servie aux internes`;
  if (entree && entree.servie === false) {
    const motifs = Array.isArray(entree.motifs) ? entree.motifs : [];
    return `${idQuestion} · non servie : ${motifs.join(', ')}`;
  }
  return `${idQuestion} · état inconnu`;
}

export function resumeDuNiveauPourAdmin(niveauPrepare, etatDesQuestions) {
  const questions = Array.isArray(niveauPrepare?.questions) ? niveauPrepare.questions : [];
  return {
    servies: questions.filter((q) => entreeDe(q.id, etatDesQuestions)?.servie === true).length,
    prevues: niveauPrepare?.prevues ?? 0,
    ecartees: Array.isArray(niveauPrepare?.ecartees) ? niveauPrepare.ecartees : [],
  };
}

// Lignes du bloc Admin de la fiche (§ 6.8, design system § 12.4) : résumé, questions écartées, puis codes (anomalies du monde pour le boss, motif de la nuance pour une révélation).
export function lignesDuBlocAdmin({ resume, codes = [] }) {
  return [
    `Internes : ${resume.servies} questions servies sur ${resume.prevues} prévues`,
    ...resume.ecartees.map((e) => `${e.question} : ${e.motif}`),
    ...codes,
  ];
}
