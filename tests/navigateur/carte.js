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
  const pointeur = (f, type, id, x, y) => (f.d.elementFromPoint(x, y) ?? f.carte).dispatchEvent(new f.w.PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: id === 1, pointerType: 'touch' }));
  async function glisser(f, dy, x = f.l / 2) {
    const y0 = f.h / 2;
    pointeur(f, 'pointerdown', 1, x, y0);
    for (let i = 1; i <= 8; i += 1) { pointeur(f, 'pointermove', 1, x, y0 + (dy * i) / 8); await pause(10); }
    pointeur(f, 'pointerup', 1, x, y0 + dy);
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
      let clics = 0;
      f.d.addEventListener('click', () => { clics += 1; }, true);
      await glisser(f, 60); await calme();
      verifier(mondeId(f) === depart, '60 px : même monde');
      await glisser(f, 80); await calme();
      const suivant = mondeId(f);
      verifier(suivant !== depart, '80 px vers le bas : monde suivant');
      await glisser(f, -80); await calme();
      verifier(mondeId(f) === depart, '80 px vers le haut : précédent');
      const n = f.c.carte.modele().mondes.length;
      f.c.carte.zoomerSur(f.c.carte.modele().mondes[n - 1].monde); await calme();
      const dernier = mondeId(f);
      await glisser(f, 80); await calme();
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
