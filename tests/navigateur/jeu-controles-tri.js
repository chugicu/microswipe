// Contrôles Tri 1 à Tri 14 du lot 206 (spec § 8.2) : appelés par `controler` de jeu-controles.js avec sa fonction `controle` et ses aides. Aucun contenu médical.
// Sorte entre crochets : [mise en page] = tous les cadres ; [logique] = le seul cadre 390 × 844.

export async function controlerTri({ controle, UNE, TAILLES, aides }) {
  const { attendre, pause, verifier, lancerLaPartie, vueActive, zone, compteur, evenements, ecranDeJeu } = aides;
  const TRI = ['triLames', 'triPetri', 'triTubes'];
  const image = async (f) => { await new Promise((r) => f.w.requestAnimationFrame(r)); await new Promise((r) => f.w.requestAnimationFrame(r)); };
  const vue = (f) => vueActive(f);
  const etiquettes = (f) => [...vue(f).querySelectorAll('.tri-etiquette')];
  const etiquetteDe = (f, nom) => etiquettes(f).find((e) => e.getAttribute('aria-label').startsWith(`${nom},`));
  const cases = (f) => [...vue(f).querySelectorAll('.tri-case')];
  const valider = (f) => vue(f).querySelector('.tri-valider');
  const attenduDe = (f) => f.c.attendu ?? null;
  const pointeur = (f, type, x, y, cible) => cible.dispatchEvent(new f.w.PointerEvent(type, { pointerId: 5, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true, pointerType: 'touch', button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
  const centre = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  // Glisse une étiquette jusqu'à un point (x, y), la relâche ou non ; rend l'étiquette.
  async function glisser(f, e, [x, y], { relacher = true } = {}) {
    const [x0, y0] = centre(e);
    pointeur(f, 'pointerdown', x0, y0, e);
    for (let i = 1; i <= 8; i += 1) {
      await pause(30);
      pointeur(f, 'pointermove', x0 + ((x - x0) * i) / 8, y0 + ((y - y0) * i) / 8, e);
    }
    await pause(60);
    if (relacher) pointeur(f, 'pointerup', x, y, e);
    return e;
  }
  const poserAuToucher = async (f, e, c) => { e.click(); await pause(30); c.querySelector('.tri-case-bouton').click(); await pause(250); };
  const nomsEtiquettes = ['Bactérie A', 'Bactérie B', 'Bactérie C'];
  // Place les trois étiquettes de Q-000011 : A et B dans la case 1, C dans la case 2 (attendu : Réponse 1, Réponse 1, Réponse 2), `fautes` étiquettes échangées.
  async function toutPlacer(f, { faute = false } = {}) {
    const c = cases(f);
    await poserAuToucher(f, etiquetteDe(f, 'Bactérie A'), c[0]);
    await poserAuToucher(f, etiquetteDe(f, 'Bactérie B'), c[faute ? 1 : 0]);
    await poserAuToucher(f, etiquetteDe(f, 'Bactérie C'), c[1]);
  }

  await controle('Tri 1 [logique] lancement', ['triLames'], UNE, async (f) => {
    await lancerLaPartie(f);
    verifier(compteur(f) === '1 / 2', `compteur ${compteur(f)}`);
    verifier(vue(f).classList.contains('tri-aspect-lames'), 'aspect lames');
    verifier(etiquettes(f).map((e) => e.textContent.trim()).sort().join(',') === nomsEtiquettes.join(','), 'étiquettes');
    verifier(cases(f).map((c) => c.querySelector('.tri-case-libelle').textContent).join(',') === 'Réponse 1,Réponse 2', 'cases');
    verifier(valider(f).disabled, 'Valider actif');
    verifier(!vue(f).querySelector('svg.dessin-bacterie, .dessin-bacterie'), 'dessin de bactérie');
  });

  await controle('Tri 2 [logique] glisser', ['triLames'], UNE, async (f) => {
    await lancerLaPartie(f);
    const c = cases(f);
    const a = etiquetteDe(f, 'Bactérie A');
    await glisser(f, a, centre(c[1]), { relacher: false });
    await image(f);
    verifier(f.w.getComputedStyle(c[1].querySelector('.tri-case-allumee')).opacity !== '0' || c[1].querySelector('.tri-case-allumee').style.opacity === '1', 'case non allumée');
    const [x, y] = centre(c[1]);
    pointeur(f, 'pointerup', x, y, a);
    await pause(300);
    verifier(a.getAttribute('aria-label') === 'Bactérie A, dans Réponse 2', a.getAttribute('aria-label'));
    // Lâchée entre deux cases : elle revient.
    const entre = (() => { const r1 = c[0].getBoundingClientRect(); const r2 = c[1].getBoundingClientRect(); return [(r1.right + r2.left) / 2, r1.top + 5]; })();
    await glisser(f, a, entre);
    await pause(700);
    verifier(a.getAttribute('aria-label') === 'Bactérie A, dans Réponse 2', 'elle aurait dû revenir');
    // D'une case à l'autre, puis au plateau.
    await glisser(f, a, centre(c[0]));
    await pause(300);
    verifier(a.getAttribute('aria-label') === 'Bactérie A, dans Réponse 1', 'case 1');
    const plateau = vue(f).querySelector('.tri-plateau').getBoundingClientRect();
    await glisser(f, a, [plateau.left + plateau.width / 2, plateau.top + plateau.height / 2]);
    await pause(300);
    verifier(a.getAttribute('aria-label') === 'Bactérie A, à ranger', 'plateau');
    // 4 px : un toucher.
    const [x0, y0] = centre(a);
    pointeur(f, 'pointerdown', x0, y0, a);
    pointeur(f, 'pointermove', x0 + 4, y0, a);
    pointeur(f, 'pointerup', x0 + 4, y0, a);
    verifier(!a.classList.contains('tri-tenue'), 'tenue pour 4 px');
  });

  await controle('Tri 3 [logique] toucher', ['triLames'], UNE, async (f) => {
    await lancerLaPartie(f);
    const c = cases(f);
    const a = etiquetteDe(f, 'Bactérie A');
    a.click();
    verifier(a.getAttribute('aria-pressed') === 'true', 'non choisie');
    c[0].querySelector('.tri-case-bouton').click();
    await pause(250);
    verifier(a.getAttribute('aria-label') === 'Bactérie A, dans Réponse 1', 'pas posée');
    a.click();
    vue(f).querySelector('.tri-plateau').click();
    await pause(250);
    verifier(a.getAttribute('aria-label') === 'Bactérie A, à ranger', 'pas revenue');
    a.click();
    a.click();
    verifier(a.getAttribute('aria-pressed') === 'false', 'pas libérée');
    c[1].querySelector('.tri-case-bouton').click();
    verifier(a.getAttribute('aria-label') === 'Bactérie A, à ranger', 'posée sans choix');
  });

  await controle('Tri 5 [logique] valider', ['triLames'], UNE, async (f) => {
    await lancerLaPartie(f);
    const avant = f.c.journal.reponses.length;
    await poserAuToucher(f, etiquetteDe(f, 'Bactérie A'), cases(f)[0]);
    verifier(valider(f).disabled, 'Valider actif trop tôt');
    await toutPlacerRestant(f);
    verifier(!valider(f).disabled, 'Valider inactif');
    valider(f).click();
    valider(f).click();
    await attendre(() => f.c.journal.reponses.length > avant, 2000, 'réponse');
    await pause(200);
    verifier(f.c.journal.reponses.length === avant + 1, 'plusieurs réponses');
    const r = f.c.journal.reponses.at(-1);
    verifier(r.reponsesProposees === 2, `reponsesProposees ${r.reponsesProposees}`);
    verifier(Number.isInteger(r.temps) && r.temps >= 0, 'temps');
  });
  async function toutPlacerRestant(f) {
    const c = cases(f);
    await poserAuToucher(f, etiquetteDe(f, 'Bactérie B'), c[0]);
    await poserAuToucher(f, etiquetteDe(f, 'Bactérie C'), c[1]);
  }

  await controle('Tri 6 [logique] tout juste', ['triLames'], UNE, async (f) => {
    await lancerLaPartie(f);
    await toutPlacer(f);
    const avant = f.c.journal.reponses.length;
    valider(f).click();
    await attendre(() => f.c.journal.reponses.length > avant, 2000, 'réponse');
    await pause(150);
    verifier(f.d.querySelector('.bandeau-juste'), 'bandeau Juste');
    verifier(etiquettes(f).every((e) => e.classList.contains('tri-juste') && e.querySelector('.tri-marque')), 'coches');
    await attendre(() => compteur(f) === '2 / 2', 2500, 'question suivante');
  });

  await controle('Tri 7 [logique] partiel', ['triLames'], UNE, async (f) => {
    await lancerLaPartie(f);
    await toutPlacer(f, { faute: true });
    const avant = f.c.journal.reponses.length;
    valider(f).click();
    await attendre(() => f.c.journal.reponses.length > avant, 2000, 'réponse');
    await pause(150);
    const b = f.d.querySelector('.bandeau-faux');
    verifier(b && b.textContent.includes('2 sur 3 bien placées'), `bandeau ${b?.textContent}`);
    verifier(!b.textContent.includes('La bonne réponse'), 'détail de la bonne réponse');
    const fausse = etiquettes(f).filter((e) => e.classList.contains('tri-faux'));
    verifier(fausse.length === 1 && fausse[0].querySelector('.tri-bonne-case').textContent === '→ Réponse 1', 'étiquette fausse');
    const resultat = f.c.journal.reponses.at(-1).resultat;
    verifier(Math.abs(resultat - 2 / 3) < 0.001, `résultat ${resultat}`);
    verifier(evenements(f, 'correction').at(-1).detail.juste === false, 'événement correction');
    f.d.querySelector('.ecran-jeu-zone').dispatchEvent(new f.w.PointerEvent('pointerup', { bubbles: true, isPrimary: true }));
    await pause(300);
    verifier(compteur(f) === '1 / 2', 'appui trop tôt');
    await pause(800);
    f.d.querySelector('.ecran-jeu-zone').dispatchEvent(new f.w.PointerEvent('pointerup', { bubbles: true, isPrimary: true }));
    await attendre(() => compteur(f) === '2 / 2', 2000, 'question suivante');
  });

  await controle('Tri 8 [logique] aspects', ['triPetri', 'triTubes'], UNE, async (f, etat) => {
    await lancerLaPartie(f);
    const aspect = etat === 'triPetri' ? 'petri' : 'tubes';
    verifier(vue(f).classList.contains(`tri-aspect-${aspect}`), 'classe de l\'aspect');
    const c = cases(f);
    await poserAuToucher(f, etiquetteDe(f, 'Bactérie A'), c[0]);
    await glisser(f, etiquetteDe(f, 'Bactérie B'), centre(c[0]));
    await pause(300);
    await poserAuToucher(f, etiquetteDe(f, 'Bactérie C'), c[1]);
    const avant = f.c.journal.reponses.length;
    valider(f).click();
    await attendre(() => f.c.journal.reponses.length > avant, 2000, 'réponse');
    if (aspect === 'petri') verifier(c.every((x) => x.querySelector('.tri-case-libelle .scotch')), 'scotch des cases');
    else verifier(etiquettes(f).every((e) => e.matches('.tri-etiquette-tubes') && e.getAttribute('aria-label').startsWith('Bactérie')), 'tubes');
  });

  await controle('Tri 10 [logique] écartées', ['etiquetteIllisible', 'etiquettesEnDouble', 'tropDeCases'], UNE, async (f) => {
    await lancerLaPartie(f);
    verifier(compteur(f) === '1 / 1', `compteur ${compteur(f)}`);
  });

  await controle('Tri 10 [logique] sans clé Tri', ['sansCleTri'], UNE, async (f) => {
    f.c.ouvrirLaFiche();
    await attendre(() => f.d.querySelector('.fiche-jouer'), 3000, 'fiche');
    await pause(450);
    f.d.querySelector('.fiche-jouer').click();
    await attendre(() => f.c.journal.annonces.length > 0, 2000, 'annonce');
    verifier(f.c.journal.annonces[0] === "Ce niveau n'est pas encore prêt.", f.c.journal.annonces[0]);
    verifier(!ecranDeJeu(f), 'écran de jeu ouvert');
  });

  await controle('Tri 11 [mise en page]', ['triLames', 'triPetri', 'triTubes', 'triMaximal', 'etiquettesLongues'], TAILLES, async (f, etat) => {
    await lancerLaPartie(f);
    const z = zone(f).getBoundingClientRect();
    for (const e of zone(f).querySelectorAll('*')) {
      if (e.closest('.carte-lue, .tri-annonce, .vue-de-jeu[data-place="suivante"]')) continue;
      const r = e.getBoundingClientRect();
      if (r.width === 0) continue;
      verifier(r.left >= z.left - 1 && r.right <= z.right + 1, `${e.className} déborde (${Math.round(r.left)}–${Math.round(r.right)})`);
    }
    const reserve = f.d.querySelector('.reserve-bandeau').getBoundingClientRect();
    const v = valider(f).getBoundingClientRect();
    verifier(v.bottom <= reserve.top + 1, `Valider (${Math.round(v.bottom)}) sous la réserve (${Math.round(reserve.top)})`);
    for (const c of cases(f)) {
      const r = c.getBoundingClientRect();
      verifier(r.width >= 44 && r.height >= 44, `case ${Math.round(r.width)} × ${Math.round(r.height)}`);
      verifier(r.bottom <= v.top + 1, 'case sur Valider');
    }
    for (const e of etiquettes(f)) {
      const r = e.getBoundingClientRect();
      verifier(r.width >= 44 && r.height >= 44 - 8, `étiquette ${Math.round(r.width)} × ${Math.round(r.height)}`);
    }
    if (etat === 'triMaximal') {
      verifier(cases(f).length === 6, 'six cases');
      const enonce = vue(f).querySelector('.tri-enonce');
      verifier(enonce && enonce.getBoundingClientRect().height > 8, 'énoncé invisible');
      const c = cases(f)[0];
      for (const e of etiquettes(f)) await poserAuToucher(f, e, c);
      const rc = c.getBoundingClientRect();
      for (const e of etiquettes(f)) {
        const r = e.getBoundingClientRect();
        verifier(r.bottom <= rc.bottom + 1 && r.top >= rc.top - 1, 'étiquette hors de la case pleine');
      }
    }
    if (f.l >= 600) verifier(vue(f).querySelector('.tri-colonne').getBoundingClientRect().width <= 560 + 0.5, 'colonne trop large');
  });

  await controle('Tri 14 [logique] geste mimé', ['triLames'], UNE, async (f) => {
    f.c.ouvrirLaFiche();
    await attendre(() => f.d.querySelector('.geste-tri'), 3000, 'geste du Tri');
    const g = f.d.querySelector('.geste-tri');
    verifier(g.querySelector('.geste-tri-etiquette') && g.querySelectorAll('.geste-tri-case').length === 2 && g.querySelector('.geste-tri-doigt'), 'éléments');
    await pause(1700);
    const animations = g.getAnimations({ subtree: true });
    verifier(animations.length > 0, 'pas animé');
    for (const a of animations) for (const k of a.effect.getKeyframes()) for (const cle of Object.keys(k)) verifier(['offset', 'computedOffset', 'easing', 'composite', 'transform', 'opacity'].includes(cle), `propriété animée ${cle}`);
    await pause(4800);
    verifier(g.getAnimations({ subtree: true }).length === 0, 'encore animé après trois cycles');
  });
  void TRI; void attenduDe;
}
