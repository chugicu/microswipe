// Module d'appel unique du serveur de Carnet Réa : seul fichier du client qui lui parle (lot-303.md § 6.4). Rien n'y est écrit ni dans un stockage ni dans la console.
import { ADRESSE_CARNET_REA } from '../config.js';

export const DELAI_MAX_CARNET_REA_MS = 30000;

function creerRejet(code) {
  const erreur = new Error(code);
  erreur.code = code;
  return erreur;
}

export function creerAppelCarnetRea({ adresse, fetch, demarrerMinuterie, arreterMinuterie }) {
  return async function appelerCarnetRea(requete, options) {
    if (typeof adresse !== 'string' || adresse === '') throw creerRejet('adresse_absente');

    const controleur = new AbortController();
    let delaiDepasse = false;
    const delaiMs = options && options.delaiMaxMs !== undefined ? options.delaiMaxMs : DELAI_MAX_CARNET_REA_MS;
    const minuterie = demarrerMinuterie(() => {
      delaiDepasse = true;
      controleur.abort();
    }, delaiMs);

    try {
      let texte;
      try {
        // La requête part telle quelle, dans la forme de Carnet Réa ; ce module n'y ajoute aucune session.
        const reponse = await fetch(adresse, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(requete),
          redirect: 'follow',
          signal: controleur.signal,
        });
        texte = await reponse.text();
      } catch (erreur) {
        throw creerRejet(delaiDepasse ? 'delai' : 'reseau');
      }
      let decode;
      try {
        decode = JSON.parse(texte);
      } catch (erreur) {
        throw creerRejet('reponse_illisible');
      }
      if (decode === null || typeof decode !== 'object' || Array.isArray(decode) || typeof decode.ok !== 'boolean') {
        throw creerRejet('reponse_illisible');
      }
      return decode;
    } finally {
      arreterMinuterie(minuterie);
    }
  };
}

export function appelerCarnetRea(requete, options) {
  return creerAppelCarnetRea({
    adresse: ADRESSE_CARNET_REA,
    fetch: (...arguments_) => fetch(...arguments_),
    demarrerMinuterie: (fn, ms) => setTimeout(fn, ms),
    arreterMinuterie: (jeton) => clearTimeout(jeton),
  })(requete, options);
}
