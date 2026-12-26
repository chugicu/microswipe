// Textes et règles pures de l'écran « Résultats des tests » (lot-314.md § 6.8 et § 6.9).

export const ORDRE_LIGNE_EXPORT = 85;
// Au-delà du délai du serveur (270 s) et de la marge du réseau.
export const DELAI_DE_L_EXPORT_MS = 330000;
const NOM_DE_LA_SYNTHESE = '1-synthese';

export const TEXTES_DE_L_EXPORT = Object.freeze({
  ligneProfil: 'Résultats des tests',
  titre: 'Résultats des tests',
  explication: 'Les résultats du pré-test et du post-test de tous les internes, sans aucun nom. Les fichiers s\'ouvrent dans Excel, de préférence sur un ordinateur.',
  boutonPreparer: 'Préparer l\'export',
  attente: 'Lecture de toutes les réponses… Garde cet écran ouvert.',
  groupe: '{semestre} · {origine}',
  effectif: '{n} internes, {p} avec un post-test',
  effectifUn: '1 interne, {p} avec un post-test',
  lignePre: 'Pré-test',
  lignePost: 'Post-test',
  score: '{p} %',
  avertissement: 'Même sans nom, ces fichiers restent des données personnelles : garde-les en lieu sûr et ne les publie pas tels quels.',
  boutonTelecharger: 'Télécharger les fichiers',
  vide: 'Aucun interne n\'a encore fini le pré-test.',
  horsLigne: 'Cet export demande une connexion à Internet.',
  droitRefuse: 'Ce compte n\'a pas le droit de voir les résultats.',
  journalAbsent: 'Un fichier du journal est introuvable ou incomplet. L\'export est arrêté.',
  tropLong: 'Il y a trop de réponses à lire en une fois. L\'export doit être adapté.',
  erreurServeur: 'L\'export n\'a pas abouti. Réessaie dans un moment.',
  boutonReessayer: 'Réessayer',
  fermer: 'Fermer',
});

const T = TEXTES_DE_L_EXPORT;
const TEXTES_DES_CODES = Object.freeze({
  droit_refuse: T.droitRefuse,
  journal_introuvable: T.journalAbsent,
  journal_incomplet: T.journalAbsent,
  export_trop_long: T.tropLong,
  delai: T.tropLong,
  adresse_absente: T.horsLigne,
  reseau: T.horsLigne,
  reponse_illisible: T.horsLigne,
});

const remplir = (modele, valeurs) => modele.replace(/\{(\w+)\}/g, (_, cle) => String(valeurs[cle]));

// Fichier « 1-synthese » → un groupe par semestre et origine ; colonnes trouvées par leur nom.
export function groupesDeLaSynthese(fichier) {
  if (fichier?.nom !== NOM_DE_LA_SYNTHESE) return [];
  const rang = (nom) => fichier.colonnes.indexOf(nom);
  const score = (valeur) => (valeur === null || valeur === undefined ? null : remplir(T.score, { p: valeur.toFixed(1).replace('.', ',') }));
  return fichier.lignes.map((ligne) => {
    const internes = ligne[rang('Internes')];
    return {
      titre: remplir(T.groupe, { semestre: ligne[rang('Semestre du pré-test')], origine: ligne[rang('Origine')] }),
      effectif: remplir(internes === 1 ? T.effectifUn : T.effectif, { n: internes, p: ligne[rang('Avec post-test')] }),
      avant: score(ligne[rang('Score avant (%)')]),
      apres: score(ligne[rang('Score après (%)')]),
    };
  });
}

export function nomDeLArchive(exporteLe) {
  return `microswipe-resultats-${exporteLe}`;
}

// Code d'erreur du serveur, ou code de rejet du module d'appel.
export function texteDeLErreur(codeOuRejet) {
  return Object.hasOwn(TEXTES_DES_CODES, codeOuRejet) ? TEXTES_DES_CODES[codeOuRejet] : T.erreurServeur;
}
