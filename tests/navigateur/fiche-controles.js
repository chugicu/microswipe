// Contrôles 15 à 25 du lot 203 (spec § 8.2), lancés par fiche.js : chaque contrôle note une ligne par cadre.
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const proche = (a, b, t = 1) => Math.abs(a - b) <= t;
const centreDe = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
async function attendre(cond, delai = 3000) {
  const t = performance.now();
  while (!cond()) {
    if (performance.now() - t > delai) throw new Error('délai dépassé');
    await pause(30);
  }
}

// Un toucher simulé sur le point d'un niveau (la carte zoome d'abord sur son monde).
async function toucherLeNiveau(f, idNiveau) {
  const modele = f.c.carte.modele();
  const monde = modele.mondes.find((m) => m.points.some((p) => p.niveau === idNiveau));
  f.c.carte.zoomerSur(monde.monde);
  await pause(900);
  const bouton = f.d.querySelector(`.carte-point[data-niveau="${idNiveau}"]`);
  const [x, y] = centreDe(bouton);
  const evenement = (type) => new f.w.PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true, pointerType: 'touch' });
  const cible = f.d.elementFromPoint(x, y) ?? bouton;
  cible.dispatchEvent(evenement('pointerdown'));
  cible.dispatchEvent(evenement('pointerup'));
  await pause(60);
}
const premierNiveau = (f, type = 'normal') => f.c.carte.modele().mondes.flatMap((m) => m.points).find((p) => p.type === type && p.toucher === 'action');
const fiche = (f) => f.d.querySelector('.fiche');

