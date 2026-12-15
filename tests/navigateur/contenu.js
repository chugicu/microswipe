// Page de vérification des lots 107 et 307 : scénarios 20, 21, 22 et 25 (lot 107), K1 à K7 (lot 307) sur la vraie base IndexedDB, dans une base d'essai ; une ligne par scénario, aucune donnée affichée.
// Paramètres : ?seulement=K3 (un seul contrôle, numéro exact) et ?taille=390x844 (cadre du contrôle K5).
import { creerChargeurDeContenu } from '../../client/contenu/chargeur.js';
import { creerMessageSansContenu } from '../../client/contenu/message-sans-contenu.js';
import { creerSourceServeur } from '../../client/contenu/source-serveur.js';
import { sourceFictive } from '../../client/contenu/source-fictive.js';
import { creerEnregistrement } from '../../client/contenu/regles.js';
import { paquetAdminFictif, paquetInternesFictif } from '../../client/donnees-fictives/paquets-fictifs.js';
import { controlerFormeDuPaquet } from '../../client/contenu/forme-du-paquet.js';
import { appelerServeur, definirFournisseurDeSession } from '../../client/reseau/appel-serveur.js';
import { compteCourant, restaurer, sessionCourante } from '../../client/compte/session.js';
import { ouvrirBase } from '../../client/stockage/base-locale.js';
import { MIGRATIONS } from '../../client/stockage/migrations.js';

const NOM_ESSAI = 'microbio-essai-307'; // jamais « microbio »

function supprimerBaseEssai() {
  return new Promise((resolve, reject) => {
    const requete = indexedDB.deleteDatabase(NOM_ESSAI);
    requete.onsuccess = () => resolve();
    requete.onerror = () => reject(requete.error);
    requete.onblocked = () => reject(new Error('suppression bloquée : une connexion est restée ouverte'));
  });
}

const maintenant = () => new Date().toISOString();

function verifier(condition, message) {
  if (!condition) throw new Error(message);
}

const SCENARIOS = [
  {
    numero: 20,
    titre: 'première ouverture : paquet rangé',
    async executer({ ouvrir }) {
      const base = await ouvrir(MIGRATIONS);
      const chargeur = creerChargeurDeContenu({ obtenirBase: async () => base, source: sourceFictive, maintenant });
      const resultat = await chargeur.charger('internes');
      verifier(resultat.resultat === 'remplace', 'le paquet doit être remplacé');
      const enregistrement = await base.lire('contenu', 'internes');
      verifier(enregistrement && enregistrement.versionContenu === chargeur.versionContenuLocale(), 'enregistrement absent');
      verifier(chargeur.etat().range === true, 'le paquet doit être rangé');
    },
  },
  {
    numero: 21,
    titre: 'second chargeur : paquet relu avant tout appel à la source',
    async executer({ ouvrir }) {
      const base = await ouvrir(MIGRATIONS);
      await creerChargeurDeContenu({ obtenirBase: async () => base, source: sourceFictive, maintenant }).charger('internes');
      let appels = 0;
      const source = (...args) => {
        appels += 1;
        return sourceFictive(...args);
      };
      const chargeur = creerChargeurDeContenu({ obtenirBase: async () => base, source, maintenant });
      await chargeur.pret;
      verifier(chargeur.lirePaquet('internes') !== null, 'paquet non relu');
      verifier(appels === 0, 'la source a été appelée avant la relecture');
      const resultat = await chargeur.charger('internes');
      verifier(resultat.resultat === 'a_jour', 'le paquet doit être à jour');
    },
  },
  {
    numero: 22,
    titre: 'source qui rejette : paquet gardé',
    async executer({ ouvrir }) {
      const base = await ouvrir(MIGRATIONS);
      await creerChargeurDeContenu({ obtenirBase: async () => base, source: sourceFictive, maintenant }).charger('internes');
      const source = () => Promise.reject(new Error('essai'));
      const chargeur = creerChargeurDeContenu({ obtenirBase: async () => base, source, maintenant });
      const resultat = await chargeur.charger('internes');
      verifier(resultat.resultat === 'garde' && resultat.motif === 'source_indisponible', 'résultat inattendu');
      verifier(chargeur.lirePaquet('internes') !== null, 'le paquet doit rester');
    },
  },
  {
    numero: 25,
    titre: 'seconde ouverture avec une migration de plus : base-perimee',
    async executer({ ouvrir }) {
      const base = await ouvrir(MIGRATIONS);
      const chargeur = creerChargeurDeContenu({ obtenirBase: async () => base, source: sourceFictive, maintenant });
      await chargeur.charger('internes');
      let signalements = 0;
      chargeur.evenements.addEventListener('base-perimee', () => {
        signalements += 1;
      });
      const migrations = [
        ...MIGRATIONS,
        { version: MIGRATIONS.length + 1, lot: '107', description: 'Essai', etapes: [{ etape: 'creerMagasin', magasin: 'essai-107', cle: 'id' }] },
      ];
      await ouvrir(migrations);
      verifier(signalements === 1, 'base-perimee doit être émis une fois');
      verifier(chargeur.basePerimee() === true, 'basePerimee() doit être vrai');
      verifier(chargeur.lirePaquet('internes') !== null, 'le paquet doit rester lisible');
    },
  },
];

