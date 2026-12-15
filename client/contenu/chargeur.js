// Chargeur de contenu : relit le paquet rangé dans IndexedDB, demande à la source s'il y en a un plus récent, le range et prévient les autres modules.
import {
  MAGASIN_CONTENU,
  TYPES_RANGES,
  creerEnregistrement,
  deciderApresReponse,
  gelerEnProfondeur,
  motifDInutilisabilite,
} from './regles.js';

// Jamais une valeur du paquet dans un message : seulement le code de l'erreur.
function journaliser(contexte, erreur) {
  const code = erreur && typeof erreur.code === 'string' ? erreur.code : 'inconnue';
  console.error(`contenu : ${contexte} (${code})`);
}

// origine : « serveur » ou « fictif » (lot 307) ; peutRemplacer() est faux pendant une partie ; effacerLesDonneesDeJeu() et recharger() ne servent qu'au changement d'origine.
export function creerChargeurDeContenu({
  obtenirBase,
  source,
  maintenant,
  origine = 'serveur',
  compteCourant = () => null,
  peutRemplacer = () => true,
  effacerLesDonneesDeJeu = async () => {},
  recharger = () => {},
}) {
  const evenements = new EventTarget();
  const etats = new Map(TYPES_RANGES.map((type) => [type, { paquet: null, range: false, dernierResultat: null }]));
  const chargementsEnCours = new Map();
  let base = null;
  let perimee = false;
  let origineChangee = false; // un paquet « internes » d'une autre origine, ou sans origine, était rangé
  let enAttente = null; // paquet « internes » reçu pendant une partie, déjà rangé, pas encore appliqué

  function emettreChangement(type, paquet) {
    evenements.dispatchEvent(new CustomEvent('contenu-change', { detail: { type, versionContenu: paquet.versionContenu } }));
  }

  function surBasePerimee() {
    if (perimee) return;
    perimee = true;
    base = null; // la base est déjà fermée : plus aucune écriture n'est tentée
    for (const etat of etats.values()) etat.range = false;
    evenements.dispatchEvent(new Event('base-perimee'));
  }

  async function supprimerEnregistrement(type) {
    if (!base) return;
    try {
      await base.supprimer(MAGASIN_CONTENU, type);
    } catch (erreur) {
      journaliser('suppression du paquet rangé impossible', erreur);
    }
  }

  const pret = (async () => {
    try {
      base = await obtenirBase();
    } catch (ignoree) {
      base = null; // pas de stockage pour toute la durée de vie du chargeur
      return;
    }
    if (base && base.evenements && typeof base.evenements.addEventListener === 'function') {
      base.evenements.addEventListener('base-perimee', surBasePerimee);
    }
    for (const type of TYPES_RANGES) {
      try {
        const valeur = await base.lire(MAGASIN_CONTENU, type);
        const contexte = { origine, compte: compteCourant() };
        if (valeur === undefined || valeur === null) continue;
        const motif = motifDInutilisabilite(valeur, type, contexte);
        if (motif === null) {
          const etat = etats.get(type);
          etat.paquet = gelerEnProfondeur(valeur.paquet);
          etat.range = base !== null;
          emettreChangement(type, etat.paquet);
        } else if (motif === 'autre_compte') {
          await supprimerEnregistrement(type); // un paquet « admin » d'un autre compte ne reste jamais
        } else if (motif === 'autre_origine' && type === 'internes') {
          origineChangee = true;
        }
      } catch (erreur) {
        journaliser('lecture du paquet rangé impossible', erreur);
      }
    }
  })().catch((erreur) => journaliser('démarrage', erreur));

  function lirePaquet(type = 'internes') {
    const etat = etats.get(type);
    return etat ? etat.paquet : null;
  }

  function versionContenuLocale(type = 'internes') {
    const paquet = lirePaquet(type);
    return paquet ? paquet.versionContenu : null;
  }

  function etat(type = 'internes') {
    const e = etats.get(type);
    return {
      present: Boolean(e && e.paquet),
      versionContenu: versionContenuLocale(type),
      range: Boolean(e && e.range),
      dernierResultat: e ? e.dernierResultat : null,
    };
  }

  async function ecrireAvecUnSecondEssai(enregistrement) {
    for (let essai = 1; essai <= 2; essai += 1) {
      const baseCourante = base;
      if (!baseCourante) return false; // base devenue périmée entre-temps : on ne tente rien
      try {
        await baseCourante.ecrire(MAGASIN_CONTENU, enregistrement);
        return true;
      } catch (erreur) {
        if (essai === 2) journaliser('écriture du paquet impossible', erreur);
      }
    }
    return false;
  }

  async function effacerPaquetAdmin() {
    await pret;
    try {
      await supprimerEnregistrement('admin');
    } catch (erreur) {
      journaliser('effacement du paquet « admin »', erreur);
    }
    const e = etats.get('admin');
    e.paquet = null;
    e.range = false;
  }

  async function chargerUneFois(type) {
    await pret;
    let resultat;
    let reponse;
    const versionEnvoyee = type === 'internes' && enAttente ? enAttente.versionContenu : versionContenuLocale(type);
    try {
      reponse = await source(type, versionEnvoyee);
    } catch (ignoree) {
      resultat = { resultat: 'garde', motif: 'source_indisponible' };
    }
    if (!resultat) {
      const decision = deciderApresReponse(reponse, type);
      if (decision.action === 'garder') {
        resultat = { resultat: decision.motif === 'a_jour' ? 'a_jour' : 'garde', motif: decision.motif };
        if (decision.motif === 'refus') {
          resultat.erreur = decision.erreur;
          if (type === 'admin' && decision.erreur === 'droit_refuse') await effacerPaquetAdmin();
        }
      } else {
        resultat = await remplacer(type, reponse);
      }
    }
    etats.get(type).dernierResultat = resultat;
    return resultat;
  }

  async function remplacer(type, reponse) {
    const paquet = gelerEnProfondeur(reponse.paquet);
    const enregistrement = creerEnregistrement(paquet, maintenant(), { origine, compte: compteCourant() });
    const ecrit = base ? await ecrireAvecUnSecondEssai(enregistrement) : false;
    if (type === 'internes' && origineChangee && ecrit) {
      // Les données de jeu d'une autre origine ne valent plus rien : on les efface, puis la page repart sur le bon paquet.
      origineChangee = false;
      try {
        await effacerLesDonneesDeJeu();
      } catch (erreur) {
        journaliser('effacement des données de jeu', erreur);
      }
      recharger();
      return { resultat: 'remplace', motif: 'origine_changee' };
    }
    if (type === 'internes' && !peutRemplacer()) {
      enAttente = paquet;
      return { resultat: 'en_attente', motif: 'nouvelle_version' };
    }
    appliquer(type, paquet, ecrit);
    return { resultat: 'remplace', motif: 'nouvelle_version' };
  }

  function appliquer(type, paquet, ecrit) {
    const e = etats.get(type);
    if (type === 'internes') enAttente = null;
    e.paquet = paquet;
    e.range = ecrit && !perimee;
    emettreChangement(type, paquet);
  }

  function reprendre() {
    if (!enAttente || !peutRemplacer()) return;
    const paquet = enAttente;
    appliquer('internes', paquet, true);
  }

  function signalerChargement(type, enCours) {
    evenements.dispatchEvent(new CustomEvent('chargement-change', { detail: { type, enCours, dernierResultat: etats.get(type).dernierResultat } }));
  }

  function charger(type = 'internes') {
    if (!TYPES_RANGES.includes(type)) return Promise.reject(Object.assign(new Error('type_non_range'), { code: 'type_non_range' }));
    if (chargementsEnCours.has(type)) return chargementsEnCours.get(type);
    const promesse = chargerUneFois(type).finally(() => {
      chargementsEnCours.delete(type);
      signalerChargement(type, false);
    });
    chargementsEnCours.set(type, promesse);
    signalerChargement(type, true);
    return promesse;
  }

  return {
    pret,
    lirePaquet,
    versionContenuLocale,
    etat,
    charger,
    enCours: (type = 'internes') => chargementsEnCours.has(type),
    enAttente: () => enAttente !== null,
    reprendre,
    effacerPaquetAdmin,
    basePerimee: () => perimee,
    evenements,
  };
}
