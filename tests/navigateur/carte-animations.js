// Page de vérification du lot 212 (contrôles A1 à A11) : la carte qui s'anime au retour d'une partie, sur les situations fictives de situations-animations.js.
// Sans paramètre : la page de contrôle ; ?seulement=A1&taille=390x844 lance un contrôle dans un cadre. ?cadre=<situation> : la carte seule (iframe).
// ?situation=<situation> : la carte seule, qui joue toute seule pour qu'on la regarde ; &reduit=1 : mouvement réduit émulé. Aucun contenu médical.
import { SITUATIONS, BOSS_1 } from '../client/carte/situations-animations.js';

const params = new URLSearchParams(location.search);
// Noms de la spec (§ 8.2) → situations fictives [avant, après, niveau] ; « test » : la partie du premier niveau, en mode test.
const NOMS = {
  premier: 'premier', trois: 'trois', rejoue: 'rejoue', rien: 'rien', boss: 'boss', 'boss-dernier': 'bossDernier',
  'maitrise-boss': 'maitriseBoss', 'maitrise-rejoue': 'maitriseRejoue', test: 'premier',
};
const nomDuCadre = params.get('cadre') ?? params.get('situation');

if (nomDuCadre) {
  document.body.classList.add('cadre');
  if (params.get('reduit') === '1') {
    const natif = window.matchMedia.bind(window);
    window.matchMedia = (q) => (q.includes('prefers-reduced-motion') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : natif(q));
  }
  const { installerMatieres } = await import('../../client/design/matieres.js');
  const { creerCarte } = await import('../../client/carte/carte.js');
  const { definirActionDuNiveau } = await import('../../client/carte/source.js');
  const { creerAnimateurDeLaCarte } = await import('../../client/carte/animations.js');
  const { creerEmetteur } = await import('../../client/jeu/moteur/evenements.js');
  const { annoncer } = await import('../../client/design/annonce.js');
  const { MODE_CAMPAGNE } = await import('../../client/jeu/moteur/constantes.js');
  const { index } = await import('../client/carte/situations-animations.js');
  installerMatieres();
  const ecran = document.createElement('div');
  ecran.className = 'ecran-onglet ecran-carte';
  document.getElementById('appli').append(ecran);

  const [avant, apres, niveau] = SITUATIONS[NOMS[nomDuCadre]]();
  const modeTest = nomDuCadre === 'test';
  let etat = avant;
  const ecouteurs = new Set();
  const source = {
    lire: () => ({ index, etat, apparence: 'normale', etoilesVisibles: true }),
    ecouter: (fn) => { ecouteurs.add(fn); return () => ecouteurs.delete(fn); },
  };
  const journal = { debut: 0, annonces: [], actions: [] };
  definirActionDuNiveau((a) => journal.actions.push(a));
  const noter = (texte) => { journal.annonces.push({ texte, t: performance.now() - journal.debut }); annoncer(texte); };
  const carte = creerCarte(ecran, {
    source, basculerBarres: () => {}, definirTitreDeLaCarte: () => {}, definirTotalEtoiles: () => {},
    evenementsDesBarres: new EventTarget(), barresVisibles: () => false, annoncer: noter,
  });
  const emetteur = creerEmetteur();
  const navigation = new EventTarget();
  const animateur = creerAnimateurDeLaCarte({ carte, emetteur, evenementsDeNavigation: navigation, annoncer: noter });

  // Ce que fait l'appli : la carte se cache (écran de jeu), la progression change (la carte se redessine cachée), la partie finit, la carte revient.
  function jouer() {
    navigation.dispatchEvent(new Event('carte-cachee'));
    etat = apres;
    for (const fn of ecouteurs) fn();
    emetteur.emettreFinDePartie({ mode: MODE_CAMPAGNE, modeTest, niveau, partie: 'P-essai', reussi: true });
    journal.debut = performance.now();
    navigation.dispatchEvent(new Event('carte-visible'));
  }
  // Pour rejouer la même situation : l'état d'avant, redessiné.
  function remettre() {
    navigation.dispatchEvent(new Event('carte-cachee'));
    etat = avant;
    for (const fn of ecouteurs) fn();
    navigation.dispatchEvent(new Event('carte-visible'));
    journal.annonces.length = 0;
  }
  window.controles = { carte, animateur, journal, jouer, remettre, niveau };

  if (params.has('situation')) {
    const bouton = document.createElement('button');
    bouton.id = 'rejouer';
    bouton.type = 'button';
    bouton.textContent = 'Rejouer';
    bouton.addEventListener('click', () => { remettre(); setTimeout(jouer, 600); });
    document.body.append(bouton);
    setTimeout(jouer, 800);
  }
} else {
  document.body.classList.add('controle');
  const TAILLES = ['390x844', '320x640', '768x1024'];
  const ECHELLE = 0.5;
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const verifier = (c, m) => { if (!c) throw new Error(m); };
  const proche = (a, b, t) => Math.abs(a - b) <= t;
  const rect = (e) => e.getBoundingClientRect();
  const centre = (e) => { const r = rect(e); return [r.left + r.width / 2, r.top + r.height / 2]; };

  async function charger(situation, taille, { reduit = false } = {}) {
    const [l, h] = taille.split('x').map(Number);
    const fig = document.createElement('figure');
    fig.innerHTML = `<figcaption>${situation} ${l} × ${h}${reduit ? ' réduit' : ''}</figcaption><div class="vitrine"><iframe></iframe></div>`;
    const cadre = fig.querySelector('iframe');
    cadre.style.width = `${l}px`; cadre.style.height = `${h}px`; cadre.style.transform = `scale(${ECHELLE})`;
    fig.querySelector('.vitrine').style.width = `${l * ECHELLE}px`; fig.querySelector('.vitrine').style.height = `${h * ECHELLE}px`;
    document.getElementById('cadres').replaceChildren(fig);
    await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.src = `carte-animations.html?cadre=${situation}${reduit ? '&reduit=1' : ''}`; });
    for (let i = 0; i < 100 && !cadre.contentWindow.controles; i += 1) await pause(50);
    fig.scrollIntoView({ block: 'center' });
    await pause(900); // la caméra posée, les ondes parties
    const w = cadre.contentWindow;
    return { w, d: w.document, l, h, c: w.controles, carte: w.document.querySelector('.carte') };
  }

  // Les animations de l'enchaînement (les animations CSS des ondes et de l'éclat sont à part).
  // L'annonce et la caméra (fondu du plateau en mouvement réduit, lot 202) ont les leurs, hors de l'enchaînement.
  const animationsDe = (f) => f.d.getAnimations().filter((a) => a.constructor.name === 'Animation' && f.carte.contains(a.effect.target) && !a.effect.target.classList.contains('carte-plateau'));
  const enCours = (f) => animationsDe(f).filter((a) => a.playState !== 'finished');
  const departs = (f, filtre) => animationsDe(f).filter((a) => filtre(a.effect.target)).map((a) => a.effect.getTiming().delay);
  const dansLePoint = (id) => (e) => e.closest?.('.carte-point')?.dataset.niveau === id;
  const estCorps = (e) => e.classList.contains('point-corps');
  const fantomes = (f) => f.d.querySelectorAll('.carte-fantome, .carte-fantome-couvercle, .carte-reflet-calque');
  const textes = (f) => f.c.journal.annonces.map((a) => a.texte);
  async function attendreLaFin(f, delai = 6500) {
    const t = performance.now();
    while (enCours(f).length || fantomes(f).length) {
      if (performance.now() - t > delai) throw new Error('enchaînement pas fini');
      await pause(30);
    }
    return performance.now() - t;
  }
  // Fige l'enchaînement à `ms` (temps de la séquence) : on attend d'y être, pour que la caméra (hors séquence) ait fait son chemin.
  async function figerA(f, ms) {
    while (performance.now() - f.c.journal.debut < ms) await pause(10);
    for (const a of animationsDe(f)) { a.pause(); a.currentTime = ms; }
  }
  const pointeur = (f, type, id, x, y, sorte = 'touch') => (f.d.elementFromPoint(x, y) ?? f.carte).dispatchEvent(new f.w.PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: id === 1, pointerType: sorte }));
  const bouton = (f, niveau) => f.d.querySelector(`.carte-point[data-niveau="${niveau}"]`);
  const boite = (f, monde) => f.d.querySelector(`.carte-boite[data-monde="${monde}"]`);

  // Rien ne sort de la gélose du monde 1 : points, fantômes, étoiles.
  function dansLaGelose(f) {
    const b = rect(boite(f, 'MON-01'));
    for (const e of f.d.querySelectorAll('.carte-boite[data-monde="MON-01"] .point-corps, .carte-boite[data-monde="MON-01"] .carte-fantome, .carte-boite[data-monde="MON-01"] .etoile')) {
      const r = rect(e);
      verifier(r.left >= b.left - 2 && r.right <= b.right + 2 && r.top >= b.top - 2 && r.bottom <= b.bottom + 2, `${e.className} déborde de la gélose`);
    }
  }
  // Le bout de la strie tracée, à l'écran.
  function boutDeLaStrie(f) {
    const chemin = f.d.querySelector('.carte-boite[data-monde="MON-01"] .strie-tracee');
    const trace = Number(chemin.getAttribute('stroke-dasharray').split(' ')[0]);
    const p = chemin.getPointAtLength(chemin.getTotalLength() * trace);
    const m = chemin.getScreenCTM();
    return [m.a * p.x + m.c * p.y + m.e, m.b * p.x + m.d * p.y + m.f];
  }

  const CONTROLES = {
    A1: ['premier : débuts, annonce, fin', 'logique', async (taille) => {
      const f = await charger('premier', taille);
      f.c.jouer();
      await pause(50);
      verifier(departs(f, (e) => estCorps(e) && dansLePoint('NIV-0001')(e)).join() === '0', 'colonie à 0');
      verifier(departs(f, (e) => e.classList.contains('etoile')).join() === '525', 'étoile à 525');
      verifier(departs(f, (e) => e.classList.contains('strie-tracee')).join() === '1225', 'strie à 1 225');
      verifier(departs(f, (e) => estCorps(e) && dansLePoint('NIV-0002')(e)).join() === '2275', 'point suivant à 2 275');
      verifier(departs(f, (e) => e.classList.contains('carte-fantome')).join() === '2275', 'fantôme du point suivant à 2 275');
      const duree = await attendreLaFin(f) + 50;
      verifier(duree < 3000, `fini à ${Math.round(duree)} ms`);
      verifier(textes(f).join('|') === 'Niveau réussi · 1 étoile', `annonces : ${textes(f).join('|')}`);
      verifier(proche(f.c.journal.annonces[0].t, 525, 120), `annonce à ${Math.round(f.c.journal.annonces[0].t)} ms`);
      verifier(fantomes(f).length === 0, 'fantôme resté');
    }],
    A2: ['premier et trois : à 800 ms et à la fin', 'page', async (taille) => {
      for (const situation of ['premier', 'trois']) {
        const f = await charger(situation, taille);
        f.c.jouer();
        await figerA(f, 800);
        dansLaGelose(f);
        for (const a of animationsDe(f)) a.finish();
        await attendreLaFin(f);
        dansLaGelose(f);
        const corps = f.c.carte.elementDeLaColonie('NIV-0001');
        const b1 = bouton(f, 'NIV-0001');
        verifier(proche(centre(corps)[0], centre(b1)[0], 2) && proche(centre(corps)[1], centre(b1)[1], 2), `${situation} : colonie à sa place`);
        verifier(f.d.querySelectorAll('.carte-point[data-niveau="NIV-0001"] .etoile').length === 3, `${situation} : rangée d'étoiles`);
        const [x, y] = boutDeLaStrie(f);
        const [px, py] = centre(bouton(f, 'NIV-0002'));
        verifier(Math.hypot(x - px, y - py) <= rect(bouton(f, 'NIV-0002')).width / 2, `${situation} : la strie s'arrête à ${Math.round(Math.hypot(x - px, y - py))} px du point suivant`);
      }
    }],
    A3: ['rejoue : deux étoiles, ni annonce ni strie', 'logique', async (taille) => {
      const f = await charger('rejoue', taille);
      f.c.jouer();
      await pause(50);
      const etoiles = animationsDe(f).map((a) => a.effect.target);
      verifier(etoiles.length === 2 && etoiles.every((e) => e.classList.contains('etoile')), `${etoiles.length} animations`);
      const rangee = [...f.d.querySelectorAll('.carte-point[data-niveau="NIV-0001"] .etoile')];
      verifier(rangee.indexOf(etoiles[0]) === 1 && rangee.indexOf(etoiles[1]) === 2, 'étoiles 2 et 3');
      verifier(departs(f, () => true).join() === '525,1138', 'de gauche à droite');
      await attendreLaFin(f);
      verifier(textes(f).length === 0, 'aucune annonce');
    }],
    A4: ['rien et test : rien', 'logique', async (taille) => {
      for (const situation of ['rien', 'test']) {
        const f = await charger(situation, taille);
        f.c.jouer();
        await pause(400);
        verifier(animationsDe(f).length === 0 && fantomes(f).length === 0, `${situation} : animation`);
        verifier(textes(f).length === 0, `${situation} : annonce`);
      }
    }],
    A5: ['boss : bouclier, annonce, caméra, couvercle', 'logique', async (taille) => {
      const f = await charger('boss', taille);
      f.c.jouer();
      await pause(50);
      verifier(f.d.querySelector(`.carte-fantome`) && departs(f, (e) => e.classList.contains('carte-fantome')).join() === '0', 'fantôme du bouclier à 0');
      verifier(bouton(f, BOSS_1).dataset.dessin === 'boss-reussi', 'boss à l\'or dessous');
      verifier(f.d.querySelector('.carte-fantome-couvercle .carte-couvercle'), 'couvercle fantôme');
      await pause(600);
      verifier(f.c.carte.mondeAffiche() === 'MON-02', 'caméra sur le monde 2');
      verifier(textes(f).join('|') === "Boss réussi · le monde 2 s'ouvre", `annonces : ${textes(f).join('|')}`);
      await attendreLaFin(f);
      const m2 = f.c.carte.modele().mondes.find((m) => m.monde === 'MON-02');
      verifier(m2.ouvert, 'monde 2 ouvert');
      verifier(boite(f, 'MON-02').querySelectorAll('.onde').length >= 2, 'ondes du premier niveau');
    }],
    A6: ['boss : départ du couvercle', 'page', async (taille) => {
      const f = await charger('boss', taille);
      f.c.jouer();
      await pause(50);
      const couche = f.d.querySelector('.carte-fantome-couvercle');
      const depart = couche.getAnimations()[0].effect.getTiming();
      const colonne = rect(f.carte);
      for (const part of [0.5, 1]) {
        await figerA(f, depart.delay + depart.duration * part - 1);
        const r = rect(couche.querySelector('.carte-couvercle'));
        if (part < 1) verifier(r.left >= colonne.left - 1 && r.bottom <= colonne.bottom + 1, `couvercle hors de la colonne (gauche ${Math.round(r.left - colonne.left)}, bas ${Math.round(colonne.bottom - r.bottom)})`);
        for (const a of animationsDe(f)) a.play();
      }
      await attendreLaFin(f);
      verifier(!boite(f, 'MON-02').querySelector('.carte-couvercle, .couvercle-ruban'), 'couvercle ou ruban resté');
    }],
    A7: ['maîtrise par le boss ; boss du dernier monde', 'logique', async (taille) => {
      const f = await charger('maitrise-boss', taille);
      f.c.jouer();
      await pause(50);
      const reflets = departs(f, (e) => e.classList.contains('carte-reflet-bande'));
      verifier(reflets.length === 4 && reflets.every((x) => x === 0), `reflets ${reflets.join()}`);
      verifier(textes(f).join('|') === 'Monde 1 maîtrisé', 'annonce de la maîtrise à 0');
      const fin = await attendreLaFin(f) + 50;
      verifier(textes(f).join('|') === "Monde 1 maîtrisé|Boss réussi · le monde 2 s'ouvre", `annonces : ${textes(f).join('|')}`);
      verifier(proche(f.c.journal.annonces[1].t, 2100, 150), `annonce du boss à ${Math.round(f.c.journal.annonces[1].t)} ms`);
      verifier(f.c.carte.mondeAffiche() === 'MON-02', 'descente');
      verifier(proche(fin, 4200, 250), `fin à ${Math.round(fin)} ms`);
      const g = await charger('boss-dernier', taille);
      g.c.jouer();
      await attendreLaFin(g);
      verifier(textes(g).join('|') === 'Boss réussi', `boss-dernier : ${textes(g).join('|')}`);
      verifier(g.c.carte.mondeAffiche() === 'MON-01', 'boss-dernier : pas de descente');
    }],
    A8: ['maîtrise rejouée : or et reflet découpé', 'page', async (taille) => {
      const f = await charger('maitrise-rejoue', taille);
      f.c.jouer();
      await figerA(f, 2600); // reflet en cours (de 1 873 à 3 973 ms)
      const calques = [...f.d.querySelectorAll('.carte-reflet-calque')];
      verifier(calques.length === 3, `${calques.length} calques`);
      for (const calque of calques) {
        const corps = calque.parentElement;
        verifier(corps.classList.contains('colonie-or'), 'colonie en or');
        const rc = rect(calque); const rp = rect(corps);
        verifier(proche(rc.width, rp.width, 1) && proche(rc.height, rp.height, 1), 'calque à la taille de la colonie');
        verifier(getComputedStyle(calque).overflow === 'hidden' && getComputedStyle(calque).borderRadius === getComputedStyle(corps).borderRadius, `découpe (${getComputedStyle(calque).borderRadius})`);
      }
      for (const a of animationsDe(f)) a.play();
      await attendreLaFin(f);
    }],
    A9: ['toucher à 500 ms ; toucher puis glissement pendant la descente', 'logique', async (taille) => {
      const f = await charger('premier', taille);
      f.c.jouer();
      await pause(500);
      const [x, y] = centre(f.c.carte.elementDuPoint('NIV-0001'));
      pointeur(f, 'pointerdown', 1, x, y); pointeur(f, 'pointerup', 1, x, y);
      await pause(80);
      verifier(enCours(f).length === 0 && fantomes(f).length === 0, 'état final tout de suite');
      verifier(textes(f).join('|') === 'Niveau réussi · 1 étoile', `annonces : ${textes(f).join('|')}`);
      verifier(f.c.journal.actions.at(-1)?.niveau === 'NIV-0001', 'la fiche s\'ouvre');
      const g = await charger('boss', taille);
      g.c.jouer();
      await pause(1100); // descente en cours (de 525 à 1 750 ms)
      const x0 = g.l / 2; const y0 = g.h / 2;
      const arrivee = () => { const r = rect(boite(g, 'MON-02')); return proche(r.top + r.height / 2, g.h / 2, 2); };
      verifier(!arrivee(), 'la caméra descend encore');
      // Vue zoomée : la caméra est le défilement natif ; à la souris, le script le conduit au doigt près.
      const defile = g.d.querySelector('.carte-defilement');
      pointeur(g, 'pointerdown', 1, x0, y0, 'mouse');
      verifier(arrivee(), 'toucher pendant la descente : la caméra arrive d\'un coup');
      const depart = defile.scrollTop;
      for (let i = 1; i <= 8; i += 1) { pointeur(g, 'pointermove', 1, x0, y0 - 10 * i, 'mouse'); await pause(12); }
      pointeur(g, 'pointermove', 1, x0, y0 - 100, 'mouse'); await pause(20);
      verifier(proche(Math.abs(defile.scrollTop - depart), 100, 6), `la caméra suit le doigt (${Math.round(defile.scrollTop - depart)} px pour 100)`);
      pointeur(g, 'pointerup', 1, x0, y0 - 100, 'mouse');
      await attendreLaFin(g);
      await pause(900);
      const b = rect(boite(g, g.c.carte.mondeAffiche()));
      verifier(proche(b.top + b.height / 2, g.h / 2, 2), 'aimanté après le geste');
    }],
    A10: ['mouvement réduit : état final tout de suite', 'logique', async (taille) => {
      for (const situation of Object.keys(NOMS)) {
        const f = await charger(situation, taille, { reduit: true });
        f.c.jouer();
        await pause(120);
        verifier(enCours(f).length === 0 && fantomes(f).length === 0, `${situation} : pas fini`);
        verifier(textes(f).length <= 1, `${situation} : ${textes(f).length} annonces`);
        if (situation === 'boss') {
          await pause(400);
          verifier(f.c.carte.mondeAffiche() === 'MON-02', 'boss : monde suivant');
          verifier(textes(f).join('|') === "Boss réussi · le monde 2 s'ouvre", 'boss : dernière annonce');
        }
        if (situation === 'maitrise-boss') verifier(textes(f).join('|') === "Boss réussi · le monde 2 s'ouvre", 'maîtrise-boss : seule la dernière annonce');
      }
    }],
    A11: ['fantômes et calques : ni lecteur, ni focus, ni toucher', 'logique', async (taille) => {
      for (const [situation, choix] of [['premier', '.carte-fantome'], ['boss', '.carte-fantome-couvercle'], ['maitrise-rejoue', '.carte-reflet-calque']]) {
        const f = await charger(situation, taille);
        f.c.jouer();
        await pause(situation === 'maitrise-rejoue' ? 2200 : 60);
        const ajouts = [...f.d.querySelectorAll(choix)];
        verifier(ajouts.length > 0, `${situation} : ${choix} absent`);
        for (const e of ajouts) {
          verifier(e.getAttribute('aria-hidden') === 'true' && e.inert, `${situation} : aria-hidden et inert`);
          verifier(getComputedStyle(e).pointerEvents === 'none', `${situation} : pointer-events`);
        }
        verifier(![...f.d.querySelectorAll(`${choix} *`)].some((e) => e.tabIndex >= 0 && !e.closest('[inert]')), `${situation} : focus possible`);
        if (situation === 'premier') {
          const [x, y] = centre(ajouts[0]);
          verifier(f.d.elementFromPoint(x, y)?.closest('.carte-point')?.dataset.niveau === 'NIV-0002', 'le toucher passe au point dessous');
        }
        for (const a of animationsDe(f)) a.finish();
        await attendreLaFin(f);
      }
    }],
  };

  const choix = document.getElementById('choix');
  for (const [cle, [titre]] of Object.entries(CONTROLES)) choix.append(new Option(`${cle} · ${titre}`, cle));
  const tailles = document.getElementById('taille');
  for (const t of TAILLES) tailles.append(new Option(t, t));
  const resultats = document.getElementById('resultats');
  function ligne(texte, ok) { const li = document.createElement('li'); li.className = ok ? 'ok' : 'ko'; li.textContent = texte; resultats.append(li); return ok; }

  async function lancerTout(seulement, tailleDonnee) {
    resultats.replaceChildren();
    let ok = 0; let total = 0;
    for (const [cle, [titre, sorte, essai]] of Object.entries(CONTROLES)) {
      if (seulement && cle !== seulement) continue;
      for (const taille of tailleDonnee ? [tailleDonnee] : sorte === 'logique' ? ['390x844'] : TAILLES) {
        total += 1;
        try { await essai(taille); ok += ligne(`${cle} · ${titre} · ${taille}`, true) ? 1 : 0; } catch (e) { ligne(`${cle} · ${titre} · ${taille} : ${e.message}`, false); }
      }
    }
    document.getElementById('resume').textContent = `${ok} contrôles réussis sur ${total}`;
    document.title = `${ok}/${total}`;
  }
  document.getElementById('lancer').addEventListener('click', () => lancerTout(choix.value || null, tailles.value || null));
  if (params.has('seulement') || params.get('auto') === '1') lancerTout(params.get('seulement'), params.get('taille'));
}
