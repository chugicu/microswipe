// Contrôles 17 à 31 du lot 204 (spec § 8.2), lancés par jeu.js : chaque contrôle note une ligne par cadre (et par état quand il en change).
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const proche = (a, b, t = 1) => Math.abs(a - b) <= t;
async function attendre(cond, delai = 3000, quoi = 'condition') {
  const t = performance.now();
  while (!cond()) {
    if (performance.now() - t > delai) throw new Error(`délai dépassé : ${quoi}`);
    await pause(20);
  }
}
const verifier = (cond, message) => { if (!cond) throw new Error(message); };

// --- Accès à l'appli du cadre ---
const ecranDeJeu = (f) => f.d.querySelector('.ecran-de-jeu');
const zone = (f) => f.d.querySelector('.ecran-jeu-zone');
const vueActive = (f) => f.d.querySelector('.vue-de-jeu[data-place="active"]');
const carte = (f) => vueActive(f)?.querySelector('.carte-swipe');
const boutons = (f) => [...(vueActive(f)?.querySelectorAll('.direction') ?? [])];
const bouton = (f, sens) => vueActive(f)?.querySelector(`.direction[data-sens="${sens}"]`);
const compteur = (f) => f.d.querySelector('.compteur-partie')?.textContent;
const evenements = (f, nom) => f.c.journal.evenements.filter((e) => e.nom === nom);

function matrice(element) {
  const t = element.ownerDocument.defaultView.getComputedStyle(element).transform;
  if (!t || t === 'none') return { a: 1, b: 0, e: 0, f: 0 };
  const v = t.match(/matrix\(([^)]+)\)/)[1].split(',').map(Number);
  return { a: v[0], b: v[1], e: v[4], f: v[5] };
}
const rotationDe = (element) => { const m = matrice(element); return (Math.atan2(m.b, m.a) * 180) / Math.PI; };

// La carte active est jouable : en place, aucune animation de montée en cours.
const jouable = (f) => {
  const v = vueActive(f);
  return v && !v.inert && v.querySelector('.swipe-centre').getAnimations().length === 0;
};

// Un appui n'importe où dans l'écran de jeu : finit la partie quand le bandeau « Faux » de la dernière question attend (hors des --duree-courte qui suivent son apparition).
async function toucher(f, cible = zone(f)) {
  await pause(220);
  cible.dispatchEvent(new f.w.PointerEvent('pointerup', { pointerId: 9, bubbles: true, cancelable: true, isPrimary: true, pointerType: 'touch', button: 0 }));
}

export async function lancerLaPartie(f, { attente = 300 } = {}) {
  f.c.ouvrirLaFiche();
  await attendre(() => f.d.querySelector('.fiche-jouer'), 3000, 'fiche');
  await pause(450);
  f.d.querySelector('.fiche-jouer').click();
  // « Jouer » mène droit au niveau : la fiche est retirée d'un coup et l'écran de jeu est là, sans montée ni fondu (la carte n'est jamais revue).
  // Le jeu prend la place de la fiche dans le même instant : dès que la fiche n'est plus là, l'écran de jeu y est déjà.
  await attendre(() => !f.d.querySelector('.fiche') || ecranDeJeu(f), 3000, 'fiche ou jeu');
  verifier(!f.d.querySelector('.fiche') ? Boolean(ecranDeJeu(f)) : true, 'la fiche est partie sans que le jeu soit là');
  await attendre(() => !f.d.querySelector('.fiche'), 3000, 'fiche retirée');
  verifier(f.d.querySelector('.ecran-enfant').getAnimations().length === 0, 'écran de jeu sans animation d\'entrée');
  await attendre(() => ecranDeJeu(f) && jouable(f), 3000, 'écran de jeu');
  await pause(attente);
}

// Attend la prochaine image du cadre (deux, pour être sûr que la dernière position est posée).
const image = async (f) => { await new Promise((r) => f.w.requestAnimationFrame(r)); await new Promise((r) => f.w.requestAnimationFrame(r)); };

