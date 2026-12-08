// Page de vérification du lot 202 (contrôles 16 à 26) : la carte dans cinq cadres, sur les états fictifs de carte-etats.js.
// Sans paramètre : la page de contrôle. Avec ?cadre=<état> : la carte seule, comme dans l'appli (doublures de la navigation).
import { ETATS_FICTIFS, sourceDEssai } from './carte-etats.js';

const params = new URLSearchParams(location.search);

if (params.has('cadre')) {
  document.body.classList.add('cadre');
  if (params.get('reduit') === '1') {
    // Mouvement réduit émulé : seule la requête prefers-reduced-motion répond « oui » (la feuille de style est vérifiée à part).
    const natif = window.matchMedia.bind(window);
    window.matchMedia = (q) => (q.includes('prefers-reduced-motion') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : natif(q));
  }
  // Essai de saccade sur téléphone : ?sans=flous,ombres,... coupe une famille d'effets pour trouver laquelle pèse (voir la page carte-essai.html).
  const FAMILLES = {
    flous: '.carte *, .carte *::before, .carte *::after { filter: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }',
    ombres: '.carte *, .carte *::before, .carte *::after { box-shadow: none !important; text-shadow: none !important; }',
    grain: 'body *::before, body *::after { filter: none !important; }',
    portees: '.carte *:not(.boite-ombre) { filter: none !important; }',
    flou: '.boite-ombre { filter: none !important; } .carte *, .carte *::before { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }',
    objetsombres: '.objet-de-paillasse { filter: none !important; }',
    strie: '.carte-strie { display: none !important; }',
    objets: '.carte-objet, .carte-objet-pile { display: none !important; }',
    anim: '.carte *, .carte *::before, .carte *::after { animation: none !important; }',
    points: '.carte-points, .carte-couvercle { display: none !important; }',
    textes: '.point-etiquette, .point-etoiles, .point-pastille, .point-jouer, .carte-resumes { display: none !important; }',
    gelose: '.boite-reflet, .boite-bord, .goutte, .boite-scotch { display: none !important; }',
    raster: '.carte-plateau { will-change: auto !important; }',
  };
  // Variantes du grain de la gélose (?grain=1|4|5|6|7) : contraste réduit et grain adouci par un léger flou.
  const VARIANTES_DE_GRAIN = {
    1: { frequence: '.9', force: 0.7, flou: 0 },
    4: { frequence: '.9', force: 0.55, flou: 0 },
    5: { frequence: '.9', force: 0.7, flou: 0.45 },
    6: { frequence: '.9', force: 0.55, flou: 0.45 },
    7: { frequence: '.9', force: 0.85, flou: 0.6 },
  };
  const variante = VARIANTES_DE_GRAIN[params.get('grain')];
  const grainEssai = (() => {
    if (!variante) return '';
    const f = variante.force;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><filter id="f" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">'
      + `<feTurbulence type="fractalNoise" baseFrequency="${variante.frequence}" numOctaves="2" seed="3" stitchTiles="stitch" result="b"/>`
      + `<feColorMatrix in="b" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${1.1 * f} 0 0 0 ${-0.5 * f}" result="clair"/>`
      + `<feColorMatrix in="b" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${-1.1 * f} 0 0 0 ${0.46 * f}" result="fonce"/>`
      + `<feMerge result="m"><feMergeNode in="clair"/><feMergeNode in="fonce"/></feMerge>${variante.flou ? `<feGaussianBlur in="m" stdDeviation="${variante.flou}"/>` : ''}</filter><rect width="256" height="256" filter="url(#f)"/></svg>`;
    return `.carte .gelose::before { background: url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / 256px 256px !important; }`;
  })();
  // ?avec=… : ajoute des couches composées (une texture par monde ou par objet) pour alléger le déplacement de la caméra.
  const AJOUTS = {
    mondes: '.carte-monde { will-change: transform; }',
    plateau: '.carte-plateau { will-change: auto !important; }',
    objets: '.carte-objet, .carte-objet-pile { will-change: transform; }',
    boites: '.carte-boite { will-change: transform; }',
  };
  const avec = (params.get('avec') || '').split(',').filter(Boolean).map((nom) => AJOUTS[nom]).filter(Boolean).join('\n');
  const sans = (params.get('sans') || '').split(',').filter(Boolean);
  const feuille = document.createElement('style');
  feuille.textContent = grainEssai + '\n' + avec + '\n' + sans.flatMap((nom) => (nom === 'tout' ? Object.values(FAMILLES) : FAMILLES[nom] ? [FAMILLES[nom]] : [])).join('\n');
  document.head.append(feuille);
  const { installerMatieres } = await import('../../client/design/matieres.js');
  const { creerCarte } = await import('../../client/carte/carte.js');
  const { definirActionDuNiveau } = await import('../../client/carte/source.js');
  installerMatieres();
  const ecran = document.createElement('div');
  ecran.className = 'ecran-onglet ecran-carte';
  document.getElementById('appli').append(ecran);
  const journal = { basculements: 0, titres: [], totaux: [], actions: [], annonces: [] };
  const evenementsDesBarres = new EventTarget();
  definirActionDuNiveau((a) => journal.actions.push(a));
  const source = sourceDEssai(params.get('cadre'));
  const carte = creerCarte(ecran, {
    source,
    basculerBarres: () => { journal.basculements += 1; },
    definirTitreDeLaCarte: (t) => journal.titres.push(t),
    definirTotalEtoiles: (n) => journal.totaux.push(n),
    evenementsDesBarres,
    barresVisibles: () => false,
    annoncer: async (t) => { journal.annonces.push(t); const m = await import('../../client/design/annonce.js'); m.annoncer(t); },
  });
  window.controles = { carte, journal, evenementsDesBarres };
  // ?mesure=1 : chaque image est notée (heure, position de la carte) ; 60 images après le relâchement, le relevé s'affiche en haut de l'écran.
  // Une image de plus de 20 ms (au lieu de 16,7) est marquée « ! » : c'est une image sautée.
  if (params.has('mesure')) {
    const tableau = document.createElement('pre');
    tableau.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99;margin:0;padding:4px;font:9px/1.15 ui-monospace,monospace;background:rgba(255,255,255,.92);color:#000;pointer-events:none;white-space:pre;max-height:60vh;overflow:hidden';
    tableau.textContent = 'Mesure : fais un geste.';
    document.body.append(tableau);
    const images = [];
    let compte = 0; // images vues depuis l'ouverture (la liste, elle, est bornée)
    let relache = null;
    const lireY = () => {
      // Position à l'écran : transformation du plateau moins le défilement natif.
      const m = /translate\(([-\d.e]+)px, ([-\d.e]+)px/.exec(document.querySelector('.carte-plateau')?.style.transform ?? '');
      return m ? Number(m[2]) - (document.querySelector('.carte-defilement')?.scrollTop ?? 0) : NaN;
    };
    const boucle = (t) => {
      images.push({ t, y: lireY() });
      compte += 1;
      if (images.length > 400) images.shift();
      if (relache && compte - relache.compte >= 60) afficher();
      requestAnimationFrame(boucle);
    };
    requestAnimationFrame(boucle);
    // Vue zoomée au doigt : Safari annule le pointeur dès que le défilement natif part ; le relâchement est donc lu sur touchend.
    const surFin = () => { relache = { t: performance.now(), compte }; };
    // Touchers du geste : écart entre deux touchers (heure du toucher) et retard de livraison à la page, pour voir si l'iPhone date ses touchers.
    let touchers = [];
    document.addEventListener('pointerdown', () => { touchers = []; }, true);
    document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') touchers.push({ heure: e.timeStamp, recu: performance.now(), y: e.clientY }); }, true);
    document.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') surFin(); }, true);
    document.addEventListener('touchend', surFin, true);
    document.addEventListener('touchmove', (e) => { touchers.push({ heure: e.timeStamp, recu: performance.now(), y: e.touches[0]?.clientY ?? 0 }); }, { capture: true, passive: true });
    function afficher() {
      const index = images.length - (compte - relache.compte);
      const debut = Math.max(1, index - 8);
      const lignes = [];
      let pire = 0;
      for (let i = debut; i < index + 60 && i < images.length; i += 1) {
        const dt = images[i].t - images[i - 1].t;
        const dy = images[i].y - images[i - 1].y;
        pire = Math.max(pire, dt);
        const quand = Math.round(images[i].t - relache.t);
        lignes.push(`${String(quand).padStart(5)} ${dt.toFixed(1).padStart(5)}${dt > 20 ? '!' : ' '} ${dy.toFixed(1).padStart(6)}`);
      }
      const colonnes = 3;
      const hauteur = Math.ceil(lignes.length / colonnes);
      const rangees = [];
      for (let r = 0; r < hauteur; r += 1) rangees.push([0, 1, 2].map((c) => (lignes[c * hauteur + r] ?? '').padEnd(20)).join(' | '));
      const ecarts = touchers.slice(1).map((x, i) => Math.round(x.heure - touchers[i].heure)).slice(-24).join(' ');
      const retards = touchers.slice(-24).map((x) => Math.round(x.recu - x.heure)).join(' ');
      const pas = touchers.slice(1).map((x, i) => Math.round(x.y - touchers[i].y)).slice(-24).join(' ');
      tableau.textContent = `touchers (ms entre deux) : ${ecarts}\nretard de livraison (ms) : ${retards}\npas du doigt (px) : ${pas}\n` + `ms après relâchement · durée de l'image · déplacement (px)   pire image : ${pire.toFixed(1)} ms\n` + rangees.join('\n');
      relache = null;
    }
  }
} else {
  document.body.classList.add('controle');
  const TAILLES = [[390, 844], [600, 960], [768, 1024], [1180, 820], [320, 640]];
  const ECHELLE = 0.3;
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const verifier = (c, m) => { if (!c) throw new Error(m); };
  const proche = (a, b, t = 1) => Math.abs(a - b) <= t;
  const select = document.getElementById('etat');
  for (const [cle, e] of Object.entries(ETATS_FICTIFS)) select.append(new Option(e.libelle, cle));
  select.value = 'en-cours';

  async function charger(etat, [l, h], { reduit = false } = {}) {
    const fig = document.createElement('figure');
    fig.innerHTML = `<figcaption>${etat} ${l} × ${h}</figcaption><div class="vitrine"><iframe></iframe></div>`;
    const cadre = fig.querySelector('iframe');
    cadre.style.width = `${l}px`; cadre.style.height = `${h}px`; cadre.style.transform = `scale(${ECHELLE})`;
    fig.querySelector('.vitrine').style.width = `${l * ECHELLE}px`; fig.querySelector('.vitrine').style.height = `${h * ECHELLE}px`;
    document.getElementById('cadres').append(fig);
    await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.src = `carte.html?cadre=${etat}${reduit ? '&reduit=1' : ''}`; });
    for (let i = 0; i < 100 && !cadre.contentWindow.controles; i += 1) await pause(50);
    fig.scrollIntoView({ block: 'center' }); await pause(300);
    const w = cadre.contentWindow;
    cadreCourant = { d: w.document };
    return { cadre, fig, w, d: w.document, l, h, c: w.controles, carte: w.document.querySelector('.carte') };
  }

  const rect = (e) => e.getBoundingClientRect();
  const attendre = async (cond, delai = 2500) => { const t = performance.now(); while (!cond()) { if (performance.now() - t > delai) throw new Error('délai dépassé'); await pause(30); } };
  const pointeur = (f, type, id, x, y, sorte = 'touch') => (f.d.elementFromPoint(x, y) ?? f.carte).dispatchEvent(new f.w.PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: id === 1, pointerType: sorte }));
  // Un doigt simulé ne fait pas défiler le conteneur natif : dans la vue zoomée, le glissement conduit par le script est celui de la souris.
  async function glisser(f, dy, x = f.l / 2, sorte = 'touch') {
    const y0 = f.h / 2;
    pointeur(f, 'pointerdown', 1, x, y0, sorte);
    for (let i = 1; i <= 8; i += 1) { pointeur(f, 'pointermove', 1, x, y0 + (dy * i) / 8, sorte); await pause(10); }
    pointeur(f, 'pointerup', 1, x, y0 + dy, sorte);
    await pause(40);
  }
  async function toucher(f, x, y) { pointeur(f, 'pointerdown', 1, x, y); pointeur(f, 'pointerup', 1, x, y); await pause(60); }
  const centre = (e) => { const r = rect(e); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const mondeId = (f) => f.c.carte.mondeAffiche();
  // Attend la fin des transitions du dernier cadre chargé : dans un cadre réduit, le navigateur peut démarrer une transition avec du retard.
  let cadreCourant = null;
  const calme = async () => {
    await pause(900);
    for (let i = 0; i < 200 && cadreCourant && cadreCourant.d.querySelector('.carte')?.getAnimations({ subtree: true }).some((a) => Number.isFinite(a.effect.getComputedTiming().iterations)); i += 1) await pause(50);
  };
  const reduireLeCadre = (f, l, h) => { f.cadre.style.width = `${l}px`; f.cadre.style.height = `${h}px`; };
  // Un point de la carte sans rien dessus (la paillasse).
  function pointVide(f) {
    for (let y = 8; y < f.h - 8; y += 24) for (const x of [4, f.l - 4, f.l / 2]) { const e = f.d.elementFromPoint(x, y); if (e && f.carte.contains(e) && !e.closest('.carte-boite, .carte-resume, .carte-bas')) return [x, y]; }
    throw new Error('aucun point de paillasse libre');
  }
  const ty = (e) => new DOMMatrix(getComputedStyle(e).transform).f;

  const CONTROLES = [
    [16, 'vue zoomée', async (f) => {
      const attendue = Math.min(0.92 * f.l, 0.62 * f.h, 640);
      const modele = f.c.carte.modele();
      verifier(mondeId(f) === modele.mondeAOuvrir, 'monde à ouvrir');
      const r = rect(f.d.querySelector(`.carte-boite[data-monde="${mondeId(f)}"]`));
      verifier(proche(r.width, attendue), `boîte ${r.width.toFixed(1)} ≠ ${attendue.toFixed(1)}`);
      verifier(proche(r.left + r.width / 2, f.l / 2), 'boîte non centrée');
    }],
    [17, 'zones touchables', async (f) => {
      const actif = f.d.querySelector('.carte-monde[data-centre="oui"]');
      verifier(actif, 'monde centré');
      for (const b of actif.querySelectorAll('.carte-point')) {
        const r = rect(b);
        const mini = b.dataset.type === 'boss' ? 58 : 48;
        verifier(r.width >= mini - 0.6 && r.height >= mini - 0.6, `${b.dataset.niveau} : ${r.width.toFixed(1)} px`);
      }
      for (const b of f.d.querySelectorAll('.carte-monde[data-centre="non"] .carte-point')) verifier(b.tabIndex === -1, 'point voisin tabulable');
    }],
    [18, 'glissement', async (f) => {
      const depart = mondeId(f);
      const modele = f.c.carte.modele();
      const n = modele.mondes.length;
      const rangDe = (id) => modele.mondes.find((m) => m.monde === id).rang;
      const centreDeLaBoite = (id) => { const r = rect(f.d.querySelector(`.carte-boite[data-monde="${id}"]`)); return r.top + r.height / 2; };
      let clics = 0;
      f.d.addEventListener('click', () => { clics += 1; }, true);
      // Défilement natif (le doigt sur iPhone) : conteneur aimanté, un monde par aimant, le monde affiché suit à l'arrêt.
      const defile = f.d.querySelector('.carte-defilement');
      verifier(getComputedStyle(defile).overflowY === 'scroll' && getComputedStyle(defile).scrollSnapType.startsWith('y mandatory') && getComputedStyle(defile).touchAction === 'pan-y', 'défilement natif aimanté');
      verifier(f.d.querySelectorAll('.carte-aimant').length === n, 'un aimant par monde');
      verifier(proche(centreDeLaBoite(depart), f.h / 2, 1), 'monde centré par le défilement');
      if (rangDe(depart) < n) {
        defile.scrollTop -= 0.7 * (defile.scrollHeight - defile.clientHeight) / Math.max(1, n - 1); await calme();
        const vu = mondeId(f);
        verifier(rangDe(vu) === rangDe(depart) + 1, 'défilement vers le haut : monde suivant');
        verifier(proche(centreDeLaBoite(vu), f.h / 2, 1), 'aimanté sur le monde suivant');
        verifier(f.d.querySelector(`.carte-monde[data-monde="${vu}"]`).dataset.centre === 'oui', 'boutons du monde suivant');
        f.c.carte.zoomerSur(depart); await calme();
        verifier(mondeId(f) === depart && proche(centreDeLaBoite(depart), f.h / 2, 1), 'retour au monde de départ');
      }
      // Glissement à la souris (conduit par le script).
      await glisser(f, 60, f.l / 2, 'mouse'); await calme();
      verifier(mondeId(f) === depart, '60 px : même monde');
      if (rangDe(depart) < n) {
        await glisser(f, 80, f.l / 2, 'mouse'); await calme();
        verifier(rangDe(mondeId(f)) === rangDe(depart) + 1, '80 px vers le bas : monde suivant');
        verifier(proche(centreDeLaBoite(mondeId(f)), f.h / 2, 1), 'souris : aimanté');
        await glisser(f, -80, f.l / 2, 'mouse'); await calme();
        verifier(mondeId(f) === depart, '80 px vers le haut : précédent');
      }
      // Un doigt simulé ne fait rien dans la vue zoomée (le système défile).
      await glisser(f, 80); await calme();
      verifier(mondeId(f) === depart, 'doigt simulé : rien');
      f.c.carte.zoomerSur(modele.mondes[n - 1].monde); await calme();
      const dernier = mondeId(f);
      await glisser(f, 80, f.l / 2, 'mouse'); await calme();
      verifier(mondeId(f) === dernier, 'au-delà du dernier : retour');
      f.c.carte.zoomerSur(depart); await calme();
      verifier(clics === 0, `${clics} click après un glissement`);
    }],
    [19, 'pile', async (f) => {
      const depart = mondeId(f);
      f.d.querySelector('.bouton-tous-les-mondes').click(); await calme();
      verifier(f.c.carte.vue() === 'pile', 'pile');
      const attendue = Math.min(0.49 * f.l, 300);
      const modele = f.c.carte.modele();
      for (const m of modele.mondes) {
        const b = rect(f.d.querySelector(`.carte-boite[data-monde="${m.monde}"]`));
        const r = rect(f.d.querySelector(`.carte-resume[data-monde="${m.monde}"]`));
        verifier(proche(b.width, attendue), `boîte ${b.width.toFixed(1)}`);
        verifier(proche(b.top + b.height / 2, r.top + r.height / 2, 2), 'résumé centré sur sa boîte');
        verifier(r.left > b.right, 'résumé à droite');
      }
      const premier = f.d.querySelector(`.carte-boite[data-monde="${depart}"]`);
      verifier(rect(premier).top > -rect(premier).height && rect(premier).top < f.h, 'pile centrée sur le monde quitté');
      const autre = modele.mondes.find((m) => m.monde !== depart).monde;
      const [x, y] = centre(f.d.querySelector(`.carte-resume[data-monde="${autre}"]`));
      await toucher(f, x, y); await calme();
      verifier(f.c.carte.vue() === 'zoom' && mondeId(f) === autre, 'toucher un résumé');
      // pincement : deux doigts qui s'écartent / se rapprochent
      const pincer = async (a0, a1) => {
        const cx = f.l / 2; const cy = f.h / 2;
        pointeur(f, 'pointerdown', 1, cx - a0, cy); pointeur(f, 'pointerdown', 2, cx + a0, cy);
        for (let i = 1; i <= 6; i += 1) { const a = a0 + ((a1 - a0) * i) / 6; pointeur(f, 'pointermove', 1, cx - a, cy); pointeur(f, 'pointermove', 2, cx + a, cy); await pause(10); }
        pointeur(f, 'pointerup', 1, cx - a1, cy); pointeur(f, 'pointerup', 2, cx + a1, cy); await calme();
      };
      await pincer(60, 20);
      verifier(f.c.carte.vue() === 'pile', 'rapprocher : dézoom');
      await pincer(20, 70);
      verifier(f.c.carte.vue() === 'zoom', 'écarter : zoom');
    }],
    [20, 'bandeaux', async (f) => {
      f.c.carte.zoomerSur(f.c.carte.modele().mondeAOuvrir); await calme();
      const avant = f.c.journal.basculements;
      const [x, y] = pointVide(f);
      await toucher(f, x, y);
      verifier(f.c.journal.basculements === avant + 1, 'toucher la paillasse : une bascule');
      const [px, py] = centre(f.d.querySelector('.carte-monde[data-centre="oui"] .carte-point'));
      await toucher(f, px, py);
      await glisser(f, 30); await calme();
      verifier(f.c.journal.basculements === avant + 1, 'point ou glissement : aucune bascule');
      f.c.evenementsDesBarres.dispatchEvent(new f.w.CustomEvent('barres-change', { detail: { visibles: true } })); await calme();
      const bas = f.d.querySelector('.carte-bas');
      verifier(proche(ty(bas), -76, 1.5), `bouton monté de ${ty(bas)}`);
      f.c.evenementsDesBarres.dispatchEvent(new f.w.CustomEvent('barres-change', { detail: { visibles: false } })); await calme();
    }],
    [21, 'toucher un point', async (f) => {
      const mondes = f.c.carte.modele().mondes;
      f.c.journal.actions.length = 0;
      const lieux = [];
      for (const m of mondes) for (const p of m.points) lieux.push({ m, p });
      const verrouille = lieux.find((x) => x.m.ouvert && x.p.toucher === 'annonce');
      const action = lieux.filter((x) => x.p.toucher === 'action');
      const ferme = lieux.find((x) => !x.m.ouvert);
      if (verrouille) {
        f.c.carte.zoomerSur(verrouille.m.monde); await calme();
        await toucher(f, ...centre(f.c.carte.elementDuPoint(verrouille.p.niveau)));
        const annonce = f.d.querySelector('.annonce[role="status"]');
        verifier(annonce && annonce.textContent === 'Réussis le niveau précédent', 'annonce');
      }
      for (const { m, p } of action.slice(0, 4)) {
        f.c.carte.zoomerSur(m.monde); await calme();
        await toucher(f, ...centre(f.c.carte.elementDuPoint(p.niveau)));
        const dernier = f.c.journal.actions.at(-1);
        verifier(dernier && dernier.niveau === p.niveau && dernier.element, `action ${p.niveau}`);
      }
      if (ferme) {
        f.c.carte.zoomerSur(ferme.m.monde); await calme();
        const avant = f.c.journal.actions.length;
        await toucher(f, ...centre(f.c.carte.elementDuPoint(ferme.p.niveau)));
        verifier(f.c.journal.actions.length === avant, 'point d\'un monde fermé');
      }
    }],
    [22, 'titre et total', async (f) => {
      const m = f.c.carte.modele();
      f.c.carte.zoomerSur(m.mondes[Math.min(1, m.mondes.length - 1)].monde); await calme();
      verifier(f.c.journal.titres.at(-1) === m.mondes[Math.min(1, m.mondes.length - 1)].titre, `titre « ${f.c.journal.titres.at(-1)} »`);
      f.c.carte.dezoomer(); await calme();
      verifier(f.c.journal.titres.at(-1) === 'Tous les mondes', 'titre de la pile');
      const attendu = m.etoilesVisibles ? 'nombre' : 'null';
      const dernier = f.c.journal.totaux.at(-1);
      verifier((dernier === null) === (attendu === 'null') && (attendu === 'null' || Number.isInteger(dernier)), `total ${dernier}`);
    }],
  ];

  const resultats = document.getElementById('resultats');
  function ligne(texte, ok) { const li = document.createElement('li'); li.className = ok ? 'ok' : 'ko'; li.textContent = texte; resultats.append(li); return ok; }

  // 23 à 26 chargent leurs propres cadres.
  async function controles23() {
    let ok = true;
    for (const [cle] of Object.entries(ETATS_FICTIFS)) {
      const f = await charger(cle, [390, 844]);
      try {
        const m = f.c.carte.modele();
        for (const mo of m.mondes) for (const p of mo.points) {
          const b = f.d.querySelector(`.carte-point[data-niveau="${p.niveau}"]`);
          verifier(b && b.dataset.dessin === p.dessin, `${cle} ${p.niveau} : dessin`);
        }
        const nbCourants = m.mondes.flatMap((x) => x.points).filter((p) => p.dessin === 'courant' || (p.dessin === 'boss-ouvert' && p.jouer)).length;
        verifier(f.d.querySelectorAll('.onde').length === nbCourants * 2, `${cle} : ondes`);
        verifier(f.d.querySelectorAll('.carte-couvercle').length === m.mondes.filter((x) => !x.ouvert).length, `${cle} : couvercles`);
        const ors = m.mondes.flatMap((x) => x.points).filter((p) => p.or).length;
        verifier(f.d.querySelectorAll('.colonie-or').length === ors, `${cle} : or`);
        verifier(f.d.querySelectorAll('.point-jouer').length === m.mondes.flatMap((x) => x.points).filter((p) => p.jouer && p.dessin !== 'boss-ouvert-test').length, `${cle} : Jouer`);
        if (cle === 'mode-test') {
          verifier(f.d.querySelectorAll('.onde, .rangee-etoiles, .point-pastille, .point-etiquette').length === 0, 'mode test : rien de la progression');
          verifier([...f.d.querySelectorAll('.boite-scotch')].some((s) => s.textContent.includes('· invisible')), '« · invisible »');
        }
        if (cle === 'en-cours') verifier(f.d.querySelector('.point-pastille') && f.d.querySelector('.point-etiquette') && f.d.querySelector('.rangee-etoiles'), 'pastille, étiquette, étoiles');
        if (cle === 'boss-reussi') verifier([...f.d.querySelectorAll('.point-pastille')].some((p) => p.textContent === '92 %'), 'score 92 %');
        ok = ligne(`23 · ${cle}`, true) && ok;
      } catch (e) { ligne(`23 · ${cle} : ${e.message}`, false); ok = false; }
      f.fig.remove();
    }
    return ok;
  }

  async function controles24() {
    const f = await charger('douze-niveaux', [390, 844]);
    try {
      const m = f.c.carte.modele();
      const monde = m.mondes.find((x) => x.points.length === 13);
      verifier(monde, 'monde de douze niveaux et son boss');
      for (const p of monde.points) verifier(Math.hypot(p.x - 155, p.y - 155) <= 145 - 15, `${p.niveau} déborde de la gélose`);
      verifier(f.d.querySelectorAll(`.carte-boite[data-monde="${monde.monde}"] .carte-point`).length === 13, '13 boutons');
      verifier(m.mondes[0].strie.d !== m.mondes[1].strie.d && m.mondes[1].miroir, 'strie retournée au rang pair');
      return ligne('24 · strie', true);
    } catch (e) { return ligne(`24 · strie : ${e.message}`, false); } finally { f.fig.remove(); }
  }

  async function controles25() {
    const f = await charger('en-cours', [390, 844], { reduit: true });
    try {
      let regle = null;
      for (const feuille of f.d.styleSheets) for (const r of feuille.cssRules) if (r.conditionText && r.conditionText.includes('prefers-reduced-motion') && [...r.cssRules].some((x) => x.selectorText === '.onde')) regle = r;
      verifier(regle && [...regle.cssRules].find((x) => x.selectorText === '.onde').style.display === 'none', 'feuille : plus d\'ondes');
      f.d.querySelector('.bouton-tous-les-mondes').click(); await pause(60);
      // La page n'émule que matchMedia : les règles CSS de la feuille ne s'appliquent pas dans le cadre. On vérifie donc la feuille (plateau sans transition, fondus de --duree-courte) et, dans le cadre, le fondu de 120 ms posé par le script sur le plateau.
      const dansLeBloc = (sel) => [...regle.cssRules].find((x) => x.selectorText === sel);
      verifier(dansLeBloc('.carte-plateau,\n  .carte-bas') || dansLeBloc('.carte-plateau, .carte-bas'), 'feuille : plateau sans transition');
      const fondus = [...regle.cssRules].find((x) => x.style?.transitionDuration && /duree-courte/.test(x.style.transitionDuration));
      verifier(fondus, 'feuille : fondus de --duree-courte');
      const plateau = f.d.querySelector('.carte-plateau').getAnimations().filter((a) => a.transitionProperty === undefined || a.transitionProperty === null || a.constructor.name !== 'CSSTransition');
      verifier(plateau.length > 0 && plateau.every((a) => a.effect.getTiming().duration <= 120), `plateau : fondu de 120 ms au plus (${plateau.map((a) => a.effect.getTiming().duration).join(', ')})`);
      await calme();
      return ligne('25 · mouvement réduit', true);
    } catch (e) { return ligne(`25 · mouvement réduit : ${e.message}`, false); } finally { f.fig.remove(); }
  }

  async function controles26() {
    const f = await charger('en-cours', [390, 844]);
    try {
      const id = mondeId(f);
      for (const [l, h] of [[844, 390], [768, 1024]]) {
        reduireLeCadre(f, l, h); await calme();
        verifier(mondeId(f) === id, `monde gardé à ${l} × ${h}`);
        const r = rect(f.d.querySelector(`.carte-boite[data-monde="${id}"]`));
        verifier(proche(r.left + r.width / 2, rect(f.d.querySelector('.carte')).left + f.d.querySelector('.carte').clientWidth / 2, 2), `centré à ${l} × ${h} (${Math.round(r.left + r.width / 2)} pour ${Math.round(rect(f.d.querySelector('.carte')).left + f.d.querySelector('.carte').clientWidth / 2)})`);
        verifier(f.d.documentElement.scrollWidth <= f.d.documentElement.clientWidth, 'barre de défilement horizontale');
      }
      return ligne('26 · redimensionnement', true);
    } catch (e) { return ligne(`26 · redimensionnement : ${e.message}`, false); } finally { f.fig.remove(); }
  }

  document.getElementById('lancer').addEventListener('click', async () => {
    resultats.replaceChildren();
    document.getElementById('cadres').replaceChildren();
    let ok = 0; let total = 0;
    const etat = select.value;
    const reduit = document.getElementById('reduit').checked;
    for (const taille of TAILLES) {
      const f = await charger(etat, taille, { reduit });
      for (const [numero, titre, essai] of CONTROLES) {
        total += 1;
        f.fig.scrollIntoView({ block: 'center' }); await pause(150); // hors de l'écran, le navigateur ne rend pas le cadre : ses transitions ne démarrent pas
        try { await essai(f); ok += ligne(`${numero} · ${titre} · ${taille.join(' × ')}`, true) ? 1 : 0; } catch (e) { ligne(`${numero} · ${titre} · ${taille.join(' × ')} : ${e.message}`, false); }
      }
    }
    for (const essai of [controles23, controles24, controles25, controles26]) { total += 1; ok += (await essai()) ? 1 : 0; }
    ligne('27 · lots précédents : à relancer dans design.html, navigation.html et grands-ecrans.html', true);
    document.getElementById('resume').textContent = `${ok} contrôles réussis sur ${total}`;
  });
}