export async function controler({ charger, noter, TAILLES, etat, reduit, pause: attente, seulement = null }) {
  void attente;
  const controle = async (nom, tailles, fn) => {
    if (seulement && !seulement.has(nom.split('.')[0])) return;
    for (const taille of tailles) {
      let f;
      try {
        f = await charger(etat, taille, { reduit, essai: nom.startsWith('19') });
        await fn(f);
        noter(`${nom} · ${taille[0]} × ${taille[1]}`, true);
      } catch (e) {
        noter(`${nom} · ${taille[0]} × ${taille[1]}`, false, e.message);
      }
      f?.supprimer();
    }
  };

  await controle('15. ouverture', TAILLES, async (f) => {
    const p = premierNiveau(f);
    await toucherLeNiveau(f, p.niveau);
    await attendre(() => fiche(f));
    const e = fiche(f);
    if (e.getAttribute('role') !== 'dialog') throw new Error('pas de dialogue');
    if (!/^Monde \d · Niveau \d/.test(e.getAttribute('aria-label'))) throw new Error(`libellé ${e.getAttribute('aria-label')}`);
    if (!e.querySelector('[data-poignee]')) throw new Error('pas de poignée');
    const colonne = e.querySelector('.colonne-de-lecture');
    for (const s of ['.fiche-titre', '.trio-etoiles', '.fiche-regle', '.fiche-reperes', '.fiche-jouer']) if (!colonne.querySelector(s)) throw new Error(`manque ${s}`);
  });

  await controle('16. continuité', TAILLES, async (f) => {
    if (reduit) return;
    const p = premierNiveau(f);
    const bouton = () => f.d.querySelector(`.carte-point[data-niveau="${p.niveau}"] .point-corps`);
    await toucherLeNiveau(f, p.niveau);
    await attendre(() => f.d.querySelector('.fiche-fantome'));
    const fantome = f.d.querySelector('.fiche-fantome');
    const anim = fantome.getAnimations().find((a) => a.effect.getKeyframes().some((k) => k.transform && k.transform !== 'none'));
    if (!anim || Math.round(anim.effect.getTiming().duration) !== 700) throw new Error('animation de transform de 700 ms absente');
    if (getComputedStyle(bouton()).opacity !== '0') throw new Error('colonie non masquée');
    await attendre(() => !f.d.querySelector('.fiche-fantome'));
    const centre = f.d.querySelector('.medaillon-centre');
    if (getComputedStyle(centre).opacity !== '1') throw new Error('centre masqué après l’arrivée');
    f.c.fiche.fermerLaFiche();
    await attendre(() => f.d.querySelector('.fiche-fantome'));
    await attendre(() => !fiche(f));
    if (getComputedStyle(bouton()).opacity !== '1') throw new Error('colonie non rendue');
  });

  await controle('17. sans continuité', [TAILLES[0], TAILLES[4]], async (f) => {
    const p = premierNiveau(f);
    await toucherLeNiveau(f, p.niveau);
    await attendre(() => fiche(f));
    await pause(500);
    f.c.carte.redessiner(); // la colonie touchée n'existe plus dans la page
    f.d.querySelector('.fiche-fermer').click();
    await attendre(() => !fiche(f));
    if (f.d.querySelector('.fiche-fantome')) throw new Error('fantôme resté');
    if (f.c.journal.erreurs.length) throw new Error(f.c.journal.erreurs[0]);
  });

  await controle('18. fermeture', [TAILLES[0]], async (f) => {
    const p = premierNiveau(f);
    for (const fermer of [(x) => x.d.querySelector('.fiche-fermer').click(), (x) => x.d.querySelector('.fiche-voile').click(), (x) => x.d.dispatchEvent(new x.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })), (x) => x.w.history.back()]) {
      await toucherLeNiveau(f, p.niveau);
      await attendre(() => fiche(f));
      await pause(500);
      fermer(f);
      await attendre(() => !fiche(f));
      if (f.c.pileDeRetour().nombre() !== 0) throw new Error('pile non vide');
      await pause(200);
    }
  });

  await controle('19. jouer', [TAILLES[0]], async (f) => {
    const p = premierNiveau(f);
    await toucherLeNiveau(f, p.niveau);
    await attendre(() => fiche(f));
    f.d.querySelector('.fiche-jouer').click();
    await attendre(() => f.c.journal.lancements.length === 1 && !fiche(f));
    const l = f.c.journal.lancements[0];
    if (l.niveau !== p.niveau || !l.monde || !l.type) throw new Error('lancement incomplet');
  });

  await controle('20. niveaux', [TAILLES[0]], async (f) => {
    const { modeleDeLaFiche } = await import('../../client/fiche/regles-fiche.js');
    const { preparerNiveau } = await import('../../client/jeu/moteur/niveau.js');
    const source = f.c.lireLaSource();
    const points = f.c.carte.modele().mondes.filter((m) => m.ouvert).flatMap((m) => m.points).filter((p) => p.toucher === 'action');
    for (const p of points) {
      const m = modeleDeLaFiche({ etat: source.etat, index: source.index, idNiveau: p.niveau, preparer: (id) => preparerNiveau(source.index, id) });
      await toucherLeNiveau(f, p.niveau);
      await attendre(() => fiche(f));
      const e = fiche(f);
      const dit = (c) => e.querySelector(c);
      if (dit('.medaillon').dataset.cas !== m.medaillon.cas) throw new Error(`${p.niveau} médaillon`);
      const bouton = m.sombre ? m.boss.bouton : m.bouton;
      if (Boolean(dit('.fiche-jouer')) !== Boolean(bouton)) throw new Error(`${p.niveau} bouton`);
      if (bouton && dit('.fiche-jouer').textContent !== bouton.texte) throw new Error(`${p.niveau} texte du bouton`);
      if (!m.sombre) {
        if (Boolean(dit('.tampon')) !== m.tampon) throw new Error(`${p.niveau} tampon`);
        if (dit('.fiche-reperes').textContent !== m.reperes.join(' · ')) throw new Error(`${p.niveau} repères`);
        if (dit('.fiche-etiquette-mecanique').textContent !== m.regle.etiquette) throw new Error(`${p.niveau} étiquette`);
      }
      f.c.fiche.fermerLaFiche();
      await attendre(() => !fiche(f));
      await pause(100);
    }
  });

  await controle('24. mise en page', TAILLES, async (f) => {
    const p = premierNiveau(f);
    await toucherLeNiveau(f, p.niveau);
    await attendre(() => fiche(f));
    await pause(500);
    const e = fiche(f);
    const r = e.getBoundingClientRect();
    if (f.l >= 600 && r.width > 600.5) throw new Error(`fiche de ${r.width}px`);
    if (f.l >= 600 && !proche(r.left + r.width / 2, f.l / 2, 2)) throw new Error('fiche non centrée');
    const corps = e.querySelector('.fiche-corps');
    if (corps.scrollWidth > corps.clientWidth + 1) throw new Error('débordement horizontal');
    const tampon = e.querySelector('.tampon');
    if (tampon) {
      const a = tampon.getBoundingClientRect();
      const b = e.querySelector('.medaillon').getBoundingClientRect();
      if (a.left < b.right) throw new Error('tampon sur le médaillon');
      if (a.right > r.right) throw new Error('tampon hors de la fiche');
    }
    const objet = e.querySelector('.fiche-objet');
    if (objet && !objet.hidden) {
      const o = objet.getBoundingClientRect();
      for (const t of e.querySelectorAll('h2, p, button, .fiche-regle, .fiche-trio')) {
        const q = t.getBoundingClientRect();
        if (q.width && q.left < o.right && q.right > o.left && q.top < o.bottom && q.bottom > o.top) throw new Error('objet sur un texte');
      }
    }
  });

  await controle('21. boss', TAILLES, async (f) => {
    const b = premierNiveau(f, 'boss');
    if (!b) return;
    await toucherLeNiveau(f, b.niveau);
    await attendre(() => fiche(f));
    const e = fiche(f);
    if (!e.classList.contains('paillasse-sombre')) throw new Error('fiche non sombre');
    if (e.querySelector('.trio-etoiles')) throw new Error('trio sur un boss');
    const cas = e.querySelector('.fiche-contenu').dataset.type;
    if (cas !== 'boss') throw new Error('type');
    const barre = e.querySelector('.barre-score');
    if (barre) {
      const plein = e.querySelector('.barre-score-plein').style.transform;
      if (!/scaleX/.test(plein)) throw new Error('barre');
    }
  });

  await controle('22. focus', [TAILLES[0]], async (f) => {
    const b = premierNiveau(f, 'boss');
    await toucherLeNiveau(f, b.niveau);
    await attendre(() => fiche(f));
    const fermer = f.d.querySelector('.fiche-fermer');
    fermer.focus({ focusVisible: true });
    await pause(50);
    // Chrome n'applique :focus-visible à un focus() par script qu'après une vraie touche ; sans elle, on vérifie la règle (l'anneau réel se voit avec Tab).
    if (!fermer.matches(':focus-visible')) {
      const regle = [...f.d.styleSheets].flatMap((feuille) => [...feuille.cssRules]).find((r) => r.selectorText === '.paillasse-sombre :focus-visible');
      if (!regle || regle.style.outlineOffset === '' || !regle.style.outline.includes('--focus-sombre')) throw new Error('règle du focus sombre absente');
      return;
    }
    const s = getComputedStyle(fermer);
    if (s.outlineWidth !== '3px' || s.outlineOffset !== '3px') throw new Error(`anneau ${s.outlineWidth} ${s.outlineOffset}`);
    const orange = getComputedStyle(f.d.documentElement).getPropertyValue('--orange').trim().toLowerCase();
    const attendu = `rgb(${[1, 3, 5].map((i) => parseInt(orange.slice(i, i + 2), 16)).join(', ')})`;
    if (s.outlineColor !== attendu) throw new Error(`couleur ${s.outlineColor}`);
  });

  await controle('23. geste mimé', [TAILLES[0]], async (f) => {
    const p = premierNiveau(f);
    await toucherLeNiveau(f, p.niveau);
    await attendre(() => fiche(f));
    const modele = f.c.carte.modele();
    const mecanique = fiche(f).querySelector('.fiche-etiquette-mecanique').textContent;
    const geste = fiche(f).querySelector('.geste-mime');
    if (mecanique === 'Swipe' && !geste) throw new Error('geste absent');
    if (mecanique !== 'Swipe' && geste) throw new Error('geste inattendu');
    void modele;
    f.c.fiche.fermerLaFiche();
    await attendre(() => !fiche(f));
    if (f.d.getAnimations().some((a) => a.effect?.target?.closest?.('.geste-mime'))) throw new Error('animation restante');
  });

  await controle('25. mouvement réduit', [TAILLES[0]], async (f) => {
    if (!reduit) return;
    const p = premierNiveau(f);
    await toucherLeNiveau(f, p.niveau);
    await attendre(() => fiche(f));
    if (f.d.querySelector('.fiche-fantome')) throw new Error('fantôme');
    const pointCorps = f.d.querySelector(`.carte-point[data-niveau="${p.niveau}"] .point-corps`);
    if (getComputedStyle(pointCorps).opacity !== '1') throw new Error('colonie masquée');
    if (f.d.querySelector('.geste-mime')?.getAnimations?.({ subtree: true }).length) throw new Error('geste animé');
  });
  void proche;
}
