// Fonctions pures de la synchronisation côté téléphone : identifiants, filtre, paquets, lecture de la réponse, estimation (lot-309.md § 6.3).
import { DELAIS_RENVOI_S, MODES_MIS_EN_FILE, TAILLE_PAQUET } from './constantes.js';

const LETTRES = 'abcdefghijklmnopqrstuvwxyz';
const LETTRES_ET_CHIFFRES = `${LETTRES}0123456789`;
const CHIFFRES_DU_NUMERO = 6;
const STATUTS_CONFIRMES = ['accepte', 'deja_recu', 'refuse'];
const ERREURS_BLOQUANTES = ['message_invalide', 'ordre_invalide', 'paquet_trop_grand'];

export function genererInstallation(octets) {
  return Array.from(octets, (octet, rang) => {
    const alphabet = rang === 0 ? LETTRES : LETTRES_ET_CHIFFRES;
    return alphabet[octet % alphabet.length];
  }).join('');
}

export function formaterId(installation, numero) {
  return `${installation}-${String(numero).padStart(CHIFFRES_DU_NUMERO, '0')}`;
}

function installationDeLId(id) {
  return id.slice(0, id.indexOf('-'));
}

// Le mode test passe en premier : ses réponses portent `campagne` dans `mode`.
export function filtrerEvenement(evenement) {
  if (evenement.modeTest === true) return 'mode_test';
  return MODES_MIS_EN_FILE.includes(evenement.mode) ? null : 'mode_hors_file';
}

export function versElement(enregistrement) {
  const { numero, compte, ...element } = enregistrement;
  return element;
}

// Le serveur exige un seul préfixe d'installation par message : on s'arrête au premier enregistrement d'un autre préfixe.
export function choisirPaquet(enregistrements) {
  if (enregistrements.length === 0) return { installation: null, elements: [], numeros: [] };
  const installation = installationDeLId(enregistrements[0].id);
  const autre = enregistrements.findIndex((e) => installationDeLId(e.id) !== installation);
  const gardes = enregistrements.slice(0, Math.min(autre === -1 ? enregistrements.length : autre, TAILLE_PAQUET));
  return { installation, elements: gardes.map(versElement), numeros: gardes.map((e) => e.numero) };
}

export function interpreterReponse(paquet, reponse) {
  const resultats = Array.isArray(reponse.resultats) ? reponse.resultats : [];
  const confirmes = new Set(resultats.filter((r) => STATUTS_CONFIRMES.includes(r?.statut)).map((r) => r.id));
  return {
    numerosASupprimer: paquet.numeros.filter((_, rang) => confirmes.has(paquet.elements[rang].id)),
    refus: resultats.filter((r) => r?.statut === 'refuse').map(({ id, motif }) => ({ id, motif })),
    elo: reponse.elo ?? null,
    versionContenu: reponse.versionContenu,
    progression: Array.isArray(reponse.progression) ? reponse.progression : null,
    rencontres: Array.isArray(reponse.rencontres) ? reponse.rencontres : null,
  };
}

export function decisionApresErreur(code) {
  if (code === 'session_invalide') return 'session';
  return ERREURS_BLOQUANTES.includes(code) ? 'bloquer' : 'renvoyer';
}

export function delaiDeRenvoi(nbEchecs) {
  return DELAIS_RENVOI_S[Math.min(nbEchecs, DELAIS_RENVOI_S.length) - 1];
}

// L'estimateur rend un nombre, ou { valeur, provisoire, reponsesComptees } (lot-402.md § 6.9).
export function calculerEstimation(base, reponsesEnFile, estimateur) {
  if (base === null || base === undefined) return null;
  const rendu = estimateur(base.valeur, reponsesEnFile, base);
  const estime = reponsesEnFile.length > 0;
  if (typeof rendu === 'number') {
    return { valeur: rendu, provisoire: base.provisoire, reponsesComptees: base.reponsesComptees ?? null, estime };
  }
  return { valeur: rendu.valeur, provisoire: rendu.provisoire, reponsesComptees: rendu.reponsesComptees, estime };
}

export function texteFileEnAttente(n) {
  if (n === 0) return '';
  return n === 1 ? "1 réponse en attente d'envoi" : `${n} réponses en attente d'envoi`;
}