// Glissement simulé sur la carte : `pas` déplacements régulièrement espacés sur `duree` ms.
async function glisser(f, dx, dy, { duree = 240, pas = 8, relacher = true } = {}) {
  const c = carte(f);
  const r = c.getBoundingClientRect();
  const x0 = r.left + r.width / 2;
  const y0 = r.top + r.height / 2;
  const ev = (type, x, y) => new f.w.PointerEvent(type, { pointerId: 7, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true, pointerType: 'touch', button: 0, buttons: type === 'pointerup' ? 0 : 1 });
  c.dispatchEvent(ev('pointerdown', x0, y0));
  for (let i = 1; i <= pas; i += 1) {
    await pause(duree / pas);
    c.dispatchEvent(ev('pointermove', x0 + (dx * i) / pas, y0 + (dy * i) / pas));
  }
  if (relacher) c.dispatchEvent(ev('pointerup', x0 + dx, y0 + dy));
  return c;
}

const repondreDroit = async (f, sens) => {
  const avant = f.c.journal.reponses.length;
  bouton(f, sens).click();
  await attendre(() => f.c.journal.reponses.length > avant, 2000, 'réponse');
};

export async function controler({ charger, noter, TAILLES, reduit }) {
  const controle = async (nom, etats, tailles, fn) => {
    for (const etat of etats) {
      for (const taille of tailles) {
        let f;
        const libelle = `${nom} · ${etat} · ${taille[0]} × ${taille[1]}`;
        try {
          f = await charger(etat, taille, { reduit });
          await fn(f, etat);
          verifier(f.c.journal.erreurs.length === 0, `erreurs : ${f.c.journal.erreurs.join(' ; ')}`);
          noter(libelle, true);
        } catch (e) {
          noter(libelle, false, e.message);
        }
        f?.supprimer();
      }
    }
  };
  const UNE = [TAILLES[1]];

  if (reduit) {
    await controle('30. mouvement réduit', ['deux'], TAILLES, async (f) => {
      await lancerLaPartie(f);
      const c = await glisser(f, 60, 0, { relacher: false });
      verifier(proche(rotationDe(c), 0, 0.01), `rotation ${rotationDe(c)}`);
      c.dispatchEvent(new f.w.PointerEvent('pointercancel', { pointerId: 7, bubbles: true }));
      await pause(100);
      bouton(f, 'droite').click(); // fausse : Q-000001 attend la gauche
      await pause(20);
      const anims = c.getAnimations();
      verifier(anims.length === 1 && anims[0].effect.getTiming().duration === 120, 'départ en fondu de 120 ms');
      verifier(anims[0].effect.getKeyframes().every((k) => !k.transform), 'départ sans déplacement');
      await attendre(() => f.d.querySelector('.bandeau-faux'), 2000, 'bandeau Faux');
      const p = f.d.querySelector('.bandeau-faux');
      verifier(p.getAnimations().every((a) => a.effect.getKeyframes().every((k) => !k.transform)), 'bandeau Faux sans translation');
      await attendre(() => jouable(f), 2000, 'carte suivante');
      bouton(f, 'gauche').click(); // juste
      await attendre(() => f.d.querySelector('.bandeau-juste'), 2000, 'bandeau');
      const b = f.d.querySelector('.bandeau-juste');
      verifier(b.getAnimations().every((a) => a.effect.getKeyframes().every((k) => !k.transform)), 'bandeau sans translation');
    });
    return;
  }

  await controle('17. lancement', ['deux'], TAILLES, async (f) => {
    await lancerLaPartie(f);
    verifier(!f.d.querySelector('.fiche'), 'fiche encore ouverte');
    const e = ecranDeJeu(f);
    verifier(e.getAttribute('role') === 'region' && e.getAttribute('aria-label') === 'Partie : Niveau fictif 1', `libellé ${e.getAttribute('aria-label')}`);
    verifier(!f.d.querySelector('.barre-haut') && !f.d.querySelector('.navigation'), 'bandeaux présents');
    verifier(e.querySelector('.zone-de-jeu'), 'pas de .zone-de-jeu');
    verifier(compteur(f) === '1 / 3', `compteur ${compteur(f)}`);
    verifier(proche(matrice(f.d.querySelector('.progression-partie-plein')).a, 0, 0.001), 'barre non vide');
    verifier(f.d.querySelector('.consigne-jeu')?.textContent === 'Consigne fictive 1', 'consigne');
    verifier(carte(f).textContent.includes('Énoncé fictif 1'), 'énoncé');
    verifier(carte(f).querySelector('.dessin-bacterie svg'), 'pas de dessin');
  });

  await controle('18. geste validé', ['deux', 'quatre', 'cinq'], UNE, async (f) => {
    await lancerLaPartie(f);
    const largeur = zone(f).getBoundingClientRect().width;
    const nombreDeBoutons = boutons(f).length;
    const reponseDeDroite = bouton(f, 'droite').querySelector('.direction-libelle').textContent;
    const c = await glisser(f, largeur * 0.31, 0);
    await pause(60);
    verifier(matrice(c).e > largeur * 0.31 + 2, 'la carte ne part pas');
    await attendre(() => f.c.journal.reponses.length === 1, 1500, 'réponse');
    const r = f.c.journal.reponses[0];
    verifier(r.reponseDonnee === reponseDeDroite || r.reponseDonnee.toLowerCase() === reponseDeDroite.toLowerCase(), `réponse ${r.reponseDonnee}`);
    verifier(r.reponsesProposees === nombreDeBoutons, `réponses proposées ${r.reponsesProposees} pour ${nombreDeBoutons} boutons`);
    verifier(Number.isInteger(r.temps) && r.temps >= 0, `temps ${r.temps}`);
    verifier(r.modeTest === false, 'modeTest');
  });

  await controle('19. geste trop court', ['deux'], TAILLES, async (f) => {
    await lancerLaPartie(f);
    const largeur = zone(f).getBoundingClientRect().width;
    const c = await glisser(f, largeur * 0.29, 0, { duree: 400 });
    await pause(1200);
    const m = matrice(c);
    verifier(proche(m.e, 0) && proche(m.f, 0) && proche(rotationDe(c), 0, 0.05), `carte en ${m.e}, ${m.f}`);
    verifier(f.c.journal.reponses.length === 0, 'réponse émise');
  });

  await controle('20. vitesse', ['deux'], UNE, async (f) => {
    await lancerLaPartie(f);
    let c = await glisser(f, 0, -40, { duree: 30, pas: 3 });
    await pause(1000);
    verifier(proche(matrice(c).f, 0) && f.c.journal.reponses.length === 0, 'geste rapide vers le haut : la carte devait revenir');
    c = await glisser(f, 40, 0, { duree: 30, pas: 3 });
    await attendre(() => f.c.journal.reponses.length === 1, 1500, 'geste rapide à droite : réponse');
  });

  await controle('21. allumage et rotation', ['deux'], TAILLES, async (f) => {
    await lancerLaPartie(f);
    const largeur = zone(f).getBoundingClientRect().width;
    const dx = 0.5 * 0.3 * largeur;
    const c = await glisser(f, dx, 0, { relacher: false });
    await image(f); // la carte et l'allumage sont posés une fois par image
    const calque = bouton(f, 'droite').querySelector('.direction-allumee');
    const opacite = Number(f.w.getComputedStyle(calque).opacity);
    const echelle = matrice(calque).a;
    verifier(proche(opacite, 0.6667, 0.02), `opacité ${opacite}`);
    verifier(proche(echelle, 1.0133, 0.005), `échelle ${echelle}`);
    verifier(proche(rotationDe(c), (dx / largeur) * 12, 0.2), `rotation ${rotationDe(c)}`);
    c.dispatchEvent(new f.w.PointerEvent('pointerup', { pointerId: 7, bubbles: true }));
  });

  await controle('22. boutons et clavier', ['deux'], UNE, async (f) => {
    await lancerLaPartie(f);
    await repondreDroit(f, 'gauche');
    verifier(f.c.journal.reponses[0].reponseDonnee === 'Réponse 1', 'bouton gauche');
    await attendre(() => jouable(f), 1500, 'carte suivante');
    f.d.body.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await attendre(() => f.c.journal.reponses.length === 2, 1500, 'flèche droite');
    verifier(f.c.journal.reponses[1].reponseDonnee === 'Réponse 2', 'flèche droite');
  });

  await controle('22. cinq directions : cases et recouvrement', ['cinq'], TAILLES, async (f) => {
    await lancerLaPartie(f);
    const rc = carte(f).getBoundingClientRect();
    const bd = bouton(f, 'bas-droite').getBoundingClientRect();
    // Case en bas à droite : sous la carte et à sa droite en grand écran ; sous la carte, au bord droit, sur téléphone (décision du 7 décembre).
    const z = zone(f).getBoundingClientRect();
    const aDroite = f.l >= 600 ? bd.left >= rc.right - 1 : bd.left >= (rc.left + rc.right) / 2 && proche(bd.right, z.right - 12, 1);
    verifier(aDroite && bd.top >= rc.bottom - 1, 'bas-droite hors de sa case');
    // Téléphone (5 directions) : deux boutons au-dessus et deux en dessous, aux bords gauche et droit, plus un bouton flottant au milieu à droite, devant la carte.
    if (f.l < 600) {
      const parEmplacement = (e) => boutons(f).find((b) => b.dataset.emplacement === e);
      const r = (e) => parEmplacement(e).getBoundingClientRect();
      const bord = 12;
      verifier(r('haut-gauche').bottom <= rc.top + 1 && proche(r('haut-gauche').left, z.left + bord, 2), 'haut-gauche : pas au-dessus de la carte, au bord gauche');
      verifier(r('haut-droite').bottom <= rc.top + 1 && proche(r('haut-droite').right, z.right - bord, 2), 'haut-droite : pas au-dessus de la carte, au bord droit');
      verifier(r('bas-gauche').top >= rc.bottom - 1 && proche(r('bas-gauche').left, z.left + bord, 2), 'bas-gauche : pas sous la carte, au bord gauche');
      verifier(r('bas-droite').top >= rc.bottom - 1 && proche(r('bas-droite').right, z.right - bord, 2), 'bas-droite : pas sous la carte, au bord droit');
      verifier(proche(r('haut-gauche').top, r('haut-droite').top, 1) && proche(r('bas-gauche').top, r('bas-droite').top, 1), 'les paires ne sont pas sur une même ligne');
      const d = r('flottante');
      verifier(proche(d.right, z.right - bord, 2), `flottante pas au bord droit (${d.right} pour ${z.right - bord})`);
      verifier(proche((d.top + d.bottom) / 2, (rc.top + rc.bottom) / 2, 4), 'flottante pas au milieu de la carte');
      verifier(d.left < rc.right - 1, 'flottante ne recouvre pas la carte');
      const dessus = f.d.elementFromPoint((d.left + d.right) / 2, (d.top + d.bottom) / 2);
      verifier(dessus && parEmplacement('flottante').contains(dessus), 'flottante pas devant la carte');
      const attendu = { gauche: 'haut-gauche', haut: 'haut-droite', bas: 'bas-gauche', 'bas-droite': 'bas-droite', droite: 'flottante' };
      for (const [sens, e] of Object.entries(attendu)) verifier(bouton(f, sens).dataset.emplacement === e, `${sens} devrait être « ${e} »`);
    }
    for (const b of boutons(f)) {
      if (f.l < 600 && b.dataset.emplacement === 'flottante') continue; // à 5 directions sur téléphone, le bouton flottant recouvre le bord de la carte
      const r = b.getBoundingClientRect();
      const recouvre = r.left < rc.right - 1 && r.right > rc.left + 1 && r.top < rc.bottom - 1 && r.bottom > rc.top + 1;
      verifier(!recouvre, `${b.dataset.sens} recouvre la carte`);
    }
  });

  await controle('22. étiquettes devant la carte', ['cinq'], TAILLES, async (f) => {
    await lancerLaPartie(f);
    for (const b of boutons(f)) {
      const c = carte(f);
      const rb = b.getBoundingClientRect();
      const rc = c.getBoundingClientRect();
      // La carte est tirée jusqu'au centre de l'étiquette : l'étiquette reste au-dessus, comme les autres.
      await glisser(f, rb.left + rb.width / 2 - (rc.left + rc.width / 2), rb.top + rb.height / 2 - (rc.top + rc.height / 2), { duree: 60, pas: 3, relacher: false });
      const dessus = f.d.elementFromPoint(rb.left + rb.width / 2, rb.top + rb.height / 2);
      verifier(dessus && b.contains(dessus), `${b.dataset.sens} : la carte passe devant l'étiquette (${dessus?.className})`);
      c.dispatchEvent(new f.w.PointerEvent('pointercancel', { pointerId: 7, bubbles: true }));
      await pause(900);
      verifier(f.c.journal.reponses.length === 0, 'réponse émise');
    }
  });

  await controle('22. glissement sans relâcher', ['deux'], UNE, async (f) => {
    await lancerLaPartie(f);
    const largeur = zone(f).getBoundingClientRect().width;
    const c = carte(f);
    const r = c.getBoundingClientRect();
    const x0 = r.left + r.width / 2;
    const y0 = r.top + r.height / 2;
    const ev = (type, x) => new f.w.PointerEvent(type, { pointerId: 9, clientX: x, clientY: y0, bubbles: true, cancelable: true, isPrimary: true, pointerType: 'touch', button: 0, buttons: 1 });
    const allumees = () => boutons(f).map((b) => [b.dataset.sens, Number(f.w.getComputedStyle(b.querySelector('.direction-allumee')).opacity)]);
    c.dispatchEvent(ev('pointerdown', x0));
    for (const [dx, attendu] of [[-0.31, 'gauche'], [-0.1, null], [0.1, null], [0.31, 'droite'], [0.05, null], [-0.31, 'gauche'], [0.31, 'droite']]) {
      c.dispatchEvent(ev('pointermove', x0 + dx * largeur));
      await pause(40);
      const lits = allumees().filter(([, o]) => o > 0.01).map(([s]) => s);
      verifier(lits.length === (attendu ? 1 : 0) && (!attendu || lits[0] === attendu), `à ${dx} : allumés ${lits.join(',') || 'aucun'} au lieu de ${attendu ?? 'aucun'}`);
    }
    c.dispatchEvent(new f.w.PointerEvent('pointercancel', { pointerId: 9, bubbles: true }));
  });

  await controle('23. juste', ['deux'], TAILLES, async (f) => {
    await lancerLaPartie(f);
    bouton(f, 'gauche').click();
    await attendre(() => f.c.journal.reponses.length === 1, 1500, 'réponse');
    const t0 = performance.now();
    const b = f.d.querySelector('.reserve-bandeau .bandeau-juste');
    verifier(b && b.getAttribute('role') === 'status' && b.textContent === 'Juste', 'bandeau « Juste »');
    await attendre(() => jouable(f), 1000, 'carte suivante');
    const delai = performance.now() - t0;
    verifier(delai <= 260, `carte suivante active après ${Math.round(delai)} ms`);
    verifier(f.d.querySelector('.bandeau-juste'), 'bandeau déjà parti');
    const largeur = zone(f).getBoundingClientRect().width;
    await glisser(f, -largeur * 0.4, 0, { duree: 60, pas: 3 });
    await attendre(() => f.c.journal.reponses.length === 2, 1500, 'second geste');
    verifier(!f.d.querySelector('.bandeau-juste') || f.d.querySelector('.bandeau-faux') === null, 'bandeau');
  });

  await controle('24. faux', ['deux'], TAILLES, async (f) => {
    await lancerLaPartie(f);
    // 1. Fausse, pas la dernière : un bandeau compact, rien ne bloque, la carte suivante est jouable tout de suite.
    const t0 = performance.now();
    await repondreDroit(f, 'droite');
    await attendre(() => f.d.querySelector('.bandeau-faux'), 1500, 'bandeau Faux');
    const b = f.d.querySelector('.bandeau-faux');
    verifier(b.querySelector('.bandeau-correction-texte')?.textContent === 'Faux', 'texte « Faux »');
    verifier(b.querySelector('.bandeau-detail')?.textContent === 'La bonne réponse : Réponse 1', b.querySelector('.bandeau-detail')?.textContent);
    verifier(b.getAttribute('role') === 'status' && b.querySelector('button') === null, 'role status, aucun bouton');
    await attendre(() => jouable(f), 1500, 'carte suivante');
    verifier(performance.now() - t0 <= 600, `carte suivante active après ${Math.round(performance.now() - t0)} ms`);
    verifier(!f.d.querySelector('.plateau-de-jeu').inert && !vueActive(f).inert, 'plateau bloqué');
    verifier(carte(f).textContent.includes('Énoncé fictif 2'), 'question suivante');
    const bas = Math.max(...boutons(f).map((x) => x.getBoundingClientRect().bottom));
    verifier(b.getBoundingClientRect().top >= bas - 1, 'le bandeau recouvre un bouton');
    verifier(f.d.querySelector('.panneau-correction') === null, 'plus de panneau');
    verifier(boutons(f).every((x) => !x.classList.contains('direction-faux') && !x.classList.contains('direction-juste')), 'état juste/faux sur la carte suivante');
    // 2. Sans réponse, le bandeau part tout seul après 5 s (une seule taille, pour ne pas allonger le contrôle).
    if (f.l === 390) {
      await pause(5000);
      await attendre(() => !f.d.querySelector('.bandeau-faux'), 1500, 'bandeau parti seul');
      await repondreDroit(f, 'gauche'); // Q2 juste
      await attendre(() => f.d.querySelector('.bandeau-juste'), 1500, 'bandeau Juste');
    } else {
      // 3. Répondre à la suivante retire le bandeau d'un coup, sans trace.
      await repondreDroit(f, 'gauche'); // Q2 juste
      await attendre(() => f.d.querySelector('.bandeau-juste'), 1500, 'bandeau Juste');
      verifier(!f.d.querySelector('.bandeau-faux'), 'le bandeau Faux persiste après la réponse suivante');
    }
    verifier(f.d.querySelectorAll('.reserve-bandeau > .bandeau-correction').length === 1, 'plus d’un bandeau');
    // 4. Dernière question fausse : le bandeau reste, le dessin n'est pas modifié, un appui finit la partie.
    await attendre(() => jouable(f), 1500, 'dernière carte');
    const dessin = carte(f).querySelector('.dessin-bacterie');
    const fills = () => [...dessin.querySelectorAll('ellipse, circle')].map((e) => f.w.getComputedStyle(e).fill).join('|');
    const avant = [dessin.outerHTML, fills(), dessin.className];
    await repondreDroit(f, 'gauche'); // Q3 attend la droite
    await attendre(() => f.d.querySelector('.bandeau-faux'), 1500, 'bandeau Faux final');
    verifier(f.d.querySelector('.bandeau-detail')?.textContent === 'La bonne réponse : Réponse 2', f.d.querySelector('.bandeau-detail')?.textContent);
    verifier(bouton(f, 'gauche').classList.contains('direction-faux') && bouton(f, 'droite').classList.contains('direction-juste'), 'états des boutons');
    verifier(dessin.outerHTML === avant[0] && fills() === avant[1] && dessin.className === avant[2], 'dessin modifié');
    const finsAvant = f.c.journal.fins.length;
    await toucher(f, f.d.querySelector('.barre-de-partie-quitter'));
    verifier(Boolean(ecranDeJeu(f)) && f.d.querySelector('.dialogue') === null && f.c.journal.fins.length === 0, `un appui sur Quitter ne finit pas la partie (écran ${Boolean(ecranDeJeu(f))}, dialogue ${Boolean(f.d.querySelector('.dialogue'))}, fins ${f.c.journal.fins.length}, avant ${finsAvant})`);
    await toucher(f);
    await attendre(() => !ecranDeJeu(f), 2000, 'fin de partie');
    verifier(f.c.journal.fins.length === 1, 'fin émise');
  });

  await controle('25. sortie', ['deux'], UNE, async (f) => {
    await lancerLaPartie(f);
    f.d.querySelector('.barre-de-partie-quitter').click();
    await pause(400);
    verifier(!ecranDeJeu(f) && !f.d.querySelector('.dialogue'), 'avant la première réponse : sortie directe');
    await lancerLaPartie(f);
    await repondreDroit(f, 'gauche');
    await attendre(() => jouable(f), 1500, 'carte suivante');
    f.d.querySelector('.barre-de-partie-quitter').click();
    await attendre(() => f.d.querySelector('.dialogue'), 1500, 'dialogue');
    verifier(f.d.querySelector('.dialogue-titre').textContent === 'Quitter la partie ?', 'titre');
    verifier(f.d.querySelector('.dialogue .bouton-danger')?.textContent === 'Quitter', 'bouton de danger');
    f.d.querySelector('.dialogue .bouton-secondaire').click();
    await pause(400);
    verifier(!f.d.querySelector('.dialogue') && ecranDeJeu(f), '« Continuer à jouer »');
    f.c.retour();
    await attendre(() => f.d.querySelector('.dialogue'), 1500, 'dialogue au Retour');
    f.c.retour();
    await pause(400);
    verifier(!f.d.querySelector('.dialogue') && ecranDeJeu(f), 'second Retour');
    f.d.querySelector('.barre-de-partie-quitter').click();
    await attendre(() => f.d.querySelector('.dialogue .bouton-danger'), 1500, 'dialogue');
    f.d.querySelector('.dialogue .bouton-danger').click();
    await pause(500);
    verifier(!ecranDeJeu(f), 'écran encore ouvert');
    verifier(f.c.journal.fins.length === 0, 'fin émise');
    const fermees = evenements(f, 'partie-fermee').map((e) => e.detail.raison);
    verifier(fermees.join() === 'quittee,quittee', `partie-fermee ${fermees}`);
    verifier(f.c.instance.partieEnCours() === false, 'partie encore en cours');
  });

  await controle('26. fin', ['deux'], UNE, async (f) => {
    await lancerLaPartie(f);
    for (const sens of ['gauche', 'gauche', 'droite']) {
      await attendre(() => jouable(f), 1500, 'carte');
      await repondreDroit(f, sens);
    }
    await attendre(() => !ecranDeJeu(f), 2000, 'fermeture');
    verifier(f.c.journal.fins.length === 1, `${f.c.journal.fins.length} fins`);
    await attendre(() => f.c.journal.annonces.length > 0, 1000, 'annonce');
    verifier(f.c.journal.annonces.at(-1) === `Niveau terminé · ${Math.round(f.c.journal.fins[0].score * 100)} %`, f.c.journal.annonces.at(-1));
    verifier(evenements(f, 'partie-fermee').at(-1).detail.raison === 'terminee', 'raison');
    verifier(f.c.instance.partieEnCours() === false, 'partie en cours');
  });

  await controle('27. pause', ['deux'], UNE, async (f) => {
    for (const mode of ['orientation', 'visibilite']) {
      if (mode === 'visibilite') {
        f.supprimer();
        Object.assign(f, await charger('deux', UNE[0], {}));
      }
      // Le geste part dès que la carte est jouable : le temps compté avant la pause reste négligeable.
      await lancerLaPartie(f, { attente: 0 });
      const c = await glisser(f, 50, 0, { relacher: false, duree: 20, pas: 2 });
      if (mode === 'orientation') f.c.emettreOrientation(true);
      else {
        Object.defineProperty(f.d, 'hidden', { configurable: true, get: () => true });
        f.d.dispatchEvent(new f.w.Event('visibilitychange'));
      }
      await pause(30);
      verifier(proche(matrice(c).e, 0), `${mode} : carte pas revenue`);
      await pause(1000);
      if (mode === 'orientation') f.c.emettreOrientation(false);
      else {
        Object.defineProperty(f.d, 'hidden', { configurable: true, get: () => false });
        f.d.dispatchEvent(new f.w.Event('visibilitychange'));
      }
      await pause(500);
      await repondreDroit(f, 'gauche');
      const temps = f.c.journal.reponses.at(-1).temps;
      verifier(temps >= 450 && temps <= 650, `${mode} : temps ${temps}`);
    }
  });

  await controle('28. question écartée', ['ecartee'], UNE, async (f) => {
    await lancerLaPartie(f);
    verifier(compteur(f) === '1 / 2', `compteur ${compteur(f)}`);
  });

  await controle('28. QCM', ['qcm'], UNE, async (f) => {
    f.c.ouvrirLaFiche();
    await attendre(() => f.d.querySelector('.fiche-jouer'), 3000, 'fiche');
    await pause(450);
    f.d.querySelector('.fiche-jouer').click();
    await attendre(() => f.c.journal.annonces.length > 0, 2000, 'annonce');
    verifier(f.c.journal.annonces[0] === 'Le jeu arrive bientôt', f.c.journal.annonces[0]);
    verifier(!ecranDeJeu(f), 'écran de jeu ouvert');
  });

  await controle('29. mise en page', ['deux', 'quatre', 'cinq', 'colonnes', 'long', 'libelles'], TAILLES, async (f, etat) => {
    await lancerLaPartie(f);
    const z = zone(f).getBoundingClientRect();
    for (const e of zone(f).querySelectorAll('*')) {
      if (e.closest('.carte-lue, .direction-marque, .vue-de-jeu[data-place="suivante"]')) continue;
      const r = e.getBoundingClientRect();
      if (r.width === 0) continue;
      verifier(r.left >= z.left - 1 && r.right <= z.right + 1, `${e.className} déborde (${Math.round(r.left)}–${Math.round(r.right)})`);
    }
    if (f.l >= 600) {
      verifier(z.width <= 560 + 0.5, `zone de ${z.width} px`);
      const e = ecranDeJeu(f).getBoundingClientRect();
      verifier(proche(z.left - e.left, e.right - z.right, 1.5), 'zone non centrée');
    }
    const c = carte(f);
    if (etat === 'long') {
      verifier(c.classList.contains('carte-longue'), 'pas de .carte-longue');
      const texte = c.querySelector('.carte-swipe-texte');
      verifier(c.scrollHeight <= c.clientHeight + 1 && texte.scrollHeight <= texte.clientHeight + 1, `texte coupé (${c.scrollHeight} > ${c.clientHeight})`);
    }
    if (etat === 'libelles') {
      for (const b of boutons(f)) {
        const lignes = b.querySelector('.direction-libelle').getClientRects();
        const hauteur = b.querySelector('.direction-libelle').getBoundingClientRect().height;
        const ligne = parseFloat(f.w.getComputedStyle(b).lineHeight) || 16;
        verifier(hauteur <= ligne * 2 + 1, `${b.dataset.sens} : plus de deux lignes`);
        verifier(b.getBoundingClientRect().width <= 128 + 0.5, `${b.dataset.sens} : ${b.getBoundingClientRect().width} px`);
        void lignes;
      }
    }
    if (etat === 'colonnes') verifier(c.textContent.includes('Antibiotique X'), 'colonne du fait');
  });

  await controle('31. événements', ['deux'], UNE, async (f) => {
    await lancerLaPartie(f);
    await repondreDroit(f, 'gauche');
    await attendre(() => jouable(f), 1500, 'carte 2');
    await repondreDroit(f, 'droite');
    await attendre(() => f.d.querySelector('.bandeau-faux'), 1500, 'bandeau Faux');
    const rangs = evenements(f, 'question-affichee').map((e) => e.detail.rang);
    verifier(rangs.join() === '1,2,3', `rangs ${rangs}`); // la question suivante est déjà posée : la faute n'arrête plus le jeu
    verifier(evenements(f, 'reponse-appliquee').length === 2 && evenements(f, 'correction').length === 2, 'reponse-appliquee et correction');
    verifier(evenements(f, 'correction').map((e) => e.detail.juste).join() === 'true,false', 'juste / faux');
    verifier(f.c.journal.evenements.every((e) => e.detail.modeTest === false), 'modeTest');
    verifier(evenements(f, 'partie-ouverte').length === 1, 'partie-ouverte');
  });
}
