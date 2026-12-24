// Liste des migrations de la base locale `microbio` : une migration est une donnée, jamais une fonction.
//
// Règles de travail :
// - un lot qui a besoin d'un magasin ou d'un index ajoute une migration à la fin, avec la version suivante ;
// - une migration déjà enregistrée sur `dev` n'est jamais modifiée, renumérotée ni retirée : des navigateurs l'ont peut-être déjà appliquée ;
// - la version de la base est le nombre de migrations ;
// - aucune migration ne supprime un magasin, un index ni des données (à demander à l'auteur le jour où il le faudra).
//
// Étapes admises :
//   { etape: 'creerMagasin', magasin: 'nom', cle: 'champ' | ['champ1', 'champ2'] }
//   { etape: 'creerIndex', magasin: 'nom', index: 'nom', cle: 'champ' | ['champ1', 'champ2'], unique: false }
// Noms : ^[a-z][a-z0-9-]*$. Clés toujours en ligne (un champ de l'enregistrement, ou plusieurs).

export const NOM_BASE = 'microbio';

export const MIGRATIONS = [
  {
    version: 1,
    lot: '104',
    description: 'Création de la base',
    etapes: [],
  },
  {
    version: 2,
    lot: '107',
    description: 'Paquets de contenu',
    etapes: [{ etape: 'creerMagasin', magasin: 'contenu', cle: 'type' }],
  },
  {
    version: 3,
    lot: '208',
    description: 'Progression',
    etapes: [{ etape: 'creerMagasin', magasin: 'progression', cle: ['compte', 'niveau'] }],
  },
  {
    version: 4,
    lot: '209',
    description: 'Reprise',
    etapes: [{ etape: 'creerMagasin', magasin: 'reprise', cle: 'compte' }],
  },
  {
    version: 5,
    lot: '210',
    description: 'Bestiaire',
    etapes: [
      { etape: 'creerMagasin', magasin: 'bestiaire', cle: ['compte', 'espece'] },
      { etape: 'creerMagasin', magasin: 'bestiaire-niveaux', cle: 'compte' },
    ],
  },
  {
    version: 6,
    lot: '215',
    description: 'Préférences du téléphone',
    etapes: [{ etape: 'creerMagasin', magasin: 'preferences', cle: 'cle' }],
  },
  {
    version: 7,
    lot: '309',
    description: 'Synchronisation : file des réponses et état',
    etapes: [
      { etape: 'creerMagasin', magasin: 'file', cle: 'numero' },
      { etape: 'creerIndex', magasin: 'file', index: 'compte-numero', cle: ['compte', 'numero'], unique: false },
      { etape: 'creerMagasin', magasin: 'synchronisation', cle: 'cle' },
    ],
  },
];
