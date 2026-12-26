// Calculs de l'export sans nom des résultats du pré-test et du post-test (lot-314.md § 6.3 à § 6.6). Ni service Google ni lecture de l'heure.

const COLONNES_LUES_PAR_L_EXPORT = [
  'ID', 'ID compte', 'Question', 'Mode', 'Partie', 'Questions de la partie', 'Résultat', 'Réponse donnée', 'Temps',
  'Re-test', 'Reçu le', 'Version du contenu', 'Réponses proposées',
];
const COLONNES_DE_PROFILS_DE_L_EXPORT = ['ID compte', 'Consentement le', 'Origine'];
const MODE_DU_PRE_TEST = 'pré-test';
const MODE_DU_POST_TEST = 'post-test';
const ORIGINE_INCONNUE = 'inconnue';
const ORDRE_DES_ORIGINES = ['service', 'autonome'];
const MS_PAR_JOUR_DE_L_EXPORT = 86400000;
const OCTETS_DU_CODE = 5;

// Seule source des en-têtes et du dictionnaire.
const TABLES_DE_L_EXPORT = {
  '1-synthese': [
    ['Semestre du pré-test', 'Hiver : novembre à avril. Été : mai à octobre.'],
    ['Origine', 'service : interne d\'un stage. autonome : inscrit seul.'],
    ['Internes', 'Internes qui ont fini le pré-test.'],
    ['Avec post-test', 'Parmi eux, ceux qui ont fini un post-test à la date de l\'export.'],
    ['Score avant (%)', 'Moyenne des scores au pré-test des internes avec post-test, sur les questions des deux tests.'],
    ['Score après (%)', 'Moyenne de leurs scores au dernier post-test, sur les mêmes questions.'],
    ['Progrès (points)', 'Score après moins score avant.'],
  ],
  '2-internes': [
    ['Code', 'Code de l\'interne, le même d\'un export à l\'autre. Ni nom, ni numéro de compte, ni pseudo.'],
    ['Semestre du pré-test', 'Comme dans la synthèse.'],
    ['Origine', 'Comme dans la synthèse ; vide : inconnue.'],
    ['Questions au pré-test', 'Nombre de questions du pré-test.'],
    ['Score au pré-test (%)', 'Sur toutes les questions du pré-test.'],
    ['Post-tests faits', 'Nombre de post-tests finis à la date de l\'export.'],
    ['Jours entre les tests', 'Du pré-test au dernier post-test.'],
    ['Questions communes', 'Questions posées aux deux tests : elles seules servent aux deux scores suivants.'],
    ['Score avant (%)', 'Pré-test, questions communes.'],
    ['Score après (%)', 'Dernier post-test, questions communes.'],
    ['Progrès (points)', 'Score après moins score avant.'],
    ['Réponses avant le pré-test', 'Réponses jouées avant le pré-test. Normalement 0.'],
    ['Réponses jouées', 'Entre le pré-test et le dernier post-test ; sans post-test, jusqu\'à l\'export. Sans les questions reposées en fin de niveau.'],
    ['Questions différentes jouées', 'Même période.'],
    ['Jours de jeu', 'Même période : jours où le serveur a reçu au moins une réponse.'],
    ['Temps de jeu (min)', 'Même période : somme des temps de réponse, questions reposées comprises.'],
    ['Réussite en jeu (%)', 'Même période : moyenne des résultats.'],
    ['Questions communes vues en jeu', 'Questions communes jouées au moins une fois entre les deux tests.'],
  ],
  '3-reponses': [
    ['Code', 'Code de l\'interne.'],
    ['Passage', 'pré-test, post-test 1, post-test 2…'],
    ['Retenu', 'oui : passage utilisé pour les scores (pré-test et dernier post-test).'],
    ['Rang', 'Place de la question dans le test.'],
    ['Question', 'Identifiant, à retrouver dans le fichier des questions.'],
    ['Résultat', 'De 0 (faux) à 1 (juste) ; une question de tri peut être juste en partie. Trois décimales.'],
    ['Réponse donnée', 'Réponse de l\'interne ; plusieurs réponses sont entre crochets.'],
    ['Temps (s)', 'Temps de réponse. Une décimale.'],
    ['Réponses proposées', 'Nombre de réponses affichées à l\'interne.'],
    ['Fois vue avant', 'Nombre de fois où l\'interne avait déjà joué cette question avant ce passage, hors tests.'],
    ['Version du contenu', 'Version des questions ce jour-là.'],
  ],
  '4-questions': [
    ['Question', 'Identifiant.'],
    ['Monde', 'Monde de rattachement.'],
    ['Mécanique', 'Forme de la question.'],
    ['Palier', 'Difficulté fixée par l\'équipe.'],
    ['Énoncé', 'Énoncé actuel. Vide : la carte montrait les colonnes du fait.'],
    ['Fait', 'Ligne du tableau de référence.'],
    ['Champ', 'Colonne testée.'],
    ['Internes au pré-test', 'Internes qui ont eu cette question au pré-test.'],
    ['Réussite au pré-test (%)', 'Moyenne de leurs résultats.'],
    ['Internes aux deux tests', 'Internes qui ont eu cette question au pré-test et au dernier post-test.'],
    ['Réussite avant (%)', 'Ces internes, au pré-test.'],
    ['Réussite après (%)', 'Les mêmes, au dernier post-test.'],
  ],
};
const NOM_DU_DICTIONNAIRE = '5-dictionnaire';
const COLONNES_DU_DICTIONNAIRE = ['Fichier', 'Colonne', 'Sens'];

