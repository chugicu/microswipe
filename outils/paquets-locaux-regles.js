// Règles de l'outil des paquets locaux (lot-214.md § 6.7, § 6.8) : classeur → paquets « internes » et « admin », rapport, texte du module.
// Pur : ni fichier, ni horloge, ni réseau. Le rapport et le résumé ne portent aucune valeur de cellule (décision 11).
import { controlerFormeDuPaquet } from '../client/contenu/forme-du-paquet.js';
import { indexerPaquet } from '../client/jeu/moteur/lecture.js';
import { preparerNiveau } from '../client/jeu/moteur/niveau.js';
import { chargerServeur } from '../tests/serveur/charger-serveur.js';
import { contenuDuClasseur } from './classeur-en-contenu.js';
import { lireClasseur } from './xlsx.js';

const { construirePaquet, resumerPaquet, codeDeLErreur } = chargerServeur();

export const COMMENTAIRE_DU_MODULE = '// Généré par outils/paquets-locaux.js : ne pas modifier, ne jamais versionner.';
export const RAPPEL_DES_DONNEES_DU_SITE = 'Premier passage au contenu local, ou retour au jeu fictif : efface les données du site dans le navigateur.';
export const TYPES_DES_PAQUETS_LOCAUX = Object.freeze(['internes', 'admin']);

// Codes dont le rapport nomme l'onglet en cause.
const CODES_A_ONGLET = Object.freeze(['onglet_manquant', 'en_tete_en_double']);

export function creerErreurOutil(code) {
  const erreur = new Error(code);
  erreur.code = code;
  return erreur;
}

const codeOutil = (erreur) => codeDeLErreur(erreur);

// Pour chaque niveau du paquet : prévues, jouables, écartées (moteur du lot 201).
function passerAuMoteur(paquet) {
  const index = indexerPaquet(paquet);
  return paquet.niveaux.map((ligne) => {
    const id = String(ligne.ID ?? '').trim();
    try {
      const prepare = preparerNiveau(index, id);
      return {
        id,
        prevues: prepare.prevues,
        jouables: prepare.questions.length,
        jouable: prepare.jouable,
        ecartees: prepare.ecartees.map(({ question, motif }) => ({ question, motif })),
      };
    } catch (erreur) {
      return { id, prevues: 0, jouables: 0, jouable: false, ecartees: [], erreur: codeOutil(erreur) ?? 'erreur_du_moteur' };
    }
  });
}

function questionsNonServies(paquetAdmin) {
  return Object.entries(paquetAdmin.etatDesQuestions)
    .filter(([, etat]) => !etat.servie)
    .map(([question, etat]) => ({ question, motifs: [...etat.motifs] }));
}

export function genererPaquetsLocaux({ octets, maintenant, nomDuClasseur = 'contenu.xlsx', controlerForme = controlerFormeDuPaquet }) {
  const genereLe = new Date(maintenant).toISOString();
  const base = { genereLe, nomDuClasseur, version: maintenant };
  let signalements = [];
  let paquets;
  try {
    const classeur = lireClasseur(octets);
    const lu = contenuDuClasseur(classeur);
    signalements = lu.signalements;
    paquets = {};
    for (const type of TYPES_DES_PAQUETS_LOCAUX) paquets[type] = construirePaquet(lu.contenu, type, maintenant, genereLe);
  } catch (erreur) {
    const code = codeOutil(erreur);
    if (!code) throw erreur;
    const onglet = CODES_A_ONGLET.includes(code) ? erreur.onglet : undefined;
    const rapport = ecrireRapport({ ...base, ok: false, code, onglet, signalements });
    return { ok: false, code, paquets: null, rapport, resume: { version: maintenant, code, anomalies: signalements.length } };
  }

  for (const type of TYPES_DES_PAQUETS_LOCAUX) {
    if (controlerForme(paquets[type]).length > 0) {
      const code = 'paquet_mal_forme';
      const rapport = ecrireRapport({ ...base, ok: false, code, signalements });
      return { ok: false, code, paquets: null, rapport, resume: { version: maintenant, code, anomalies: signalements.length } };
    }
  }

  const resumes = { internes: resumerPaquet(paquets.internes), admin: resumerPaquet(paquets.admin) };
  const moteur = { internes: passerAuMoteur(paquets.internes), admin: passerAuMoteur(paquets.admin) };
  const nonServies = questionsNonServies(paquets.admin);
  const rapport = ecrireRapport({ ...base, ok: true, resumes, nonServies, moteur, signalements });
  const resume = {
    version: maintenant,
    paquets: resumes,
    questionsNonServies: nonServies.length,
    niveauxNonJouables: {
      internes: moteur.internes.filter((niveau) => !niveau.jouable).length,
      admin: moteur.admin.filter((niveau) => !niveau.jouable).length,
    },
    anomalies: signalements.length,
  };
  return { ok: true, code: null, paquets, rapport, resume };
}

