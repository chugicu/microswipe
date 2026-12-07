// Page de vérification du lot 109 (contrôles 9 à 16) : l'appli et le catalogue dans quatre cadres (390, 600, 768 × 1024, 1180 × 820),
// plus un cinquième de 820 × 1180 pour l'appli seule (contrôle 16, retour d'essai du 6 décembre), réduits à l'affichage.
const TAILLES = [[390, 844], [600, 960], [768, 1024], [1180, 820]];
const TAILLE_PORTRAIT_LARGE = [820, 1180];
const ECHELLE = 0.4;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const verifier = (c, m) => { if (!c) throw new Error(m); };
const proche = (a, b, tolerance = 1) => Math.abs(a - b) <= tolerance;

function creerCadre(page, [l, h], parent, echelle = ECHELLE) {
  const fig = document.createElement('figure');
  fig.innerHTML = `<figcaption>${page.replace(/\.html$/, '')} ${l} × ${h}</figcaption><div class="vitrine"><iframe></iframe></div>`;
  const cadre = fig.querySelector('iframe');
  cadre.style.width = `${l}px`;
  cadre.style.height = `${h}px`;
  cadre.style.transform = `scale(${echelle})`;
  fig.querySelector('.vitrine').style.width = `${l * echelle}px`;
  fig.querySelector('.vitrine').style.height = `${h * echelle}px`;
  parent.append(fig);
  return cadre;
}

async function charger(page, taille, echelle) {
  const cadre = creerCadre(page, taille, document.getElementById('cadres'), echelle);
  await new Promise((resolve) => { cadre.addEventListener('load', resolve, { once: true }); cadre.src = page; });
  await pause(400);
  const w = cadre.contentWindow;
  return { cadre, w, d: w.document, l: taille[0], h: taille[1] };
}

const rect = (el) => el.getBoundingClientRect();
const attendre = async (condition, delai = 2500) => { const t = performance.now(); while (!condition()) { if (performance.now() - t > delai) throw new Error('délai dépassé'); await pause(30); } };
const css = (w, el, p) => w.getComputedStyle(el)[p];
const entier = (v) => Number.parseFloat(v);

async function fermerTout(f) {
  f.w.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await pause(450);
}