// ---- Comptes et lignes ----

// Lignes de Profils rendues par lireColonnes → les comptes qui ont donné leur accord ; un compte à deux lignes est écarté.
function comptesAExporter(lignesProfils) {
  const parCompte = new Map();
  lignesProfils.forEach((ligne) => {
    const idCompte = texteDeCellule(ligne.valeurs['ID compte']);
    if (idCompte === '') return;
    if (!parCompte.has(idCompte)) parCompte.set(idCompte, []);
    parCompte.get(idCompte).push(ligne.valeurs);
  });
  const comptes = new Map();
  let enDouble = 0;
  parCompte.forEach((lignes, idCompte) => {
    if (lignes.length > 1) {
      enDouble += 1;
      return;
    }
    if (texteDeCellule(lignes[0]['Consentement le']) === '') return;
    comptes.set(idCompte, { origine: texteDeCellule(lignes[0]['Origine']) });
  });
  return { comptes, enDouble };
}

function creerLectureDeLExport(comptes) {
  const parCompte = new Map();
  comptes.forEach((compte, idCompte) => parCompte.set(idCompte, { origine: compte.origine, jeu: [], parties: new Map() }));
  return { parCompte, derniers: new Map(), lignesIllisibles: 0, doublons: 0 };
}

// Une cellule vide n'est pas un nombre.
function nombreDeLExport(valeur) {
  const texte = texteDeCellule(valeur);
  if (texte === '') return null;
  const nombre = Number(texte);
  return Number.isFinite(nombre) ? nombre : null;
}

// Bloc après bloc, dans l'ordre du journal ; seul cet ordre dit ce qui vient avant un test.
function lireLignesPourLExport(lecture, lignes) {
  lignes.forEach((ligne) => {
    const idCompte = texteDeCellule(ligne['ID compte']);
    const compte = lecture.parCompte.get(idCompte);
    if (!compte) return;
    const id = MODELE_ID_REPONSE.exec(texteDeCellule(ligne['ID']));
    const resultat = nombreDeLExport(ligne['Résultat']);
    const recuLe = texteDeCellule(ligne['Reçu le']);
    if (!id || resultat === null || !Number.isFinite(Date.parse(recuLe))) {
      lecture.lignesIllisibles += 1;
      return;
    }
    // Même règle que la synchronisation : un numéro déjà dépassé pour ce compte et cette installation est un doublon.
    const cle = idCompte + '|' + id[1];
    const numero = Number(id[2]);
    if (lecture.derniers.has(cle) && numero <= lecture.derniers.get(cle)) {
      lecture.doublons += 1;
      return;
    }
    lecture.derniers.set(cle, numero);
    const mode = texteDeCellule(ligne['Mode']);
    const question = texteDeCellule(ligne['Question']);
    const temps = nombreDeLExport(ligne['Temps']) || 0;
    if (mode !== MODE_DU_PRE_TEST && mode !== MODE_DU_POST_TEST) {
      compte.jeu.push({ question, resultat, temps, jour: jourEnGuadeloupe(recuLe), reTest: texteDeCellule(ligne['Re-test']) === 'oui' });
      return;
    }
    const partie = texteDeCellule(ligne['Partie']);
    if (!compte.parties.has(partie)) {
      compte.parties.set(partie, {
        mode, recuLe, attendues: nombreDeLExport(ligne['Questions de la partie']), position: compte.jeu.length, lignes: [],
      });
    }
    compte.parties.get(partie).lignes.push({
      question,
      resultat,
      temps,
      reponseDonnee: texteDeCellule(ligne['Réponse donnée']),
      reponsesProposees: nombreDeLExport(ligne['Réponses proposées']),
      version: nombreDeLExport(ligne['Version du contenu']),
    });
  });
}

