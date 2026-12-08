// Gestes de la carte (lot 202 § 6.8) : doigt, pincement, molette, clavier. Ne dessine rien : il appelle le contrôle que carte.js lui donne.
// Un toucher est résolu ici, à la main : quand deux zones touchables se chevauchent, il va au point dont le centre est le plus proche.

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Vue zoomée : au doigt, le défilement est celui du système (carte.js) ; Safari annule alors le pointeur (pointercancel) et rien n'est fait ici.
// controle : { reglages, vue(), pointsActifs() → [bouton], debuterGlissement(), glisser(dy), finirGlissement(dy),
//   zoomerSur(rang), dezoomer(), basculer(), activerPoint(bouton), rangLePlusProche(yEcran), changerDeMonde(delta), defiler(dy), reveler(rang), mondeAffiche() }
export function installerLesGestes(surface, controle) {
  const { reglages } = controle;
  const pointeurs = new Map();
  let glissement = false;
  let toucherPossible = false;
  let pincement = null;
  let derniereMolette = -Infinity;
  const SILENCE_DE_MOLETTE = 180; // ms sans molette entre deux gestes

  const hors = (cible) => cible.closest && cible.closest('.bouton-tous-les-mondes');

  function pointLePlusProche(x, y) {
    let meilleur = null;
    let ecart = Infinity;
    for (const bouton of controle.pointsActifs()) {
      const r = bouton.getBoundingClientRect();
      const centre = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      const d = distance(centre, { x, y });
      if (d <= r.width / 2 && d < ecart) {
        ecart = d;
        meilleur = bouton;
      }
    }
    return meilleur;
  }

  function toucher(cible, x, y) {
    if (controle.vue() === 'zoom') {
      const point = pointLePlusProche(x, y);
      if (point) controle.activerPoint(point);
      else if (!cible.closest('.carte-boite') && !cible.closest('.carte-point')) controle.basculer();
      return;
    }
    const rang = cible.closest && cible.closest('[data-rang]');
    if (rang && !rang.classList.contains('carte-monde')) controle.zoomerSur(Number(rang.dataset.rang));
    else if (rang) controle.zoomerSur(Number(rang.dataset.rang));
    else controle.basculer();
  }

  surface.addEventListener('pointerdown', (e) => {
    if (hors(e.target)) return;
    pointeurs.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
    if (pointeurs.size === 1) {
      toucherPossible = true;
      glissement = false;
    } else if (pointeurs.size === 2) {
      toucherPossible = false;
      if (glissement) controle.finirGlissement(0);
      glissement = false;
      const [a, b] = [...pointeurs.values()];
      pincement = { depart: distance(a, b), fait: false };
    }
  });

  surface.addEventListener('pointermove', (e) => {
    const p = pointeurs.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pincement) {
      if (pincement.fait || pointeurs.size < 2) return;
      const [a, b] = [...pointeurs.values()];
      const rapport = distance(a, b) / pincement.depart;
      if (controle.vue() === 'zoom' && rapport < 1 - reglages.seuilPincement) {
        pincement.fait = true;
        controle.dezoomer();
      } else if (controle.vue() === 'pile' && rapport > 1 + reglages.seuilPincement) {
        pincement.fait = true;
        controle.zoomerSur(controle.rangLePlusProche((a.y + b.y) / 2));
      }
      return;
    }
    if (pointeurs.size !== 1) return;
    const dy = p.y - p.y0;
    if (!glissement && Math.hypot(p.x - p.x0, dy) > reglages.seuilGlissement) {
      toucherPossible = false;
      if (controle.vue() === 'zoom' && e.pointerType !== 'mouse') return; // défilement natif
      glissement = true;
      try { surface.setPointerCapture(e.pointerId); } catch (erreur) { /* pointeur déjà relâché */ }
      controle.debuterGlissement();
    }
    if (glissement) controle.glisser(dy);
  });

  function relacher(e, annule) {
    const p = pointeurs.get(e.pointerId);
    if (!p) return;
    pointeurs.delete(e.pointerId);
    if (pointeurs.size === 0) pincement = null;
    if (glissement && pointeurs.size === 0) {
      glissement = false;
      controle.finirGlissement(annule ? 0 : e.clientY - p.y0);
    } else if (toucherPossible && !annule && pointeurs.size === 0) {
      toucher(e.target, e.clientX, e.clientY);
    }
    if (pointeurs.size === 0) toucherPossible = false;
  }
  surface.addEventListener('pointerup', (e) => relacher(e, false));
  // Pincement sur iPhone : dans la vue zoomée, Safari garde les deux doigts pour le défilement et annule les pointeurs ; ses événements « gesture » donnent l'échelle.
  let geste = null;
  surface.addEventListener('gesturestart', () => { geste = { fait: false }; });
  surface.addEventListener('gesturechange', (e) => {
    if (!geste || geste.fait || pincement?.fait) return;
    if (controle.vue() === 'zoom' && e.scale < 1 - reglages.seuilPincement) {
      geste.fait = true;
      controle.dezoomer();
    } else if (controle.vue() === 'pile' && e.scale > 1 + reglages.seuilPincement) {
      geste.fait = true;
      controle.zoomerSur(controle.rangLePlusProche(e.clientY));
    }
  });
  surface.addEventListener('gestureend', () => { geste = null; });
  surface.addEventListener('pointercancel', (e) => relacher(e, true));

  // Au pointeur, le toucher est déjà traité : seul le clavier (detail 0) active un bouton par « click ».
  surface.addEventListener('click', (e) => {
    const bouton = e.target.closest('.carte-point, .carte-resume');
    if (!bouton || e.detail !== 0) return;
    if (bouton.classList.contains('carte-resume')) controle.zoomerSur(Number(bouton.dataset.rang));
    else controle.activerPoint(bouton);
  });

  surface.addEventListener('wheel', (e) => {
    e.preventDefault();
    const vue = controle.vue();
    if (e.ctrlKey) {
      if (vue === 'zoom' && e.deltaY > 0) controle.dezoomer();
      else if (vue === 'pile' && e.deltaY < 0) controle.zoomerSur(controle.rangLePlusProche(e.clientY));
      return;
    }
    if (vue === 'pile') {
      controle.defiler(-e.deltaY);
      return;
    }
    // Un geste (même avec l'inertie du pavé tactile) change d'un seul monde : on attend un silence avant d'accepter un nouveau geste.
    const maintenant = performance.now();
    const silence = maintenant - derniereMolette;
    derniereMolette = maintenant;
    if (e.deltaY === 0 || silence < SILENCE_DE_MOLETTE) return;
    controle.changerDeMonde(e.deltaY > 0 ? -1 : 1); // un cran vers le bas : monde précédent (dessous)
  }, { passive: false });

  surface.addEventListener('keydown', (e) => {
    if (controle.vue() !== 'zoom') return;
    if (e.key === 'PageUp') { e.preventDefault(); controle.changerDeMonde(-1); }
    if (e.key === 'PageDown') { e.preventDefault(); controle.changerDeMonde(1); }
  });

  // Un point qui reçoit le focus dans un autre monde y amène la caméra ; un résumé hors de l'écran se révèle.
  surface.addEventListener('focusin', (e) => {
    const point = e.target.closest && e.target.closest('.carte-point');
    if (point && controle.vue() === 'zoom') {
      const rang = Number(point.dataset.rang ?? point.closest('[data-rang]')?.dataset.rang);
      if (rang && rang !== controle.mondeAffiche()) controle.changerDeMonde(rang - controle.mondeAffiche(), true);
    }
    const resume = e.target.closest && e.target.closest('.carte-resume');
    if (resume && controle.vue() === 'pile') controle.reveler(Number(resume.dataset.rang));
  });
}
