// Module d'appel unique du serveur Microbio : seul fichier du client qui lui parle (lot-301.md § 6.12).
import { adresseDuServeur } from '../config.js';

export const DELAI_MAX_PAR_DEFAUT_MS = 30000;

function creerRejet(code) {
  const erreur = new Error(code);
  erreur.code = code;
  return erreur;
}

export function creerAppelServeur({ adresse, fetch, fournirSession, demarrerMinuterie, arreterMinuterie, surSessionInvalide = () => {} }) {
  return async function appelerServeur(action, corps, options) {
    if (typeof adresse !== 'string' || adresse === '') throw creerRejet('adresse_absente');

    // L'action et la session de l'enveloppe l'emportent sur des champs de même nom dans `corps`.
    const champs = corps && typeof corps === 'object' ? corps : {};
    const message = { ...champs, action, session: fournirSession() };

    const controleur = new AbortController();
    let delaiDepasse = false;
    const delaiMs = options && options.delaiMaxMs !== undefined ? options.delaiMaxMs : DELAI_MAX_PAR_DEFAUT_MS;
    const minuterie = demarrerMinuterie(() => {
      delaiDepasse = true;
      controleur.abort();
    }, delaiMs);

    try {
      let texte;
      try {
        // text/plain évite la requête préalable que le serveur Apps Script ne sait pas traiter.
        const reponse = await fetch(adresse, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(message),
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
      // Lot 303 : une session refusée par le serveur est signalée ; la réponse n'en est pas changée.
      if (decode.ok === false && decode.erreur === 'session_invalide') {
        try {
          surSessionInvalide();
        } catch (erreur) {
          console.error(erreur);
        }
      }
      return decode;
    } finally {
      arreterMinuterie(minuterie);
    }
  };
}

let fournisseurDeSession = () => null;
let signalDeSessionInvalide = () => {};

// fn() est appelée quand une réponse porte ok: false et erreur: 'session_invalide' (lot 303 § 6.3).
export function definirSurSessionInvalide(fn) {
  signalDeSessionInvalide = typeof fn === 'function' ? fn : () => {};
}

export function definirFournisseurDeSession(fn) {
  fournisseurDeSession = fn;
}

// Instance par défaut, créée à l'appel : le module reste importable hors navigateur.
export function appelerServeur(action, corps, options) {
  return creerAppelServeur({
    adresse: adresseDuServeur(location),
    fetch: (...arguments_) => fetch(...arguments_),
    fournirSession: () => fournisseurDeSession(),
    demarrerMinuterie: (fn, ms) => setTimeout(fn, ms),
    arreterMinuterie: (jeton) => clearTimeout(jeton),
    surSessionInvalide: () => signalDeSessionInvalide(),
  })(action, corps, options);
}
