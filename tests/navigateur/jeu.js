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
  if (params.get('hasard') === 'fixe') {
    // Hasard fixe (captures reproductibles) : générateur à graine fixe à la place de Math.random.
    let graine = 20271208;
    Math.random = () => { graine = (graine * 1664525 + 1013904223) % 4294967296; return graine / 4294967296; };
  }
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
  // Diagnostic de fluidité sur téléphone : ?diag=1 ajoute un compteur d'images par seconde et des interrupteurs qui coupent un à un les suspects de lenteur.
  if (params.get('diag') === '1' || params.has('coupe')) {
    const COUPURES = [
      ['grain-carte', 'grain de la carte', '.carte-swipe-grain{display:none!important}'],
      ['grain-paillasse', 'grain des paillasses', '.paillasse-claire::after,.paillasse-sombre::before{display:none!important}'],
      ['ombres', 'ombres', '.carte-swipe,.direction::after,.panneau-correction{box-shadow:none!important}'],
      ['will-change', 'will-change de la carte', '.carte-swipe{will-change:auto!important}'],
      ['rayon', 'carte sans découpe arrondie', '.carte-swipe{overflow:visible!important}'],
      ['allumee', 'calques allumés', '.direction-allumee{display:none!important}'],
      ['dessous', 'carte du dessous', '.vue-swipe[data-place="suivante"] .carte-swipe{display:none!important}'],
      ['carte-appli', 'écrans sous le jeu (carte)', '.ecran-onglet,.ecran-page{visibility:hidden!important}'],
    ];
    const style = document.createElement('style');
    document.head.append(style);
    const actives = new Set((params.get('coupe') ?? '').split(',').filter(Boolean));
    style.textContent = COUPURES.filter(([c]) => actives.has(c)).map(([, , r]) => r).join('\n');
    const barre = document.createElement('div');
    barre.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99999;background:rgba(0,0,0,.82);color:#fff;font:12px/1.3 system-ui;padding:6px 8px;display:flex;flex-wrap:wrap;gap:4px;align-items:center';
    const fps = document.createElement('b');
    fps.style.cssText = 'font-size:15px;min-width:92px';
    barre.append(fps);
    for (const [cle, nom, css] of COUPURES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = nom;
      b.style.cssText = `font:12px system-ui;padding:4px 6px;border-radius:6px;border:1px solid #888;background:${actives.has(cle) ? '#2a7' : '#333'};color:#fff`;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (actives.has(cle)) actives.delete(cle); else actives.add(cle);
        b.style.background = actives.has(cle) ? '#2a7' : '#333';
        style.textContent = COUPURES.filter(([c]) => actives.has(c)).map(([, , r]) => r).join('\n');
      });
      barre.append(b);
    }
    if (params.get('diag') === '1') document.body.append(barre);
    let dernier = performance.now();
    let images = [];
    const boucle = (t) => {
      images.push(t - dernier);
      dernier = t;
      if (images.length >= 30) {
        const moy = images.reduce((a, b) => a + b, 0) / images.length;
        fps.textContent = `${Math.round(1000 / moy)} i/s · max ${Math.round(Math.max(...images))} ms`;
        images = [];
      }
      requestAnimationFrame(boucle);
    };
    requestAnimationFrame(boucle);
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

  async function charger(etat, [l, h], { reduit = false, hasard = document.getElementById('hasard').checked } = {}) {
    const fig = document.createElement('figure');
    fig.innerHTML = `<figcaption>${etat} ${l} × ${h}${reduit ? ' (réduit)' : ''}</figcaption><div class="vitrine"><iframe></iframe></div>`;
    const cadre = fig.querySelector('iframe');
    cadre.style.width = `${l}px`; cadre.style.height = `${h}px`; cadre.style.transform = `scale(${ECHELLE})`;
    const vitrine = fig.querySelector('.vitrine');
    vitrine.style.width = `${l * ECHELLE}px`; vitrine.style.height = `${h * ECHELLE}px`;
    document.getElementById('cadres').append(fig);
    await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.src = `jeu.html?cadre=${etat}${reduit ? '&reduit=1' : ''}${hasard ? '&hasard=fixe' : ''}`; });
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