const CTX = { origine: 'serveur', compte: 'compte-A' };
const sourceDeVersion = (version) => async (type) => {
  const paquet = { ...(type === 'admin' ? paquetAdminFictif() : paquetInternesFictif()), versionContenu: version };
  return { ok: true, aJour: false, versionContenu: version, paquet };
};

const PARAMETRES = new URLSearchParams(location.search);

const SCENARIOS_307 = [
  {
    numero: 'K1',
    titre: 'origine changée : paquet du serveur rangé, effacement et rechargement une fois',
    async executer({ ouvrir }) {
      const base = await ouvrir(MIGRATIONS);
      await base.ecrire('contenu', creerEnregistrement(paquetInternesFictif(), maintenant(), { origine: 'fictif' }));
      const journal = [];
      const chargeur = creerChargeurDeContenu({ obtenirBase: async () => base, source: sourceDeVersion(5), maintenant, origine: 'serveur', compteCourant: () => 'compte-A', effacerLesDonneesDeJeu: async () => journal.push('efface'), recharger: () => journal.push('recharge') });
      await chargeur.charger('internes');
      verifier(journal.join() === 'efface,recharge', 'effacement puis rechargement, une fois');
      verifier((await base.lire('contenu', 'internes')).origine === 'serveur', 'origine serveur attendue');
    },
  },
  {
    numero: 'K2',
    titre: 'garde fausse : en attente ; garde vraie : appliqué',
    async executer({ ouvrir }) {
      const base = await ouvrir(MIGRATIONS);
      let garde = true;
      let version = 1;
      const source = (type) => sourceDeVersion(version)(type);
      const chargeur = creerChargeurDeContenu({ obtenirBase: async () => base, source, maintenant, origine: 'serveur', compteCourant: () => 'compte-A', peutRemplacer: () => garde });
      await chargeur.charger('internes');
      let changements = 0;
      chargeur.evenements.addEventListener('contenu-change', () => { changements += 1; });
      garde = false;
      version = 2;
      const resultat = await chargeur.charger('internes');
      verifier(resultat.resultat === 'en_attente', 'en_attente attendu');
      verifier((await base.lire('contenu', 'internes')).versionContenu === 2, 'base à la nouvelle version');
      verifier(chargeur.versionContenuLocale() === 1 && changements === 0, 'paquet en cours inchangé');
      garde = true;
      chargeur.reprendre();
      verifier(chargeur.versionContenuLocale() === 2 && changements === 1, 'paquet appliqué');
    },
  },
  {
    numero: 'K3',
    titre: 'paquet « admin » d\'un autre compte : supprimé après pret',
    async executer({ ouvrir }) {
      const base = await ouvrir(MIGRATIONS);
      await base.ecrire('contenu', creerEnregistrement(paquetAdminFictif(), maintenant(), { origine: 'serveur', compte: 'compte-B' }));
      const chargeur = creerChargeurDeContenu({ obtenirBase: async () => base, source: sourceDeVersion(1), maintenant, origine: 'serveur', compteCourant: () => 'compte-A' });
      await chargeur.pret;
      verifier((await base.lire('contenu', 'admin')) == null, 'enregistrement encore là');
    },
  },
  {
    numero: 'K4',
    titre: 'droit_refuse : paquet « admin » supprimé',
    async executer({ ouvrir }) {
      const base = await ouvrir(MIGRATIONS);
      let refus = false;
      const source = async (type, v) => (refus ? { ok: false, erreur: 'droit_refuse' } : sourceDeVersion(1)(type, v));
      const chargeur = creerChargeurDeContenu({ obtenirBase: async () => base, source, maintenant, origine: 'serveur', compteCourant: () => 'compte-A' });
      await chargeur.charger('admin');
      verifier((await base.lire('contenu', 'admin')) != null, 'paquet « admin » rangé attendu');
      refus = true;
      await chargeur.charger('admin');
      verifier((await base.lire('contenu', 'admin')) == null, 'enregistrement encore là');
    },
  },
  {
    numero: 'K5',
    titre: 'message sans contenu sur la paillasse, trois états, trois cadres',
    sorte: 'mise en page',
    async executer({ ouvrir }) {
      const base = await ouvrir(MIGRATIONS);
      const zone = document.getElementById('zone-k5');
      zone.textContent = '';
      const cadres = [[320, 640], [390, 844], [768, 1024]];
      const demande = PARAMETRES.get('taille');
      const etats = [
        ['chargement', (c) => ({ source: () => new Promise(() => {}), appel: () => {} })],
        ['reseau', () => ({ source: () => Promise.reject(new Error('reseau')) })],
        ['indisponible', () => ({ source: async () => ({ ok: false, erreur: 'reglage_invalide' }) })],
      ];
      for (const [largeur, hauteur] of cadres) {
        if (demande && demande !== `${largeur}x${hauteur}`) continue;
        for (const [nom, fabrique] of etats) {
          const chargeur = creerChargeurDeContenu({ obtenirBase: async () => base, source: fabrique().source, maintenant, origine: 'serveur', compteCourant: () => 'compte-A' });
          chargeur.charger('internes').catch(() => {});
          await chargeur.pret;
          if (nom !== 'chargement') await chargeur.charger('internes').catch(() => {});
          const cadre = document.createElement('div');
          cadre.className = 'carte';
          cadre.style.cssText = `position:relative;width:${largeur}px;height:${hauteur}px;margin:4px;display:inline-block`;
          cadre.dataset.etat = nom;
          zone.append(cadre);
          const message = creerMessageSansContenu({ chargeur, surReessayer: () => {} });
          message.element.classList.add('carte-sans-contenu');
          cadre.append(message.element);
          message.mettreAJour();
          const texte = message.element.querySelector('.ecran-vide-texte');
          verifier(texte && texte.textContent.length > 0, `${nom} : texte absent`);
          verifier(message.element.querySelector('svg') !== null, `${nom} : icône absente`);
          verifier((message.element.querySelector('.bouton-secondaire') !== null) === (nom !== 'chargement'), `${nom} : bouton attendu seulement hors chargement`);
          const boite = cadre.getBoundingClientRect();
          for (const enfant of message.element.querySelectorAll('*')) {
            const r = enfant.getBoundingClientRect();
            verifier(r.left >= boite.left - 0.5 && r.right <= boite.right + 0.5, `${nom} ${largeur} : déborde`);
          }
        }
      }
    },
  },
  {
    numero: 'K6',
    titre: '« Réessayer » : clavier, toucher, désactivé pendant le chargement, message disparu au succès',
    async executer({ ouvrir }) {
      const base = await ouvrir(MIGRATIONS);
      let reponse = 'refus';
      const source = async (type, v) => (reponse === 'refus' ? { ok: false, erreur: 'occupe' } : sourceDeVersion(1)(type, v));
      const chargeur = creerChargeurDeContenu({ obtenirBase: async () => base, source, maintenant, origine: 'serveur', compteCourant: () => 'compte-A' });
      await chargeur.charger('internes');
      let appels = 0;
      const message = creerMessageSansContenu({ chargeur, surReessayer: () => { appels += 1; return chargeur.charger('internes'); } });
      document.getElementById('zone-k6').replaceChildren(message.element);
      const bouton = message.element.querySelector('.bouton-secondaire');
      verifier(bouton !== null, 'bouton « Réessayer » attendu');
      bouton.focus();
      bouton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      bouton.click();
      verifier(appels >= 1, 'la doublure doit être appelée');
      verifier(message.element.querySelector('.bouton-secondaire')?.disabled !== false, 'désactivé pendant le chargement');
      await chargeur.charger('internes');
      reponse = 'ok';
      await chargeur.charger('internes');
      message.mettreAJour();
      verifier(message.element.children.length === 0, 'le message doit disparaître');
      message.detruire();
    },
  },
  {
    numero: 'K7',
    titre: 'vrai module d\'appel et serveur de test (session de l\'auteur requise)',
    async executer() {
      // La page ne passe pas par le démarrage du compte : elle relit la session partagée et la confie au module d'appel, comme client/compte/demarrage.js.
      restaurer();
      definirFournisseurDeSession(() => sessionCourante()?.jeton ?? null);
      if (!compteCourant()) throw new Error('aucune session : contrôle sauté');
      const source = creerSourceServeur({ appelerServeur });
      const debut = performance.now();
      const premiere = await source('internes', null);
      verifier(premiere.ok === true && premiere.aJour === false, 'paquet attendu');
      verifier(controlerFormeDuPaquet(premiere.paquet).length === 0, 'paquet mal formé');
      const duree = Math.round(performance.now() - debut);
      const suite = await source('internes', premiere.versionContenu);
      verifier(suite.ok === true && suite.aJour === true, 'aJour attendu');
      const lignes = Object.fromEntries(Object.entries(premiere.paquet).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length]));
      document.getElementById('k7').textContent = `ok ; version ${premiere.versionContenu} ; ${duree} ms ; lignes ${JSON.stringify(lignes)}`;
    },
  },
];