const SECTIONS_DU_RESUME = Object.freeze(['mondes', 'niveaux', 'composition', 'questions', 'faits', 'reglages', 'sources', 'especes']);

// Colonne d'un signalement : un numéro (lecteur du classeur) s'écrit en lettres, un nom d'en-tête tel quel.
export function nomDeColonne(colonne) {
  if (typeof colonne !== 'number') return colonne;
  let reste = colonne;
  let lettres = '';
  while (reste > 0) {
    const unite = (reste - 1) % 26;
    lettres = String.fromCharCode(65 + unite) + lettres;
    reste = Math.floor((reste - 1) / 26);
  }
  return lettres;
}

function lieuDuSignalement(signalement) {
  const parties = [];
  if (signalement.onglet !== undefined) parties.push(`onglet \`${signalement.onglet}\``);
  if (signalement.ligne !== undefined) parties.push(`ligne ${signalement.ligne}`);
  if (signalement.colonne !== undefined) parties.push(`colonne ${nomDeColonne(signalement.colonne)}`);
  if (signalement.id !== undefined) parties.push(`\`${signalement.id}\``);
  return parties.join(', ');
}

export function ecrireRapport({ genereLe, nomDuClasseur, version, ok, code, onglet, resumes, nonServies, moteur, signalements = [] }) {
  const lignes = [];
  lignes.push('# Rapport des paquets locaux', '');
  lignes.push(`- Généré le : ${genereLe}`);
  lignes.push(`- Classeur : \`${nomDuClasseur}\``);
  lignes.push(`- Version produite : ${version}`);
  const enCause = onglet ? ` (onglet \`${onglet}\`)` : '';
  lignes.push(`- Résultat : ${ok ? 'Paquets écrits' : `Aucun paquet écrit : \`${code}\`${enCause}. Les paquets précédents restent tels quels.`}`);
  lignes.push('');

  if (ok) {
    lignes.push('## Résumé', '', '| Section | internes | admin |', '|---|---|---|');
    for (const section of SECTIONS_DU_RESUME) lignes.push(`| ${section} | ${resumes.internes[section]} | ${resumes.admin[section]} |`);
    lignes.push('');

    lignes.push('## Questions non servies aux internes', '');
    if (nonServies.length === 0) lignes.push('Aucune.');
    for (const { question, motifs } of nonServies) lignes.push(`- \`${question}\` : ${motifs.join(', ')}`);
    lignes.push('');

    lignes.push('## Moteur (lot 201)', '');
    for (const type of TYPES_DES_PAQUETS_LOCAUX) {
      lignes.push(`### Paquet « ${type} »`, '');
      const niveaux = [...moteur[type].filter((n) => !n.jouable), ...moteur[type].filter((n) => n.jouable)];
      if (niveaux.length === 0) lignes.push('Aucun niveau.');
      for (const niveau of niveaux) {
        const etat = niveau.jouable ? '' : ' — **non jouable**';
        const erreur = niveau.erreur ? ` (\`${niveau.erreur}\`)` : '';
        lignes.push(`- \`${niveau.id}\` — prévues ${niveau.prevues}, jouables ${niveau.jouables}${etat}${erreur}`);
        for (const { question, motif } of niveau.ecartees) lignes.push(`  - \`${question}\` : ${motif}`);
      }
      lignes.push('');
    }
  }

  lignes.push('## Anomalies du classeur', '');
  if (signalements.length === 0) lignes.push('Aucune.');
  const types = [...new Set(signalements.map((s) => s.type))];
  for (const type of types) {
    const duType = signalements.filter((s) => s.type === type);
    lignes.push(`### ${type} (${duType.length})`, '');
    for (const signalement of duType) lignes.push(`- ${lieuDuSignalement(signalement)}`);
    lignes.push('');
  }
  return `${lignes.join('\n').trimEnd()}\n`;
}

export function texteDuModule(paquets) {
  return `${COMMENTAIRE_DU_MODULE}\nexport const PAQUETS_LOCAUX = ${JSON.stringify({ internes: paquets.internes, admin: paquets.admin })};\n`;
}
