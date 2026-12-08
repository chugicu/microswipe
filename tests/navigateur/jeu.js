// Page de vérification du lot 204 (contrôles 17 à 31) : l'appli (navigation, carte, fiche, jeu) dans cinq cadres, sur les états fictifs de jeu-etats.js.
// Sans paramètre : la page de contrôle. Avec ?cadre=<état> : l'appli seule, avec une source d'essai et un journal de ce qui est émis.
import { ETATS_DU_JEU, sourceDEssaiDuJeu } from './jeu-etats.js';

const params = new URLSearchParams(location.search);

if (params.has('cadre')) {
  document.body.classList.add('cadre');
  if (params.get('reduit') === '1') {
    // Mouvement réduit émulé : seule la requête prefers-reduced-motion répond « oui ».
    const natif = window.matchMedia.bind(window);
    window.matchMedia = (q) => (q.includes('prefers-reduced-motion') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : natif(q));
  }
  const cle = params.get('cadre');
  const { installerMatieres } = await import('../../client/design/matieres.js');
  const { afficherLaNavigation } = await import('../../client/navigation/demarrage.js');
  const { demarrerOrientation, evenements: evenementsOrientation } = await import('../../client/coquille/orientation.js');
  const { definirSourceDeLaCarte, lireLaSource } = await import('../../client/carte/source.js');
  const fiche = await import('../../client/fiche/fiche-du-niveau.js');
  const jeu = await import('../../client/jeu/ecran/lancement.js');
  const ecran = await import('../../client/jeu/ecran/ecran-de-jeu.js');
  const { emetteurDuJeu } = await import('../../client/jeu/moteur/evenements.js');

  installerMatieres();
  const mesures = { largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'portrait-primary', largeurFenetre: innerWidth, hauteurFenetre: innerHeight };
  let notifier = () => {};
  demarrerOrientation({ lireMesures: () => ({ ...mesures, largeurFenetre: innerWidth, hauteurFenetre: innerHeight }), ecouter: (fn) => { notifier = fn; } });
  definirSourceDeLaCarte(sourceDEssaiDuJeu(cle));
  afficherLaNavigation(document.getElementById('appli'), {
    etatDeLInstallation: () => ({ installee: false, moyen: 'aucun' }),
    lancerInstallationNative: async () => 'refusee',
    evenementsDInstallation: new EventTarget(),
    accueilTermine: Promise.resolve(),
  });
  fiche.demarrerFiche();
  const instance = jeu.demarrerJeu();

  // Journal de tout ce qu'émettent le moteur et l'écran, et des annonces.
  const journal = { reponses: [], fins: [], evenements: [], annonces: [], erreurs: [] };
  emetteurDuJeu.abonnerAuxReponses((e) => journal.reponses.push(e));
  emetteurDuJeu.abonnerAuxFinsDePartie((e) => journal.fins.push(e));
  for (const nom of Object.keys(ecran.EVENEMENTS_DU_JEU)) ecran.evenementsDuJeu.addEventListener(nom, (e) => journal.evenements.push({ nom, detail: e.detail }));
  window.addEventListener('error', (e) => journal.erreurs.push(String(e.message)));
  new MutationObserver(() => {
    for (const a of document.querySelectorAll('.annonce')) if (!a.dataset.note) { a.dataset.note = '1'; journal.annonces.push(a.textContent); }
  }).observe(document.body, { childList: true, subtree: true });

  const etat = ETATS_DU_JEU[cle];

  // Page d'essai sur téléphone : ?auto=1 ouvre la partie sans passer par la carte ; ?apparence=sombre choisit l'apparence sombre.
  if (params.has('apparence')) ecran.definirApparenceDuJeu(params.get('apparence'));
  if (params.get('auto') === '1') {
    fiche.ouvrirFicheDuPoint({ niveau: etat.niveau, monde: etat.monde, type: 'normal', element: null });
    const attendre = async (cond) => { for (let i = 0; i < 100 && !cond(); i += 1) await new Promise((r) => setTimeout(r, 50)); };
    await attendre(() => document.querySelector('.fiche-jouer'));
    await new Promise((r) => setTimeout(r, 450));
    document.querySelector('.fiche-jouer')?.click();
  }
  window.controles = {
    journal,
    etat,
    instance,
    lireLaSource,
    // Ouvre la fiche du niveau de l'état, comme un toucher sur la carte.
    ouvrirLaFiche: () => fiche.ouvrirFicheDuPoint({ niveau: etat.niveau, monde: etat.monde, type: 'normal', element: null }),
    retour: () => window.dispatchEvent(new PopStateEvent('popstate', { state: null })),
    orientation(bloquee) {
      Object.assign(mesures, bloquee ? { typeOrientation: 'landscape-primary' } : { typeOrientation: 'portrait-primary' });
      notifier();
    },
    // Émet l'événement d'orientation tel quel (contrôle 27), sans passer par les mesures.
    emettreOrientation: (bloquee) => evenementsOrientation.dispatchEvent(new CustomEvent('orientation-change', { detail: { bloquee } })),
    quitterLaPartie: ecran.quitterLaPartie,
  };
} else {
  document.body.classList.add('controle');
  const TAILLES = [[320, 640], [390, 844], [600, 960], [768, 1024], [1180, 820]];
  const ECHELLE = 0.3;
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const select = document.getElementById('etat');
  for (const [cle, e] of Object.entries(ETATS_DU_JEU)) select.append(new Option(e.libelle, cle));
  select.value = 'deux';
  const pageDeControles = import('./jeu-controles.js');

  async function charger(etat, [l, h], { reduit = false } = {}) {
    const fig = document.createElement('figure');
    fig.innerHTML = `<figcaption>${etat} ${l} × ${h}${reduit ? ' (réduit)' : ''}</figcaption><div class="vitrine"><iframe></iframe></div>`;
    const cadre = fig.querySelector('iframe');
    cadre.style.width = `${l}px`; cadre.style.height = `${h}px`; cadre.style.transform = `scale(${ECHELLE})`;
    const vitrine = fig.querySelector('.vitrine');
    vitrine.style.width = `${l * ECHELLE}px`; vitrine.style.height = `${h * ECHELLE}px`;
    document.getElementById('cadres').append(fig);
    await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.src = `jeu.html?cadre=${etat}${reduit ? '&reduit=1' : ''}`; });
    for (let i = 0; i < 100 && !cadre.contentWindow.controles; i += 1) await pause(50);
    fig.scrollIntoView({ block: 'center' });
    await pause(300);
    const w = cadre.contentWindow;
    return { cadre, fig, w, d: w.document, l, h, c: w.controles, supprimer: () => fig.remove() };
  }

  const resultats = document.getElementById('resultats');
  const resume = document.getElementById('resume');
  let ok = 0;
  let ko = 0;
  const noter = (nom, reussi, detail = '') => {
    const li = document.createElement('li');
    li.className = reussi ? 'ok' : 'ko';
    li.textContent = `${nom}${detail ? ` : ${detail}` : ''}`;
    resultats.append(li);
    if (reussi) ok += 1; else ko += 1;
    resume.textContent = `${ok} réussis, ${ko} en échec`;
  };

  document.getElementById('lancer').addEventListener('click', async () => {
    delete document.body.dataset.fini;
    ok = 0; ko = 0;
    resultats.replaceChildren();
    document.getElementById('cadres').replaceChildren();
    const { controler } = await pageDeControles;
    await controler({ charger, noter, TAILLES, reduit: document.getElementById('reduit').checked, pause });
    document.body.dataset.fini = '1';
  });

  // Pour regarder un état dans les cinq cadres (captures), partie lancée.
  document.getElementById('voir').addEventListener('click', async () => {
    document.getElementById('cadres').replaceChildren();
    const { lancerLaPartie } = await pageDeControles;
    for (const taille of TAILLES) {
      const f = await charger(select.value, taille, { reduit: document.getElementById('reduit').checked });
      await lancerLaPartie(f).catch(() => {});
    }
  });
}