async function lancerUn(scenario) {
  const ouvertes = [];
  const contexte = {
    async ouvrir(migrations) {
      const base = await ouvrirBase({ nom: NOM_ESSAI, migrations });
      ouvertes.push(base);
      return base;
    },
  };
  await supprimerBaseEssai();
  try {
    await scenario.executer(contexte);
  } finally {
    for (const base of ouvertes) await base.fermer().catch(() => {});
    await supprimerBaseEssai();
  }
}

async function lancer() {
  const liste = document.getElementById('resultats');
  liste.textContent = '';
  let reussis = 0;
  const seul = PARAMETRES.get('seulement');
  const tous = [...SCENARIOS, ...SCENARIOS_307].filter((sc) => !seul || String(sc.numero) === seul);
  for (const scenario of tous) {
    const ligne = document.createElement('li');
    try {
      await lancerUn(scenario);
      ligne.textContent = `${scenario.numero}. ${scenario.titre} : réussi`;
      reussis += 1;
    } catch (erreur) {
      const saute = erreur && erreur.message && erreur.message.includes('contrôle sauté');
      ligne.textContent = `${scenario.numero}. ${scenario.titre} : ${saute ? 'SAUTÉ' : 'ÉCHEC'} (${erreur && erreur.message ? erreur.message : 'erreur'})`;
    }
    liste.append(ligne);
  }
  document.getElementById('resume').textContent = `${reussis} scénarios réussis sur ${tous.length}`;
}

document.getElementById('lancer').addEventListener('click', lancer);
