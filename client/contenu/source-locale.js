// Provisoire, phase 2 : source du jeu et chargeur du paquet « admin » qui préfèrent les paquets locaux de l'auteur quand l'appli est servie localement (lot-214.md § 6.9).
// Le lot 307 supprime ce fichier avec la source fictive et rebranche le démarrage sur le serveur.
import { controlerFormeDuPaquet } from './forme-du-paquet.js';
import { CHEMIN_DES_PAQUETS_LOCAUX, doitChercherLesPaquetsLocaux, paquetsLocauxValides, reponseDepuisPaquet } from './regles-source-locale.js';

let premierChargement = null;

const importerParDefaut = (chemin) => import(new URL(chemin, import.meta.url).href);

// Le premier appel est gardé : un outil relancé n'est vu qu'au rechargement de la page.
export function chargerPaquetsLocaux({
  emplacement = globalThis.location,
  importer = importerParDefaut,
  controlerForme = controlerFormeDuPaquet,
} = {}) {
  if (premierChargement) return premierChargement;
  premierChargement = (async () => {
    if (!doitChercherLesPaquetsLocaux(emplacement ?? {})) return null;
    let module;
    try {
      module = await importer(CHEMIN_DES_PAQUETS_LOCAUX);
    } catch {
      // Pas de paquets locaux : le navigateur a déjà noté l'échec du chargement.
      return null;
    }
    const paquets = paquetsLocauxValides(module, controlerForme);
    if (!paquets) console.error('paquets_locaux_mal_formes');
    return paquets;
  })();
  return premierChargement;
}

// Pour les tests : oublie le premier chargement gardé.
export function oublierPaquetsLocaux() {
  premierChargement = null;
}

export function creerSourceDuJeu({ chargerLocaux, sourceFictive }) {
  let annonce = false;
  return async (type, versionLocale) => {
    const locaux = await chargerLocaux();
    if (locaux && type === 'internes') {
      if (!annonce) {
        annonce = true;
        console.info(`Contenu local, version ${locaux.internes.versionContenu}`);
      }
      return reponseDepuisPaquet(structuredClone(locaux.internes), versionLocale);
    }
    return sourceFictive(type, versionLocale);
  };
}

export function chargeurDuPaquetAdmin({ chargerLocaux, paquetAdminFictif }) {
  return async () => {
    const locaux = await chargerLocaux();
    return locaux ? structuredClone(locaux.admin) : paquetAdminFictif();
  };
}