// Premier pré-test complet, puis les post-tests complets qui le suivent ; null sans pré-test complet.
function passagesDuCompte(compte) {
  let pre = null;
  const posts = [];
  const ecartees = [];
  compte.parties.forEach((passage) => {
    if (passage.lignes.length !== passage.attendues) ecartees.push(passage);
    else if (passage.mode === MODE_DU_PRE_TEST && pre === null) pre = passage;
    else if (passage.mode === MODE_DU_POST_TEST && pre !== null) posts.push(passage);
    else ecartees.push(passage);
  });
  if (pre === null) return null;
  return { pre, posts, retenu: posts.length > 0 ? posts[posts.length - 1] : null, ecartees };
}

// ---- Calculs ----

function semestreDuJour(jour) {
  const annee = Number(jour.slice(0, 4));
  const mois = Number(jour.slice(5, 7));
  if (mois >= 5 && mois <= 10) return 'Été ' + annee;
  const debut = mois >= 11 ? annee : annee - 1;
  return 'Hiver ' + debut + '-' + (debut + 1);
}

function rangDuSemestre(jour) {
  const annee = Number(jour.slice(0, 4));
  const mois = Number(jour.slice(5, 7));
  if (mois >= 5 && mois <= 10) return annee * 2;
  return (mois >= 11 ? annee : annee - 1) * 2 + 1;
}

function joursEntre(jourA, jourB) {
  return Math.round((Date.parse(jourB) - Date.parse(jourA)) / MS_PAR_JOUR_DE_L_EXPORT);
}

// Les deux moyennes sur les seules questions posées aux deux passages.
function comparerLesPassages(pre, post) {
  const posees = new Set(post.lignes.map((l) => l.question));
  const communes = pre.lignes.filter((l) => posees.has(l.question));
  const questions = communes.map((l) => l.question);
  const retenues = new Set(questions);
  return {
    questions,
    avant: moyenneDuTest(communes.map((l) => l.resultat)),
    apres: moyenneDuTest(post.lignes.filter((l) => retenues.has(l.question)).map((l) => l.resultat)),
  };
}

// Une question reposée en fin de niveau ne compte que dans les jours et le temps.
function resumerLeJeu(jeu) {
  const comptees = jeu.filter((l) => !l.reTest);
  return {
    reponses: comptees.length,
    questions: new Set(comptees.map((l) => l.question)).size,
    jours: new Set(jeu.map((l) => l.jour)).size,
    tempsMs: jeu.reduce((total, l) => total + l.temps, 0),
    reussite: moyenneDuTest(comptees.map((l) => l.resultat)),
  };
}

function arrondiDeLExport(valeur, decimales) {
  if (valeur === null) return null;
  const facteur = Math.pow(10, decimales);
  return Math.round((valeur + Number.EPSILON) * facteur) / facteur;
}

function pourcentageDeLExport(fraction) {
  return fraction === null ? null : arrondiDeLExport(fraction * 100, 1);
}

// Différence des deux scores affichés : les trois nombres d'une ligne tombent juste.
function progresDeLExport(avant, apres) {
  return avant === null || apres === null ? null : arrondiDeLExport(apres - avant, 1);
}

// ---- Code d'un interne ----