const CONTROLES = [
  [9, 'colonne', async (f) => {
    const appli = f.d.getElementById('appli');
    const r = rect(appli);
    // En portrait, la colonne n'a pas de plafond (retour d'essai du 6 décembre) ; en paysage, 768 px au plus.
    const attendue = f.h >= f.l ? f.l : Math.min(f.l, 768);
    verifier(proche(r.width, attendue), `largeur ${r.width} ≠ ${attendue}`);
    verifier(proche(r.left, f.l - r.right), `non centrée (${r.left} / ${f.l - r.right})`);
    const attenduOmbre = f.w.getComputedStyle(f.d.documentElement).getPropertyValue('--ombre-colonne').trim();
    const sonde = f.d.createElement('div');
    sonde.style.boxShadow = 'var(--ombre-colonne)';
    f.d.body.append(sonde);
    const ombreJeton = css(f.w, sonde, 'boxShadow');
    sonde.remove();
    verifier(attenduOmbre !== '' && css(f.w, appli, 'boxShadow') === ombreJeton, 'ombre de la colonne');
  }],
  [10, 'fond de page', async (f) => {
    const fond = f.d.querySelector('.fond-de-page');
    verifier(fond, 'fond absent');
    f.w.controles.ouvrirOnglet('carte');
    await pause(500);
    verifier(fond.dataset.matiere === 'carte', 'carte');
    f.w.controles.ouvrirOnglet('profil');
    await pause(500);
    verifier(fond.dataset.matiere === 'claire', 'profil');
    f.w.controles.ouvrirOnglet('carte');
    await pause(500);
    f.w.controles.ouvrirEcranEnfant();
    await pause(500);
    verifier(fond.dataset.matiere === 'claire', 'écran enfant ouvert');
    f.w.controles.retour();
    await attendre(() => fond.dataset.matiere === 'carte', 3000).catch(() => {});
    verifier(fond.dataset.matiere === 'carte' && !f.d.querySelector('.ecran-enfant'), 'écran enfant fermé');
    if (f.l > 768) {
      const marge = (f.l - 768) / 4;
      verifier(f.d.elementFromPoint(marge, f.h / 2) === fond, 'la marge montre le fond de page');
    }
    f.w.controles.ouvrirOnglet('profil');
    await pause(500);
  }],
  [11, 'mise en page', async (f) => {
    f.w.controles.ouvrirOnglet('profil');
    await pause(500);
    const colonne = f.d.querySelector('.ecran-onglet[data-onglet="profil"] .colonne-lames');
    const lame = f.d.querySelector('.ecran-onglet[data-onglet="profil"] .lame');
    verifier(colonne && lame, 'Profil monté');
    const appli = rect(f.d.getElementById('appli')).width;
    const largeur = rect(colonne).width;
    if (f.l < 600) {
      verifier(proche(largeur, appli - 32), `contenu ${largeur} ≠ ${appli - 32}`);
      verifier(rect(lame).width <= 300.5, 'lame ≤ 300');
    } else {
      verifier(largeur <= 560.5, `contenu ${largeur} > 560`);
      verifier(proche(rect(colonne).left - rect(f.d.getElementById('appli')).left, rect(f.d.getElementById('appli')).right - rect(colonne).right), 'contenu centré');
      verifier(rect(lame).width <= 440.5 && rect(lame).width > 300.5, `lame ${rect(lame).width}`);
      const entrees = f.d.querySelector('.navigation-entrees');
      verifier(rect(entrees).width <= 560.5, 'entrées ≤ 560');
      const nav = rect(f.d.querySelector('.navigation'));
      verifier(proche((rect(entrees).left - nav.left), (nav.right - rect(entrees).right)), 'entrées centrées');
    }
    const bandeau = f.d.querySelector('.barre-haut') ?? f.d.querySelector('.navigation');
    verifier(proche(rect(bandeau).width, appli), 'bandeau de la largeur de la colonne');
  }],
  [12, 'fiche et voile', async (f) => {
    f.w.controles.ouvrirFiche();
    await pause(900);
    const fiche = f.d.querySelector('.fiche');
    verifier(fiche, 'fiche ouverte');
    const appli = rect(f.d.getElementById('appli')).width;
    const r = rect(fiche);
    if (f.l < 600) verifier(proche(r.width, appli), `fiche ${r.width} ≠ ${appli}`);
    else {
      verifier(r.width <= 600.5, `fiche ${r.width} > 600`);
      verifier(proche(r.left, f.l - r.right), 'fiche centrée');
    }
    if (f.l === 1180) {
      const voile = rect(f.d.querySelector('.fiche-voile'));
      verifier(proche(voile.width, f.l) && proche(voile.height, f.h), 'voile plein cadre');
    }
    f.w.controles.retour();
    await pause(900);
  }],
  [13, 'dialogue', async (f) => {
    f.w.controles.ouvrirDialogue();
    await pause(700);
    const boutons = [...f.d.querySelectorAll('.dialogue-boutons > button')];
    verifier(boutons.length === 2, 'deux boutons');
    const [a, b] = boutons.map(rect);
    if (f.l < 600) verifier(proche(a.left, b.left) && a.top !== b.top, 'empilés');
    else verifier(proche(a.top, b.top) && a.left !== b.left, 'côte à côte');
    f.w.controles.retour();
    await pause(700);
  }],
  [14, 'orientation', async (f) => {
    const ecran = f.d.querySelector('.ecran-orientation');
    const c = f.w.controles;
    verifier(ecran && ecran.hidden, 'caché en portrait');
    c.evenementsRecus.length = 0;
    c.telephonePaysage();
    verifier(!ecran.hidden, 'visible en paysage');
    verifier(ecran.textContent.trim() === 'Tourne ton téléphone pour jouer.', 'texte');
    verifier(ecran.querySelector('svg'), 'icône');
    verifier(ecran.getAttribute('role') === 'alertdialog', 'role');
    verifier(f.d.activeElement === ecran, 'focus');
    verifier(f.d.getElementById('appli').inert, '#appli inerte');
    verifier(c.evenementsRecus.length === 1 && c.evenementsRecus[0] === true, 'un événement bloquee: true');
    const plan = Number(css(f.w, ecran, 'zIndex'));
    verifier(plan === 80 && plan > 70, `z-index ${plan}`);
    verifier(proche(rect(ecran).width, f.l) && proche(rect(ecran).height, f.h), 'plein cadre');
    c.telephonePaysage();
    verifier(c.evenementsRecus.length === 1, 'pas de doublon');
    c.telephonePortrait();
    verifier(ecran.hidden && !f.d.getElementById('appli').inert, 'caché, appli non inerte');
    verifier(f.d.activeElement !== ecran, 'focus rendu');
    verifier(c.evenementsRecus.length === 2 && c.evenementsRecus[1] === false, 'un événement bloquee: false');
    c.tabletteGrandPaysage();
    verifier(ecran.hidden, 'tablette : jamais affiché');
    c.telephonePortrait();
  }],
];

