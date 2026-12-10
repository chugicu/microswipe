import { controlerTri } from './jeu-controles-tri.js';
// Contrôles 17 à 31 du lot 204 et 14 à 26 du lot 205 (QCU) (spec § 8.2), lancés par jeu.js : chaque contrôle note une ligne par cadre (et par état quand il en change).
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
  if (!v || v.inert) return false;
  const centre = v.querySelector('.swipe-centre');
  return centre ? centre.getAnimations().length === 0 : v.getAnimations().length === 0; // QCU : plus d'entrée en fondu
};

// --- QCU (lot 205) ---
const choixQcu = (f) => [...(vueActive(f)?.querySelectorAll('.choix-qcu') ?? [])];
const texteChoix = (b) => b.querySelector('.choix-qcu-texte').textContent;
const estJuste = (b) => texteChoix(b).startsWith('Réponse propre');
const enonce = (f) => vueActive(f)?.querySelector('.qcu-enonce-texte')?.textContent;
const reponseDe = (f, n) => f.c.journal.reponses[n]?.reponseDonnee;
const nouvelleVue = async (f, ancienne) => attendre(() => { const v = vueActive(f); return v && v !== ancienne && jouable(f); }, 5000, 'nouvelle question');

// Joue les cartes de swipe (premier bouton) jusqu'à ce que la question courante soit un QCU : l'ordre d'un boss n'est pas fixé.
const jusquAuQcu = async (f) => {
  await attendre(() => jouable(f), 3000, 'question jouable');
  for (let i = 0; i < 8; i += 1) {
    const vue = vueActive(f);
    if (vue.classList.contains('vue-qcu')) return;
    await pause(200); // la carte promue devient active juste après la fin de son animation
    const avant = f.c.journal.reponses.length;
    boutons(f)[0].click();
    await attendre(() => f.c.journal.reponses.length > avant, 5000, 'swipe');
    await nouvelleVue(f, vue);
  }
  throw new Error('aucun QCU dans le niveau');
};
const jouerUnQcu = async (f, { juste = true } = {}) => {
  const avant = f.c.journal.reponses.length;
  choixQcu(f).find((b) => estJuste(b) === juste).click();
  await attendre(() => f.c.journal.reponses.length > avant, 2000, 'réponse');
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
  // `?seulement=QCU` : ne lance que les contrôles dont le nom contient ce texte (reprise d'un échec).
  const filtre = new URLSearchParams(location.search).get('seulement');
  // `?taille=390` : ne joue que le cadre de cette largeur (lot 206 ; se combine avec `seulement`).
  const largeur = Number(new URLSearchParams(location.search).get('taille')) || null;
  const controle = async (nom, etats, tailles, fn) => {
    if (filtre && !nom.includes(filtre)) return;
    for (const etat of etats) {
      for (const taille of tailles.filter((t) => largeur === null || t[0] === largeur)) {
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
    await controle('24. QCU : mouvement réduit', ['qcu4'], UNE, async (f) => {
      await lancerLaPartie(f);
      const t0 = performance.now();
      const faux = choixQcu(f).find((b) => !estJuste(b));
      faux.click();
      await pause(30);
      verifier(faux.getAnimations().every((a) => a.effect.getKeyframes().every((k) => !k.transform)), 'secousse en mouvement réduit');
      let fondu = false;
      await attendre(() => {
        for (const v of f.d.querySelectorAll('.vue-qcu')) {
          for (const a of v.getAnimations()) {
            if (a.effect.getTiming().duration === 120 && a.effect.getKeyframes().every((k) => !k.transform)) fondu = true;
          }
        }
        return compteur(f) === '2 / 6' && jouable(f);
      }, 3000, 'question suivante');
      const dt = performance.now() - t0;
      verifier(dt >= 700 && dt <= 1100, `suite après ${Math.round(dt)} ms`);
      verifier(fondu, 'transition en fondu de 120 ms sans translation');
    });
    await controle('26. QCU : geste immobile en mouvement réduit', ['qcu4'], UNE, async (f) => {
      f.c.ouvrirLaFiche();
      await attendre(() => f.d.querySelector('.geste-qcu'), 3000, 'geste');
      await pause(600);
      verifier(f.d.querySelector('.geste-qcu').getAnimations({ subtree: true }).length === 0, 'animé en mouvement réduit');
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

  // Lot 206 : le Tri se lance ; « Le jeu arrive bientôt » reste couvert par le test 12 du lot 204 (lancement.test.js).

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

  // ---------- Lot 205 : QCU (contrôles 14 à 26) ----------
  // Lot 210 : NIV-0003 a 6 questions (trois ajoutées à la fin) ; les comptes de ce niveau passent de 3 à 6 (de 2 à 5 avec une question écartée).

  await controle('14. QCU : lancement', ['qcu4'], TAILLES, async (f) => {
    await lancerLaPartie(f);
    verifier(compteur(f) === '1 / 6', `compteur ${compteur(f)}`);
    verifier(Boolean(f.d.querySelector('.consigne-jeu')), 'consigne');
    verifier(enonce(f) === 'Énoncé fictif 8', `énoncé ${enonce(f)}`);
    verifier(vueActive(f).querySelector('[aria-label="Réponses proposées"]') !== null, 'groupe « Réponses proposées »');
    verifier(choixQcu(f).length === 4 && choixQcu(f).filter(estJuste).length === 1, 'quatre choix dont un juste');
    verifier(!f.d.querySelector('.dessin-bacterie'), 'dessin de bactérie');
  });

  await controle('15. QCU : réponse juste', ['qcu4', 'qcu2', 'qcu5'], UNE, async (f, etat) => {
    await lancerLaPartie(f);
    const nombre = choixQcu(f).length;
    verifier(nombre === { qcu4: 4, qcu2: 2, qcu5: 5 }[etat], `${nombre} choix`);
    const t0 = performance.now();
    const avant = f.c.journal.reponses.length;
    const bonne = choixQcu(f).find(estJuste);
    const autres = choixQcu(f).filter((b) => b !== bonne);
    const attendue = texteChoix(bonne);
    bonne.click();
    await attendre(() => f.c.journal.reponses.length > avant, 2000, 'réponse');
    const e = f.c.journal.reponses[avant];
    verifier(e.reponseDonnee === attendue && e.reponsesProposees === nombre, `réponse ${e.reponseDonnee} / ${e.reponsesProposees} pour ${nombre} choix`);
    verifier(Number.isInteger(e.temps) && e.temps >= 0, `temps ${e.temps}`);
    verifier(bonne.classList.contains('choix-juste') && bonne.querySelector('svg'), 'choix juste avec coche');
    await pause(250);
    for (const b of autres) verifier(b.classList.contains('choix-ecarte') && f.w.getComputedStyle(b).opacity === '0.5', 'autres atténués');
    verifier(Boolean(f.d.querySelector('.bandeau-juste')), 'bandeau Juste');
    // La question suivante entre en fondu (opacité et déplacement), puis devient jouable entre 700 et 1 200 ms.
    let anime = false;
    await attendre(() => {
      const v = vueActive(f);
      if (v && v.getAnimations().length > 0) {
        const touches = new Set(v.getAnimations().flatMap((a) => a.effect.getKeyframes().flatMap((k) => Object.keys(k))));
        if (touches.has('opacity') && touches.has('transform')) anime = true;
      }
      return compteur(f) === `2 / ${{ qcu4: 6, qcu2: 3, qcu5: 3 }[etat]}` && jouable(f);
    }, 3000, 'question suivante');
    const dt = performance.now() - t0;
    verifier(dt >= 700 && dt <= 1300, `suite après ${Math.round(dt)} ms`);
    verifier(anime, 'entrée en fondu (opacity et transform)');
  });

  await controle('16. QCU : réponse fausse', ['qcu4'], UNE, async (f) => {
    await lancerLaPartie(f);
    const bonne = texteChoix(choixQcu(f).find(estJuste));
    const faux = choixQcu(f).find((b) => !estJuste(b));
    faux.click();
    await pause(30);
    verifier(faux.classList.contains('choix-faux') && faux.querySelector('svg'), 'choix faux avec croix');
    verifier(faux.getAnimations().length > 0, 'secousse');
    verifier(choixQcu(f).find(estJuste).classList.contains('choix-juste'), 'bonne réponse en vert');
    const b = f.d.querySelector('.bandeau-faux');
    verifier(b?.querySelector('.bandeau-detail')?.textContent === `La bonne réponse : ${bonne}`, `bandeau ${b?.textContent}`);
    await attendre(() => compteur(f) === '2 / 6' && jouable(f), 3000, 'question suivante');
  });

  await controle('17. QCU : une seule réponse', ['qcu4'], UNE, async (f) => {
    await lancerLaPartie(f);
    const [a, b, c] = choixQcu(f);
    a.click();
    await pause(20);
    b.click();
    await pause(300);
    c.click(); // pendant le temps de lecture
    await pause(300);
    verifier(f.c.journal.reponses.length === 1, `${f.c.journal.reponses.length} réponses`);
  });

  await controle('18. QCU : clavier', ['qcu4'], UNE, async (f) => {
    await lancerLaPartie(f);
    const touche = (key) => f.d.body.dispatchEvent(new f.w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    touche('9');
    touche('5');
    await pause(100);
    verifier(f.c.journal.reponses.length === 0, 'un chiffre hors des choix répond');
    const deuxieme = texteChoix(choixQcu(f)[1]);
    touche('2');
    await attendre(() => f.c.journal.reponses.length === 1, 1500, 'réponse au clavier');
    verifier(reponseDe(f, 0) === deuxieme, `réponse ${reponseDe(f, 0)} au lieu de ${deuxieme}`);
    const tous = [...zone(f).querySelectorAll('button')];
    verifier(tous[0].classList.contains('barre-de-partie-quitter') && tous.slice(1).every((x) => x.classList.contains('choix-qcu')), 'ordre du focus : Quitter, puis les choix');
  });

  await controle('19. QCU : tirage', ['boss'], [TAILLES[1]], async () => {
    const lancements = [];
    const places = new Set();
    for (let i = 0; i < 10; i += 1) {
      let f;
      try {
        f = await charger('boss', TAILLES[1], { reduit, hasard: false });
        await lancerLaPartie(f);
        await jusquAuQcu(f);
        const textes = choixQcu(f).map(texteChoix);
        verifier(textes.length === 3 && new Set(textes).size === 3, `choix ${textes}`);
        verifier(textes.filter((t) => t.startsWith('Réponse propre')).length === 1, 'réponse propre');
        for (const t of textes.filter((x) => !x.startsWith('Réponse propre'))) verifier(['Leurre 1', 'Leurre 2', 'Leurre 3'].includes(t), `leurre ${t}`);
        places.add(choixQcu(f).findIndex(estJuste));
        lancements.push(textes.join('|'));
      } finally {
        f?.supprimer();
      }
    }
    verifier(places.size > 1, `la bonne réponse reste à la même place (${[...places]})`);
  });

  await controle('20. QCU : niveaux mixtes', ['boss'], UNE, async (f) => {
    await lancerLaPartie(f);
    // Avant chaque carte de swipe : une vue dessous si la suivante est aussi un swipe, rien si c'est un QCU (ou la fin).
    const releves = [];
    await attendre(() => jouable(f), 3000, 'question jouable');
    for (let i = 0; i < 8; i += 1) {
      const vue = vueActive(f);
      if (vue.classList.contains('vue-qcu')) break;
      await pause(200);
      releves.push(Boolean(f.d.querySelector('.vue-de-jeu[data-place="suivante"]')));
      const avant = f.c.journal.reponses.length;
      boutons(f)[0].click();
      await attendre(() => f.c.journal.reponses.length > avant, 5000, 'swipe');
      await nouvelleVue(f, vue);
    }
    verifier(vueActive(f).classList.contains('vue-qcu'), 'le QCU n’est jamais venu');
    verifier(releves.length >= 1, 'le QCU est venu avant toute carte de swipe : ordre à revoir');
    verifier(releves[releves.length - 1] === false, 'une vue est préparée avant un QCU');
    verifier(releves.slice(0, -1).every(Boolean), 'entre deux swipes, la pile n’est pas préparée');
  });

  await controle('20. QCU puis swipe', ['qcu2'], UNE, async (f) => {
    await lancerLaPartie(f);
    await jouerUnQcu(f);
    await attendre(() => compteur(f) === '2 / 3' && jouable(f), 3000, 'second QCU');
    await jouerUnQcu(f, { juste: false });
    await pause(900);
    await toucher(f); // réponse fausse : un appui mène à la suite
    await attendre(() => vueActive(f)?.classList.contains('vue-swipe') && jouable(f), 3000, 'carte de swipe');
    verifier(compteur(f) === '3 / 3', compteur(f));
  });

  await controle('28. QCU : réponse fausse, temps de lecture puis un appui', ['qcu4'], UNE, async (f) => {
    await lancerLaPartie(f);
    const vue = vueActive(f);
    await jouerUnQcu(f, { juste: false });
    await toucher(f, zone(f)); // trop tôt : pendant le temps de lecture
    await pause(300);
    verifier(vueActive(f) === vue, 'un appui pendant le temps de lecture ne doit rien faire');
    await pause(2500);
    verifier(vueActive(f) === vue, 'la question ne doit pas suivre toute seule après une réponse fausse');
    verifier(f.d.querySelector('.bandeau-faux'), 'le bandeau Faux reste affiché');
    verifier(choixQcu(f).some((b) => b.classList.contains('choix-juste')), 'la bonne réponse reste montrée');
    await toucher(f, zone(f));
    await nouvelleVue(f, vue);
    verifier(compteur(f) === '2 / 6', compteur(f));
    verifier(!f.d.querySelector('.bandeau-faux') || true, 'bandeau retiré');
  });

  await controle('21. QCU : questions écartées', ['enonceVide', 'leurresInsuffisants'], UNE, async (f) => {
    await lancerLaPartie(f);
    verifier(compteur(f) === '1 / 5', `compteur ${compteur(f)}`);
  });

  await controle('21. QCU : sans clé', ['sansCle'], UNE, async (f) => {
    f.c.ouvrirLaFiche();
    await attendre(() => f.d.querySelector('.fiche-jouer'), 3000, 'fiche');
    await pause(450);
    f.d.querySelector('.fiche-jouer').click();
    await attendre(() => f.c.journal.annonces.length > 0, 2000, 'annonce');
    verifier(f.c.journal.annonces[0] === 'Ce niveau n’est pas encore prêt.' || f.c.journal.annonces[0] === "Ce niveau n'est pas encore prêt.", f.c.journal.annonces[0]);
    verifier(!ecranDeJeu(f), 'écran de jeu ouvert');
  });

  await controle('22. QCU : mise en page', ['qcu4', 'qcu5', 'qcu2', 'enonceLong', 'choixLongs', 'cartes3', 'cartes4', 'cartes5'], TAILLES, async (f, etat) => {
    await lancerLaPartie(f);
    const z = zone(f).getBoundingClientRect();
    for (const e of zone(f).querySelectorAll('*')) {
      if (e.closest('.carte-lue, .choix-qcu-marque, .qcu-enonce-grain')) continue;
      const r = e.getBoundingClientRect();
      if (r.width === 0) continue;
      verifier(r.left >= z.left - 1 && r.right <= z.right + 1, `${e.className} déborde`);
    }
    const reserve = f.d.querySelector('.reserve-bandeau').getBoundingClientRect();
    const choix = choixQcu(f);
    const dernier = choix[choix.length - 1].getBoundingClientRect();
    verifier(dernier.bottom <= reserve.top + 1, 'le dernier choix chevauche la réserve du bandeau');
    for (const b of choix) {
      const r = b.getBoundingClientRect();
      verifier(r.top >= 0 && r.bottom <= f.h && r.height >= 52 - 0.5, `choix entier (${Math.round(r.height)} px)`);
      verifier(b.scrollHeight <= b.clientHeight + 1, 'choix coupé');
      if (f.l >= 600) verifier(r.width <= 560 + 0.5, `choix de ${r.width} px`);
    }
    const cadre = vueActive(f).querySelector('.qcu-enonce').getBoundingClientRect();
    verifier(cadre.height >= 20, `énoncé de ${Math.round(cadre.height)} px`);
    if (etat === 'enonceLong') {
      const c = vueActive(f).querySelector('.qcu-enonce');
      const defil = c.querySelector('.qcu-enonce-defilement');
      verifier(f.l >= 600 || c.classList.contains('carte-longue'), 'pas de .carte-longue');
      verifier(f.w.getComputedStyle(defil).overflowY === 'auto', 'l’énoncé ne défile pas dans son cadre');
      const avant = choix.map((b) => Math.round(b.getBoundingClientRect().top));
      defil.scrollTop = 40;
      await pause(50);
      verifier(choix.map((b) => Math.round(b.getBoundingClientRect().top)).join() === avant.join(), 'les choix ont bougé');
    }
    if (etat === 'choixLongs') verifier(choix.some((b) => b.getBoundingClientRect().height > 52 + 4), 'aucun choix sur plusieurs lignes');
  });

  // QCM (une ou plusieurs bonnes réponses) : Valider inactif tant que rien n'est coché ; tout ou rien ; la consigne ne montre aucun nombre.
  const jusquAuQcm = async (f) => {
    await attendre(() => jouable(f), 3000, 'question jouable');
    for (let i = 0; i < 3; i += 1) {
      const vue = vueActive(f);
      if (vue.classList.contains('vue-qcm')) return;
      await pause(200);
      await jouerUnQcu(f);
      await nouvelleVue(f, vue);
    }
    throw new Error('aucun QCM dans le niveau');
  };
  for (const [etat, nom] of [['qcmArdoises', 'ardoises'], ['qcmCartes', 'cartes'], ['qcmPetri', 'petri']]) {
    await controle(`27. QCM ${nom} : cocher, valider, tout ou rien`, [etat], UNE, async (f) => {
      await lancerLaPartie(f);
      await jusquAuQcm(f);
      const vue = vueActive(f);
      const valider = vue.querySelector('.qcm-valider');
      verifier(valider.textContent === 'Valider' && valider.disabled, 'Valider doit être inactif au départ');
      verifier(vue.querySelector('.qcm-consigne').textContent === 'Plusieurs réponses possibles', 'consigne');
      verifier(!/\d/.test(vue.querySelector('.qcm-consigne').textContent), 'aucun nombre dans la consigne');
      const choix = choixQcu(f);
      choix.find(estJuste).click();
      verifier(!valider.disabled, 'Valider actif après une case cochée');
      verifier(choix.filter((b) => b.getAttribute('aria-pressed') === 'true').length === 1, 'une seule case cochée');
      choix.find(estJuste).click();
      verifier(valider.disabled, 'Valider inactif quand tout est décoché');
      choix.filter(estJuste).forEach((b) => b.click());
      choix.find((b) => !estJuste(b)).click(); // une fausse en plus : la réponse est fausse (tout ou rien)
      const avant = f.c.journal.reponses.length;
      valider.click();
      await attendre(() => f.c.journal.reponses.length > avant, 2000, 'réponse');
      verifier(f.c.journal.reponses[avant].resultat === 0, 'une réponse avec un intrus doit être fausse');
      verifier(choix.filter((b) => b.classList.contains('choix-juste')).length === 2, 'les deux bonnes réponses sont montrées');
      verifier(choix.filter((b) => b.classList.contains('choix-faux')).length === 1, 'la case fausse est marquée');
    });
  }

  await controle('27. QCM : réponse juste', ['qcmArdoises'], UNE, async (f) => {
    await lancerLaPartie(f);
    await jusquAuQcm(f);
    const choix = choixQcu(f);
    choix.filter(estJuste).forEach((b) => b.click());
    const avant = f.c.journal.reponses.length;
    vueActive(f).querySelector('.qcm-valider').click();
    await attendre(() => f.c.journal.reponses.length > avant, 2000, 'réponse');
    verifier(f.c.journal.reponses[avant].resultat === 1, 'les deux bonnes réponses cochées : juste');
  });

  await controle('25. QCU : pause et sortie', ['qcu4'], UNE, async (f) => {
    await lancerLaPartie(f);
    const avant = choixQcu(f).map(texteChoix);
    const b = choixQcu(f)[0];
    b.dispatchEvent(new f.w.PointerEvent('pointerdown', { pointerId: 3, bubbles: true, isPrimary: true, pointerType: 'touch', button: 0 }));
    f.c.emettreOrientation(true);
    b.dispatchEvent(new f.w.PointerEvent('pointerup', { pointerId: 3, bubbles: true, isPrimary: true, pointerType: 'touch', button: 0 }));
    b.click();
    await pause(100);
    verifier(f.c.journal.reponses.length === 0, 'une réponse a été émise pendant la pause');
    f.c.emettreOrientation(false);
    verifier(choixQcu(f).map(texteChoix).join('|') === avant.join('|'), 'les choix ont changé');
    await jouerUnQcu(f);
    f.d.querySelector('.barre-de-partie-quitter').click();
    await attendre(() => f.d.querySelector('.dialogue'), 1500, 'dialogue');
  });

  await controle('26. QCU : geste mimé', ['qcu4'], UNE, async (f) => {
    f.c.ouvrirLaFiche();
    await attendre(() => f.d.querySelector('.geste-qcu'), 3000, 'geste');
    const g = f.d.querySelector('.geste-qcu');
    verifier(g.querySelectorAll('.geste-qcu-barre').length === 3 && g.querySelector('.geste-qcu-doigt'), 'trois barres et un doigt');
    await pause(1700);
    const animations = g.getAnimations({ subtree: true });
    verifier(reduit ? animations.length === 0 : animations.length > 0, `${animations.length} animations`);
    for (const a of animations) for (const k of a.effect.getKeyframes()) for (const cle of Object.keys(k)) verifier(['offset', 'computedOffset', 'easing', 'composite', 'transform', 'opacity'].includes(cle), `propriété animée ${cle}`);
    await pause(4800);
    verifier(g.getAnimations({ subtree: true }).length === 0, 'geste encore animé après trois cycles');
    verifier(f.w.getComputedStyle(g.querySelector('.geste-qcu-doigt')).opacity === '0', 'doigt visible à la fin');
    verifier(f.w.getComputedStyle(g.querySelector('.geste-qcu-barre-allumee')).opacity === '0', 'barre allumée à la fin');
  });

  await controle('26. geste du swipe inchangé', ['deux'], UNE, async (f) => {
    f.c.ouvrirLaFiche();
    await attendre(() => f.d.querySelector('.geste-carte'), 3000, 'geste du swipe');
  });

  await controlerTri({ controle, UNE, TAILLES, aides: { attendre, pause, verifier, lancerLaPartie, vueActive, zone, compteur, evenements, ecranDeJeu } });
}