function codeDepuisLesOctets(octets) {
  return 'P-' + octets.slice(0, OCTETS_DU_CODE)
    .map((o) => (o & 0xFF).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

// ---- Fichiers ----

function infosDesQuestionsDeLExport(lignesQuestions, lignesMondes) {
  const noms = new Map(lignesMondes.map((l) => [texteDeCellule(l.valeurs['ID']), texteDeCellule(l.valeurs['Nom'])]));
  const infos = new Map();
  lignesQuestions.forEach((l) => {
    const cellule = (colonne) => texteDeCellule(l.valeurs[colonne]) || null;
    const idMonde = cellule('Monde');
    infos.set(texteDeCellule(l.valeurs['ID']), {
      monde: idMonde === null ? null : noms.get(idMonde) || idMonde,
      mecanique: cellule('Mécanique'),
      palier: cellule('Palier'),
      enonce: cellule('Énoncé'),
      fait: cellule('Fait'),
      champ: cellule('Champ'),
    });
  });
  return infos;
}

function comparerLesTextes(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function rangDeLOrigine(origine) {
  const rang = ORDRE_DES_ORIGINES.indexOf(origine);
  return rang === -1 ? ORDRE_DES_ORIGINES.length : rang;
}

// Un interne avec pré-test : ses passages, son jeu et ses scores, sans rien qui le nomme.
function fiche(compte, passages, code) {
  const { pre, retenu } = passages;
  const jour = jourEnGuadeloupe(pre.recuLe);
  const comparaison = retenu === null ? null : comparerLesPassages(pre, retenu);
  return {
    code,
    origine: compte.origine || ORIGINE_INCONNUE,
    jour,
    semestre: semestreDuJour(jour),
    rang: rangDuSemestre(jour),
    compte,
    passages,
    comparaison,
  };
}

function ligneDeLInterne(interne) {
  const { compte, passages, comparaison } = interne;
  const { pre, posts, retenu } = passages;
  const entre = compte.jeu.slice(pre.position, retenu === null ? undefined : retenu.position);
  const jeu = resumerLeJeu(entre);
  const communes = comparaison === null ? null : new Set(comparaison.questions);
  const vues = communes === null ? null : new Set(entre.filter((l) => communes.has(l.question)).map((l) => l.question)).size;
  const avant = comparaison === null ? null : pourcentageDeLExport(comparaison.avant);
  const apres = comparaison === null ? null : pourcentageDeLExport(comparaison.apres);
  return [
    interne.code, interne.semestre, interne.origine,
    pre.lignes.length,
    pourcentageDeLExport(moyenneDuTest(pre.lignes.map((l) => l.resultat))),
    posts.length,
    retenu === null ? null : joursEntre(interne.jour, jourEnGuadeloupe(retenu.recuLe)),
    comparaison === null ? null : comparaison.questions.length,
    avant, apres, progresDeLExport(avant, apres),
    resumerLeJeu(compte.jeu.slice(0, pre.position)).reponses,
    jeu.reponses, jeu.questions, jeu.jours,
    arrondiDeLExport(jeu.tempsMs / 60000, 1),
    pourcentageDeLExport(jeu.reussite),
    vues,
  ];
}

function lignesDeLaSynthese(internes) {
  const groupes = new Map();
  internes.forEach((interne) => {
    const cle = interne.rang + '|' + interne.origine;
    if (!groupes.has(cle)) groupes.set(cle, { rang: interne.rang, semestre: interne.semestre, origine: interne.origine, membres: [] });
    groupes.get(cle).membres.push(interne);
  });
  return Array.from(groupes.values())
    .sort((a, b) => b.rang - a.rang || rangDeLOrigine(a.origine) - rangDeLOrigine(b.origine) || comparerLesTextes(a.origine, b.origine))
    .map((groupe) => {
      // Chaque interne compte autant, quel que soit son nombre de questions.
      const compares = groupe.membres.filter((i) => i.comparaison !== null && i.comparaison.questions.length > 0);
      const avant = pourcentageDeLExport(moyenneDuTest(compares.map((i) => i.comparaison.avant)));
      const apres = pourcentageDeLExport(moyenneDuTest(compares.map((i) => i.comparaison.apres)));
      return [groupe.semestre, groupe.origine, groupe.membres.length, compares.length, avant, apres, progresDeLExport(avant, apres)];
    });
}

function lignesDesReponses(internes) {
  const lignes = [];
  internes.forEach((interne) => {
    const { pre, posts, retenu } = interne.passages;
    [pre, ...posts].forEach((passage, numero) => {
      const vues = new Map();
      interne.compte.jeu.slice(0, passage.position).forEach((l) => vues.set(l.question, (vues.get(l.question) || 0) + 1));
      passage.lignes.forEach((l, rang) => {
        lignes.push([
          interne.code,
          numero === 0 ? MODE_DU_PRE_TEST : MODE_DU_POST_TEST + ' ' + numero,
          passage === pre || passage === retenu ? 'oui' : 'non',
          rang + 1,
          l.question,
          arrondiDeLExport(l.resultat, 3),
          l.reponseDonnee === '' ? null : l.reponseDonnee,
          arrondiDeLExport(l.temps / 1000, 1),
          l.reponsesProposees,
          vues.get(l.question) || 0,
          l.version,
        ]);
      });
    });
  });
  return lignes;
}

function lignesDesQuestions(internes, infosDesQuestions) {
  const questions = new Map();
  internes.forEach((interne) => {
    const { pre, retenu } = interne.passages;
    const apres = new Map(retenu === null ? [] : retenu.lignes.map((l) => [l.question, l.resultat]));
    pre.lignes.forEach((l) => {
      if (!questions.has(l.question)) questions.set(l.question, { pre: [], avant: [], apres: [] });
      const q = questions.get(l.question);
      q.pre.push(l.resultat);
      if (apres.has(l.question)) {
        q.avant.push(l.resultat);
        q.apres.push(apres.get(l.question));
      }
    });
  });
  return Array.from(questions.keys()).sort(comparerLesTextes).map((id) => {
    const q = questions.get(id);
    const infos = infosDesQuestions.get(id) || {};
    const vide = (valeur) => (valeur === undefined ? null : valeur);
    return [
      id, vide(infos.monde), vide(infos.mecanique), vide(infos.palier), vide(infos.enonce), vide(infos.fait), vide(infos.champ),
      q.pre.length, pourcentageDeLExport(moyenneDuTest(q.pre)),
      q.avant.length, pourcentageDeLExport(moyenneDuTest(q.avant)), pourcentageDeLExport(moyenneDuTest(q.apres)),
    ];
  });
}

function lignesDuDictionnaire() {
  const lignes = [];
  Object.keys(TABLES_DE_L_EXPORT).forEach((fichier) => {
    TABLES_DE_L_EXPORT[fichier].forEach(([colonne, sens]) => lignes.push([fichier, colonne, sens]));
  });
  return lignes;
}

// `coder(idCompte)` → code de l'interne. Rien n'est rendu si deux internes ont le même.
function construireLesTables(lecture, coder, infosDesQuestions) {
  const internes = [];
  const codes = new Set();
  let ecartees = 0;
  lecture.parCompte.forEach((compte, idCompte) => {
    const passages = passagesDuCompte(compte);
    if (passages === null) {
      // Sans pré-test complet, tous ses passages sont écartés.
      ecartees += compte.parties.size;
      return;
    }
    ecartees += passages.ecartees.length;
    const code = coder(idCompte);
    if (codes.has(code)) throw creerErreur('code_en_double');
    codes.add(code);
    internes.push(fiche(compte, passages, code));
  });
  internes.sort((a, b) => comparerLesTextes(a.code, b.code));
  const tables = {
    '1-synthese': lignesDeLaSynthese(internes),
    '2-internes': internes.map(ligneDeLInterne),
    '3-reponses': lignesDesReponses(internes),
    '4-questions': lignesDesQuestions(internes, infosDesQuestions),
  };
  const fichiers = Object.keys(TABLES_DE_L_EXPORT).map((nom) => ({
    nom, colonnes: TABLES_DE_L_EXPORT[nom].map(([colonne]) => colonne), lignes: tables[nom],
  }));
  fichiers.push({ nom: NOM_DU_DICTIONNAIRE, colonnes: COLONNES_DU_DICTIONNAIRE.slice(), lignes: lignesDuDictionnaire() });
  return { fichiers, ecartees };
}

if (typeof module !== 'undefined') {
  module.exports = {
    COLONNES_LUES_PAR_L_EXPORT,
    COLONNES_DE_PROFILS_DE_L_EXPORT,
    TABLES_DE_L_EXPORT,
    comptesAExporter,
    creerLectureDeLExport,
    lireLignesPourLExport,
    passagesDuCompte,
    semestreDuJour,
    rangDuSemestre,
    joursEntre,
    comparerLesPassages,
    resumerLeJeu,
    arrondiDeLExport,
    codeDepuisLesOctets,
    infosDesQuestionsDeLExport,
    construireLesTables,
  };
}
