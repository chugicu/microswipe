// Page de vérification du lot 310 (contrôles E1 à E4) : l'état du serveur appliqué à la vraie progression, à la vraie carte animée et au vrai bestiaire, sur une base d'essai.
// Synchroniseur, garde et origine sont des doublures ; navigation, animateur et boutons de l'écran de fin sont ceux de l'appli. ?seulement=E3, ?auto=1 ; ?cadre=1 : l'appli d'essai (iframe). Aucun contenu médical.
import { MIGRATIONS } from '../../client/stockage/migrations.js';
import { ouvrirBase } from '../../client/stockage/base-locale.js';

const NOM = 'microbio-essai-310';
const COMPTE = 'compte-A';
const params = new URLSearchParams(location.search);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const ligne = (niveau, surcharge = {}) => ({ niveau, etoiles: 1, meilleurScore: 0.7, tentatives: 1, reussites: 1, derniereReussite: '2027-01-12T14:00:00.000Z', ...surcharge });

if (params.has('cadre')) await monterLAppli();
else await monterLesControles();

async function monterLAppli() {
  document.body.classList.add('cadre');
  const [
    { carteAuRepos, demarrerAnimationsDeLaCarte, surCarteAuRepos }, { definirSourceDeLaCarte }, { gelerEnProfondeur }, { paquetInternesFictif }, { installerMatieres }, { demarrerEtatDeLInterne },
    { registreDesMecaniques }, { creerActionsDeFin }, { emetteurDuJeu }, { indexerPaquet }, { afficherLaNavigation }, routeur, { creerDepotIndexedDB }, { creerProgression, preparerPourLeChemin },
    { creerDepotDuBestiaire }, { creerEcranCollection }, { installerFioles }, { creerBestiaire },
  ] = await Promise.all([
    '../../client/carte/animations.js', '../../client/carte/source.js', '../../client/contenu/regles.js', '../../client/donnees-fictives/paquets-fictifs.js', '../../client/design/matieres.js', '../../client/etat/demarrage.js',
    '../../client/jeu/ecran/mecaniques.js', '../../client/jeu/fin/regles-fin.js', '../../client/jeu/moteur/evenements.js', '../../client/jeu/moteur/lecture.js', '../../client/navigation/demarrage.js', '../../client/navigation/routeur.js',
    '../../client/progression/depot-indexeddb.js', '../../client/progression/suivi.js',
    '../../client/bestiaire/depot-indexeddb.js', '../../client/bestiaire/ecran-collection.js', '../../client/bestiaire/fioles.js', '../../client/bestiaire/suivi.js',
    '../../client/jeu/swipe/swipe.js', '../../client/jeu/qcu/qcu.js', '../../client/jeu/qcm/qcm.js', '../../client/jeu/tri/tri.js',
  ].map((m) => import(m)));

  const base = await ouvrirBase({ nom: NOM, migrations: MIGRATIONS });
  const obtenirBase = async () => base;
  let index = params.get('cadre') === 'sans-paquet' ? null : indexerPaquet(gelerEnProfondeur(paquetInternesFictif()));
  let libre = true;
  const liberations = [];
  const evenementsDeLIndex = new EventTarget();
  const ecouterIndex = (fn) => { evenementsDeLIndex.addEventListener('index-change', fn); return () => evenementsDeLIndex.removeEventListener('index-change', fn); };
  const synchroniseur = { evenements: new EventTarget() };
  const communs = { emetteur: emetteurDuJeu, compteCourant: () => COMPTE, lireIndex: () => index };

  installerMatieres();
  installerFioles(document);
  const progression = creerProgression({
    ...communs, depot: creerDepotIndexedDB({ obtenirBase }), ecouterIndex, preparer: (i, id) => preparerPourLeChemin(i, id, registreDesMecaniques()),
    etatDeLInstallation: () => ({ installee: true, moyen: 'aucun' }),
  });
  const bestiaire = creerBestiaire({ ...communs, depot: creerDepotDuBestiaire({ obtenirBase }) });
  await Promise.all([progression.pret, bestiaire.pret]);
  definirSourceDeLaCarte(progression.source);
  demarrerAnimationsDeLaCarte();
  routeur.definirEcran('collection', creerEcranCollection({ bestiaire, lireIndex: () => index, evenementsDeLIndex, ouvrirFicheDEspece: () => {} }));
  afficherLaNavigation(document.getElementById('appli'), { etatDeLInstallation: () => ({ installee: true, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });
  demarrerEtatDeLInterne({
    synchroniseur, progression, bestiaire, origineDuContenu: () => 'serveur', compteCourant: () => COMPTE, peutAppliquer: () => libre && carteAuRepos(), surCarteAuRepos, surLiberation: (fn) => liberations.push(fn), ecouterIndex,
  });

  // Tout ce qui s'anime dans la carte, noté à la source : « rôle niveau », l'un par animation.
  const animations = [];
  const animer = Element.prototype.animate;
  Element.prototype.animate = function noterEtAnimer(...arguments_) {
    if (this.closest('.carte') && !this.classList.contains('carte-plateau')) animations.push(`${this.getAttribute('class')} ${this.closest('.carte-point')?.dataset.niveau ?? ''}`.trim());
    return animer.apply(this, arguments_);
  };
  const liberer = () => { libre = true; liberations.forEach((fn) => fn()); };
  let actions = null;
  let partieN = 0;
  window.essai = {
    animations,
    envoyer: (detail) => synchroniseur.evenements.dispatchEvent(new CustomEvent('sync-terminee', { detail: { compte: COMPTE, progression: null, rencontres: null, ...detail } })),
    garde: (valeur) => { libre = valeur; },
    liberer,
    chargerLePaquet: () => { index = indexerPaquet(gelerEnProfondeur(paquetInternesFictif())); evenementsDeLIndex.dispatchEvent(new Event('index-change')); },
    // Une partie de campagne jusqu'à l'écran de fin ; « continuer » est celui de l'appli : libérer, puis la carte redevient visible à la fin de la fermeture.
    finirUnePartie({ niveau, etoiles, score }) {
      libre = false;
      const ecran = routeur.ouvrirEcranEnfant({ libelle: 'Fin fictive', contenu: document.createElement('div'), sansEntree: true });
      partieN += 1;
      emetteurDuJeu.emettreFinDePartie({ partie: `p${String(partieN).padStart(9, '0')}`, mode: 'campagne', niveau, type: 'normal', questionsDeLaPartie: 3, score, etoiles, reussi: true, modeTest: false, resultats: [] });
      actions = creerActionsDeFin({ liberer, lancer: () => {}, fermerEcran: ecran.fermer, service: { fermer() {} } });
    },
    continuer: () => actions.continuer(),
    points: () => Object.fromEntries(progression.etatDeLaCarte().mondes.flatMap((m) => [...m.niveaux, ...(m.boss ? [m.boss] : [])]).map((n) => [n.niveau, `${n.etat} ${n.etoiles ?? 0}`])),
    dessin: () => Object.fromEntries([...document.querySelectorAll('.carte-point')].map((p) => [p.dataset.niveau, p.outerHTML])),
    ouvrirLaCollection: () => routeur.ouvrirOnglet('collection'),
    ecrire: (magasin, l) => base.ecrire(magasin, l),
    lireTout: (magasin) => base.lireTout(magasin, { prefixe: [COMPTE] }),
    niveauxJoues: async () => (await base.lire('bestiaire-niveaux', COMPTE))?.niveaux ?? [],
    fermer: () => base.fermer(),
  };
}

async function monterLesControles() {
  const cadre = document.getElementById('cadre');
  const attend = (cond, message) => { if (!cond) throw new Error(message); };
  const e = () => cadre.contentWindow.essai;
  const egal = (a, b, quoi) => attend(JSON.stringify(a) === JSON.stringify(b), `${quoi} : ${JSON.stringify(a)} au lieu de ${JSON.stringify(b)}`);

  async function charger(sorte = '1') {
    if (e()) await e().fermer();
    await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.src = `etat.html?cadre=${sorte}&n=${Math.random()}`; });
    for (let i = 0; i < 200 && !e(); i += 1) await pause(50);
    attend(e(), "l'appli d'essai ne s'ouvre pas");
    await pause(900); // la caméra posée
  }
  async function effacer() {
    if (e()) await e().fermer();
    await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.src = 'about:blank'; });
    await new Promise((r) => { const q = indexedDB.deleteDatabase(NOM); q.onsuccess = r; q.onerror = r; q.onblocked = r; });
  }
  // Le retour à la carte après une partie du niveau 1 à une étoile ; rend ce qui s'est animé.
  async function retourALaCarte({ detail = null, pendant = false } = {}) {
    await effacer();
    await charger();
    e().finirUnePartie({ niveau: 'NIV-0001', etoiles: 1, score: 0.7 });
    await pause(50);
    const avant = JSON.stringify(e().points());
    if (detail && !pendant) e().envoyer(detail);
    await pause(100);
    attend(JSON.stringify(e().points()) === avant, "appliqué avant de quitter l'écran de fin");
    e().animations.length = 0;
    e().continuer();
    await pause(900); // en plein enchaînement
    attend(e().points()['NIV-0001'] === 'reussi 1', "appliqué pendant l'animation");
    if (detail && pendant) e().envoyer(detail);
    await pause(200);
    attend(e().points()['NIV-0001'] === 'reussi 1', "appliqué pendant l'animation");
    await pause(2900);
    return [...e().animations].sort();
  }

  const CONTROLES = {
    E1: ['Base vide, deux niveaux réussis au serveur ; toujours là après rechargement', async () => {
      await charger();
      attend(e().points()['NIV-0001'] === 'ouvert 0', 'départ vide');
      e().envoyer({ progression: [ligne('NIV-0001'), ligne('NIV-0002', { etoiles: 2 })] });
      await pause(150);
      for (let tour = 0; tour < 2; tour += 1) {
        egal([e().points()['NIV-0001'], e().points()['NIV-0002']], ['reussi 1', 'reussi 2'], 'niveaux');
        attend(e().points()['NIV-0003'].startsWith('ouvert'), 'niveau suivant ouvert');
        if (tour === 0) await charger();
      }
    }],
    E2: ['3 étoiles ici, 2 au serveur : 3 étoiles', async () => {
      await charger();
      await e().ecrire('progression', { compte: COMPTE, ...ligne('NIV-0001', { etoiles: 3, meilleurScore: 1 }) });
      await charger();
      e().envoyer({ progression: [ligne('NIV-0001', { etoiles: 2, tentatives: 6 })] });
      await pause(150);
      attend(e().points()['NIV-0001'] === 'reussi 3', e().points()['NIV-0001']);
      egal((await e().lireTout('progression')).map((l) => [l.etoiles, l.tentatives]), [[3, 6]], 'ligne');
    }],
    E3: ["Pendant une partie : rien ne bouge ; ensuite appliqué, sans rien ajouter à l'animation de la carte", async () => {
      await charger();
      e().garde(false);
      e().envoyer({ progression: [ligne('NIV-0001')] });
      await pause(100);
      attend(e().points()['NIV-0001'] === 'ouvert 0', 'appliqué pendant la partie');
      e().animations.length = 0;
      e().liberer();
      await pause(300);
      attend(e().points()['NIV-0001'] === 'reussi 1', 'non appliqué à la libération');
      egal([...e().animations], [], 'animations sans partie finie');

      const temoin = await retourALaCarte();
      attend(temoin.length > 0, "le témoin ne s'anime pas");
      const memeTelephone = await retourALaCarte({ detail: { progression: [ligne('NIV-0001', { derniereReussite: '' })] } });
      egal(memeTelephone, temoin, 'un seul téléphone');
      // Un second téléphone a joué entre-temps : même niveau à 3 étoiles, et les deux suivants.
      const autre = await retourALaCarte({ detail: { progression: [ligne('NIV-0001', { etoiles: 3 }), ligne('NIV-0002'), ligne('NIV-0003')] } });
      egal([e().points()['NIV-0001'], e().points()['NIV-0003']], ['reussi 3', 'reussi 1'], 'appliqué après le retour');
      egal(autre, temoin, 'second téléphone');
      const enPleine = await retourALaCarte({ pendant: true, detail: { progression: [ligne('NIV-0001', { etoiles: 3 }), ligne('NIV-0002')] } });
      attend(e().points()['NIV-0001'] === 'reussi 3', "reçu pendant l'animation : non appliqué après");
      egal(enPleine, temoin, "reçu pendant l'animation");
    }],
    E4: ['Rencontres reçues avant le paquet, puis paquet chargé : fioles pleines', async () => {
      await charger('sans-paquet');
      e().ouvrirLaCollection();
      e().envoyer({ rencontres: ['1:1', '20:3', '10:3'] });
      await pause(150);
      egal(await e().lireTout('bestiaire'), [], 'rien sans paquet');
      e().chargerLePaquet();
      await pause(300);
      const pleines = cadre.contentDocument.querySelectorAll('.collection .fiole-bouton');
      attend(pleines.length > 0 && pleines.length === (await e().lireTout('bestiaire')).length, `${pleines.length} fioles pleines`);
      egal(await e().niveauxJoues(), ['NIV-0001', 'NIV-0003'], 'niveaux joués');
    }],
  };

  const choix = document.getElementById('choix');
  for (const [id, [titre]] of Object.entries(CONTROLES)) choix.append(new Option(`${id} — ${titre}`, id));
  async function tout(ids) {
    document.getElementById('resultats').replaceChildren();
    let bons = 0;
    for (const id of ids) {
      const li = document.createElement('li');
      try {
        await effacer();
        await CONTROLES[id][1]();
        bons += 1;
        li.className = 'ok';
        li.textContent = `${id} — ${CONTROLES[id][0]}`;
      } catch (erreur) {
        li.className = 'ko';
        li.textContent = `${id} — ${CONTROLES[id][0]} : ${erreur.message}`;
      }
      document.getElementById('resultats').append(li);
    }
    await effacer();
    document.getElementById('resume').textContent = `${bons} / ${ids.length}`;
  }
  const gestes = {
    garde: () => e().garde(false),
    envoyer: () => e().envoyer({ progression: [ligne('NIV-0001'), ligne('NIV-0002', { etoiles: 2 })], rencontres: ['1:1', '20:3'] }),
    liberer: () => e().liberer(),
    paquet: () => e().chargerLePaquet(),
  };
  for (const b of document.querySelectorAll('[data-geste]')) b.addEventListener('click', async () => { if (!e()) await charger('sans-paquet'); gestes[b.dataset.geste](); });
  document.getElementById('lancer').addEventListener('click', () => tout([choix.value]));
  document.getElementById('tout').addEventListener('click', () => tout(Object.keys(CONTROLES)));
  if (params.get('seulement')) tout([params.get('seulement')]);
  else if (params.get('auto') === '1') tout(Object.keys(CONTROLES));
}
