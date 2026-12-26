// Arrivée du compte : copie locale de l'accord, étapes à l'écran, envois au serveur et relecture en arrière-plan (lot-312.md § 6.10).
import { appelerServeur } from '../reseau/appel-serveur.js';
import { compteCourant } from '../compte/session.js';
import { creerDepotDesPreferences } from '../vibration/depot-indexeddb.js';
import { ouvrirFiche } from '../design/fiche.js';
import { annoncer } from '../design/annonce.js';
import { creerEcransDArrivee } from './ecrans.js';
import { ajouterLignesDArrivee } from './profil.js';
import {
  CLE_ARRIVEE, VERSION_DE_LA_NOTICE, copieLocale, copieLocaleValable, etapesDArrivee, texteDeLErreur,
} from './regles.js';

// Une réponse ok sans état d'arrivée (serveur plus ancien, ligne en double) n'est pas exploitable.
const arriveeLisible = (reponse) => reponse?.ok === true && reponse.arrivee !== null && typeof reponse.arrivee === 'object';

export function creerArrivee(dependances) {
  const d = {
    appelerServeur: null,
    compteCourant: null,
    lirePreference: null,
    ecrirePreference: null,
    evenements: null, // ceux de la session ; absents quand le démarrage du compte recharge lui-même
    recharger: () => {},
    deconnecter: () => {},
    rafraichirProfil: () => {},
    attendreLibre: async () => {}, // résolue quand aucun écran du compte, ni « Compte créé », ni l'accueil ne gêne
    ecrans: null,
    ...dependances,
  };
  let connu = null; // état d'arrivée du compte, tel que le serveur ou la copie l'a donné
  let promesse = null;
  let enCours = false;
  let arrete = false;
  let envois = 0;
  let recharge = false;

  const surChangementDeSession = () => {
    if (!enCours || recharge) return;
    recharge = true;
    d.recharger();
  };
  d.evenements?.addEventListener('deconnexion', surChangementDeSession);
  d.evenements?.addEventListener('session-change', surChangementDeSession);

  // La copie n'est qu'un confort : sans elle, l'ouverture suivante interroge le serveur.
  async function lireCopie() {
    try {
      return await d.lirePreference(CLE_ARRIVEE);
    } catch {
      return undefined;
    }
  }
  async function ecrire(ligne) {
    try {
      await d.ecrirePreference(ligne);
    } catch {
      console.error('arrivee : copie non écrite');
    }
  }
  async function garderSiFaite(compte) {
    if (etapesDArrivee(connu, VERSION_DE_LA_NOTICE).length === 0) await ecrire(copieLocale(compte, connu));
  }

  async function envoyer(action, corps) {
    const compte = d.compteCourant();
    let reponse;
    try {
      reponse = await d.appelerServeur(action, corps);
    } catch (erreur) {
      return { ok: false, cle: texteDeLErreur(erreur) };
    }
    if (!arriveeLisible(reponse)) return { ok: false, cle: texteDeLErreur(reponse?.erreur) };
    envois += 1;
    connu = reponse.arrivee;
    await garderSiFaite(compte);
    return { ok: true };
  }

  const envoyerAccord = () => envoyer('consentir', { version: VERSION_DE_LA_NOTICE });
  const envoyerClassement = (classement, pseudo) => envoyer('reglerClassement', classement === 'oui' ? { classement, pseudo } : { classement });

  // Aucun écran ne s'affiche tant que la place n'est pas libre (un verrou affiché serait remplacé, donc sauté).
  async function montrer(afficher) {
    await d.attendreLibre();
    return afficher();
  }
  const deconnecter = () => {
    d.deconnecter();
    surChangementDeSession();
  };

  // Lit le profil, avec « Réessayer » tant que la réponse manque.
  async function lireLeProfil(compte) {
    for (;;) {
      await montrer(() => d.ecrans.afficherChargement());
      let cle;
      try {
        const reponse = await d.appelerServeur('profil');
        if (arriveeLisible(reponse) && reponse.idCompte === compte) return reponse.arrivee;
        cle = 'erreurServeur';
      } catch {
        cle = 'horsLigne';
      }
      await montrer(() => new Promise((reessayer) => d.ecrans.afficherErreur({ cle, surReessayer: reessayer, surDeconnexion: deconnecter })));
    }
  }

  function passerLaNotice() {
    const changee = Number.isInteger(connu.versionNotice);
    return new Promise((accepte) => {
      const notice = () => d.ecrans.afficherNotice({
        changee,
        surAccepter: async () => {
          const retour = await envoyerAccord();
          if (retour.ok) accepte();
          return retour;
        },
        surRefuser: () => d.ecrans.afficherRefus({ surRelire: notice, surDeconnexion: deconnecter }),
      });
      montrer(notice);
    });
  }

  function passerLeClassement() {
    return new Promise((choisi) => {
      montrer(() => d.ecrans.afficherClassement({
        surChoix: async (classement, pseudo) => {
          const retour = await envoyerClassement(classement, pseudo);
          if (retour.ok) choisi();
          return retour;
        },
      }));
    });
  }

  // Après une ouverture sur la copie : le serveur est relu sans être attendu, et ne fait jamais reposer une question en pleine session.
  async function relire(compte) {
    const avant = envois;
    let reponse;
    try {
      reponse = await d.appelerServeur('profil');
    } catch {
      return;
    }
    // Un envoi fait depuis Profil pendant la relecture est plus récent qu'elle.
    if (arrete || envois !== avant || !arriveeLisible(reponse) || reponse.idCompte !== compte) return;
    const relu = reponse.arrivee;
    if (etapesDArrivee(relu, VERSION_DE_LA_NOTICE).includes('notice')) {
      await ecrire({ cle: CLE_ARRIVEE });
      return;
    }
    if (relu.classement === connu.classement && relu.pseudo === connu.pseudo) return;
    connu = relu;
    await ecrire(copieLocale(compte, connu));
    d.rafraichirProfil();
  }

  async function faire() {
    enCours = true;
    const compte = d.compteCourant();
    const copie = await lireCopie();
    if (copieLocaleValable(copie, compte, VERSION_DE_LA_NOTICE)) {
      connu = copie;
      enCours = false;
      relire(compte);
      return;
    }
    connu = await lireLeProfil(compte);
    const etapes = etapesDArrivee(connu, VERSION_DE_LA_NOTICE);
    if (etapes.length === 0) await ecrire(copieLocale(compte, connu));
    if (etapes.includes('notice')) await passerLaNotice();
    // Relu après l'accord : un classement déjà choisi n'est pas redemandé.
    if (etapesDArrivee(connu, VERSION_DE_LA_NOTICE).includes('classement')) await passerLeClassement();
    d.ecrans.retirer();
    enCours = false;
  }

  return {
    arriveePrete() {
      promesse ??= faire();
      return promesse;
    },
    etat: () => connu,
    classementVisible: () => connu?.classement === 'oui' && Boolean(connu.pseudo),
    envoyerAccord,
    envoyerClassement,
    arreter() {
      arrete = true;
      d.evenements?.removeEventListener('deconnexion', surChangementDeSession);
      d.evenements?.removeEventListener('session-change', surChangementDeSession);
    },
  };
}

let instance = null;

// Instance de l'appli, branchée par le démarrage du compte, qui fournit le calque et l'attente. Rend { arriveePrete, ajouterLignes }.
export function demarrerArrivee({ calque, ...dependances }) {
  const depot = creerDepotDesPreferences();
  instance = creerArrivee({
    appelerServeur,
    compteCourant,
    lirePreference: (cle) => depot.lire(cle),
    ecrirePreference: (ligne) => depot.ecrire(ligne),
    ecrans: creerEcransDArrivee({ calque }),
    ...dependances,
  });
  const courante = instance;
  return {
    arriveePrete: () => courante.arriveePrete(),
    ajouterLignes: ({ ajouterLigneProfil, rafraichirProfil }) => ajouterLignesDArrivee({
      arrivee: courante, ajouterLigneProfil, rafraichirProfil, ouvrirFiche, annoncer,
    }),
  };
}

// Pour le lot 409 : le classement ne se montre qu'à qui y apparaît.
export function classementVisible() {
  return instance?.classementVisible() ?? false;
}