// 16 : en portrait au-delà de 768 px, la colonne et ses deux bandeaux prennent toute la largeur du cadre.
async function controle16(f) {
  const appli = f.d.getElementById('appli');
  verifier(proche(rect(appli).width, f.l), `colonne ${rect(appli).width} ≠ ${f.l}`);
  // Les bandeaux n'entrent dans la page qu'après l'écran d'ouverture.
  await attendre(() => f.d.querySelector('.barre-haut') && f.d.querySelector('.navigation'), 5000);
  for (const selecteur of ['.barre-haut', '.navigation']) {
    const largeur = rect(f.d.querySelector(selecteur)).width;
    verifier(proche(largeur, f.l), `${selecteur} ${largeur} ≠ ${f.l}`);
  }
}

async function sousPage(page, taille, fn) {
  // Taille réelle : les contrôles des lots 105 et 106 mesurent des points à l'écran, ce que la réduction fausserait.
  const f = await charger(page, taille, 1);
  try { return await fn(f); } finally { f.cadre.closest('figure').remove(); }
}

// 15 : les contrôles des lots 105 (16 à 22) et 106 (14 à 26) dans leurs pages, à 390 et à 1180 px.
async function lancerLesPages(page, taille) {
  return sousPage(page, taille, async (f) => {
    f.d.getElementById('lancer').click();
    await attendre(() => /contrôles réussis sur/.test(f.d.getElementById('resume')?.textContent ?? ''), 60000);
    const [, reussis, total] = /(\d+) contrôles réussis sur (\d+)/.exec(f.d.getElementById('resume').textContent);
    verifier(reussis === total, `${page} ${taille[0]} px : ${reussis}/${total}`);
  });
}

document.getElementById('lancer').addEventListener('click', async () => {
  const resultats = document.getElementById('resultats');
  resultats.replaceChildren();
  document.getElementById('cadres').replaceChildren();
  let reussis = 0;
  let total = 0;
  const gardes = [];
  const noter = (li, ok, texte) => { li.className = ok ? 'ok' : 'ko'; li.textContent = texte; total += 1; if (ok) reussis += 1; };
  for (const taille of TAILLES) {
    const f = await charger('grands-ecrans-appli.html', taille);
    for (const [numero, titre, executer] of CONTROLES) {
      const li = document.createElement('li');
      resultats.append(li);
      try { await executer(f); noter(li, true, `${numero}. ${titre} à ${taille[0]} px : réussi`); }
      catch (e) { noter(li, false, `${numero}. ${titre} à ${taille[0]} px : échoué (${e.message})`); }
      await fermerTout(f);
    }
    // Le cadre reste visible pour le regard de l'auteur jusqu'à la fin de la liste ; les pages du contrôle 15 attendent qu'il soit parti.
    gardes.push(f.cadre.closest('figure'));
  }
  {
    const li = document.createElement('li');
    resultats.append(li);
    try {
      const f = await charger('grands-ecrans-appli.html', TAILLE_PORTRAIT_LARGE);
      await controle16(f);
      noter(li, true, `16. colonne en portrait à ${TAILLE_PORTRAIT_LARGE[0]} × ${TAILLE_PORTRAIT_LARGE[1]} : réussi`);
    } catch (e) { noter(li, false, `16. colonne en portrait à ${TAILLE_PORTRAIT_LARGE[0]} × ${TAILLE_PORTRAIT_LARGE[1]} : échoué (${e.message})`); }
  }
  document.getElementById('cadres').replaceChildren();
  for (const [page, taille] of [['design.html', [390, 844]], ['design.html', [1180, 820]], ['navigation.html', [390, 844]], ['navigation.html', [1180, 820]]]) {
    const li = document.createElement('li');
    resultats.append(li);
    try { await lancerLesPages(page, taille); noter(li, true, `15. ${page} à ${taille[0]} px : réussi`); }
    catch (e) { noter(li, false, `15. ${page} à ${taille[0]} px : échoué (${e.message})`); }
  }
  document.getElementById('resume').textContent = `${reussis} contrôles réussis sur ${total}`;
});
