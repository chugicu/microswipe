// Page de vérification du lot 216 (contrôles ST1 à ST8) : la carte sur quinze mondes fictifs, Profil et le menu du style, avec un dépôt en mémoire.
// Sans paramètre : la page de contrôle. Avec ?cadre=pile|zoom|menu&style=serieux|cartoon (&monde=1 à 15) : l'appli seule, dans l'état demandé (captures).
const params = new URLSearchParams(location.search);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const MONDES = 15;

if (params.has('cadre')) await monterLAppli();
else monterLesControles();

// --- L'appli dans son cadre ---

async function monterLAppli() {
  document.body.classList.add('cadre');
  const erreurs = [];
  const erreurNative = console.error.bind(console);
  console.error = (...a) => { erreurs.push(a.map(String).join(' ')); erreurNative(...a); };
  window.addEventListener('error', (e) => erreurs.push(e.message));

  const [matieres, navigation, routeur, carteModule, source, fiche, demarrage, style, objets, cartoon, fioles, paquets, lecture, niveau, toutOuvert] = await Promise.all([
    '../../client/design/matieres.js', '../../client/navigation/demarrage.js', '../../client/navigation/routeur.js', '../../client/carte/carte.js',
    '../../client/carte/source.js', '../../client/fiche/fiche-du-niveau.js', '../../client/style/demarrage.js', '../../client/design/style-des-dessins.js',
    '../../client/design/objets.js', '../../client/design/objets-cartoon.js', '../../client/bestiaire/fioles.js', '../../client/donnees-fictives/paquets-fictifs.js',
    '../../client/jeu/moteur/lecture.js', '../../client/jeu/moteur/niveau.js', '../client/carte/etat-tout-ouvert.js',
  ].map((m) => import(m)));

  // Quinze mondes de cinq niveaux, copies du premier niveau fictif et de sa composition : tous jouables.
  const paquet = paquets.paquetInternesFictif();
  const [monde] = paquet.mondes;
  const [modele] = paquet.niveaux;
  const composition = paquet.composition.filter((c) => c.Niveau === modele.ID);
  const milieux = ['sang', 'bcp', 'chocolat'];
  const deux = (n) => String(n).padStart(2, '0');
  paquet.mondes = Array.from({ length: MONDES }, (_, i) => ({ ...monde, ID: `MON-${deux(i + 1)}`, Ordre: String(i + 1), Nom: `Monde fictif ${i + 1}`, Milieu: milieux[i % 3] }));
  paquet.niveaux = paquet.mondes.flatMap((m, i) => Array.from({ length: 5 }, (_, j) => ({ ...modele, ID: `NIV-${deux(i + 1)}${deux(j + 1)}`, Monde: m.ID, Ordre: String(j + 1), Titre: `Niveau fictif ${j + 1}` })));
  paquet.composition = paquet.niveaux.flatMap((n, i) => composition.map((c, j) => ({ ...c, ID: `CMP-${i}-${j}`, Niveau: n.ID })));
  const index = lecture.indexerPaquet(paquet);
  const etat = { index, etat: toutOuvert.etatProvisoire(index, (id) => niveau.preparerNiveau(index, id)), apparence: 'normale', etoilesVisibles: true };

  matieres.installerMatieres();
  fioles.installerFioles(document);
  source.definirSourceDeLaCarte({ lire: () => etat, ecouter: () => () => {} });
  let carte = null;
  routeur.definirEcran('carte', (conteneur) => { carte = carteModule.creerCarte(conteneur); });
  fiche.demarrerFiche();
  const magasin = new Map();
  const depot = { lire: async (c) => magasin.get(c), ecrire: async (l) => { magasin.set(l.cle, structuredClone(l)); } };
  const suivi = demarrage.demarrerStyle({ depot });
  await suivi.pret;
  if (params.has('style')) style.definirStyleDesDessins(params.get('style'));
  navigation.afficherLaNavigation(document.getElementById('appli'), { etatDeLInstallation: () => ({ installee: false, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });
  await document.fonts.ready;
  await pause(100);

  const numero = Number(params.get('monde') ?? 1);
  carte.zoomerSur(`MON-${deux(numero)}`, { transition: false });
  if (params.get('cadre') === 'pile') carte.dezoomer();
  if (params.get('cadre') === 'menu') {
    document.querySelector('.navigation .onglet[data-onglet="profil"]').click();
    document.querySelector('[data-ligne="style-des-dessins"]').click();
  }
  await pause(700);
  window.controles = { carte, magasin, suivi, erreurs, style, fiche, objets: { serieux: objets.OBJETS_DE_PAILLASSE, cartoon: cartoon.OBJETS_CARTOON } };
}

// --- La page de contrôle ---

function monterLesControles() {
  document.body.classList.add('controle');
  const TAILLES = ['320x640', '390x844', '768x1024'];
  const STYLES = ['cartoon', 'serieux'];
  const $ = (s) => document.querySelector(s);
  const attend = (cond, message) => { if (!cond) throw new Error(message); };
  const proche = (a, b, t = 1) => Math.abs(a - b) <= t;
  const rect = (e) => e.getBoundingClientRect();

  async function charger(taille, requete) {
    const [l, h] = taille.split('x').map(Number);
    const cadre = document.createElement('iframe');
    cadre.style.width = `${l}px`;
    cadre.style.height = `${h}px`;
    $('#cadre').replaceChildren(cadre);
    await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.src = `style.html?${requete}`; });
    for (let i = 0; i < 200 && !cadre.contentWindow.controles; i += 1) await pause(50);
    const w = cadre.contentWindow;
    attend(w.controles, 'le cadre ne démarre pas');
    return { w, d: w.document, c: w.controles, l, h, $: (s) => w.document.querySelector(s), $$: (s) => [...w.document.querySelectorAll(s)] };
  }

  // Points du contour réel d'un objet, à l'écran : le rectangle d'un dessin tourné est bien plus grand que lui.
  function contour(f, conteneur, { rotation, echelle }) {
    const svg = conteneur.querySelector('svg');
    const cadre = rect(conteneur);
    const [cx, cy] = [cadre.left + cadre.width / 2, cadre.top + cadre.height / 2];
    const [mx, my] = [Number(svg.getAttribute('width')) / 2, Number(svg.getAttribute('height')) / 2];
    const a = (rotation * Math.PI) / 180;
    const points = [];
    for (const forme of svg.querySelectorAll('path, rect, circle, ellipse')) {
      const m = forme.getCTM();
      const longueur = forme.getTotalLength();
      const pas = Math.max(4, Math.ceil(longueur / 4));
      for (let i = 0; i <= pas; i += 1) {
        const p = forme.getPointAtLength((longueur * i) / pas).matrixTransform(m);
        const [x, y] = [(p.x - mx) * echelle, (p.y - my) * echelle];
        points.push([cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]);
      }
    }
    return points;
  }
  const dedans = (points, r) => points.some(([x, y]) => x > r.left && x < r.right && y > r.top && y < r.bottom);
  const variable = (e, nom) => parseFloat(e.style.getPropertyValue(nom));
  const objetsDuDom = (f, selecteur) => f.$$(selecteur);
  const modele = (f) => f.c.carte.modele().mondes;
  const nomsAffiches = (f, selecteur) => f.$$(`${selecteur} svg`).map((s) => s.getAttribute('viewBox'));
  const vueDe = (o) => o.vue ?? `0 0 ${o.largeur} ${o.hauteur}`;
  function verifierLeStyle(f, style) {
    const attendus = modele(f).map((m) => vueDe(f.c.objets[style].find((o) => o.nom === m.objet)));
    for (const s of ['.carte-objet', '.carte-objet-pile']) {
      const vus = nomsAffiches(f, s);
      attend(vus.length === MONDES && JSON.stringify([...vus].sort()) === JSON.stringify([...attendus].sort()), `${s} : objets d'un autre style`);
    }
  }
  const ouvrirProfil = (f) => f.$('.navigation .onglet[data-onglet="profil"]').click();
  const lame = (f) => f.$('[data-ligne="style-des-dessins"]');
  const carteDuMenu = (f, style) => f.$(`.style-carte[data-style="${style}"]`);
  const attendreSans = async (f, s) => { for (let i = 0; i < 60 && f.$(s); i += 1) await pause(50); attend(!f.$(s), `${s} encore là`); };

  const CONTROLES = {
    ST1: ['pile, quinze mondes, chaque style', async (taille) => {
      const defauts = [];
      for (const style of STYLES) {
        const f = await charger(taille, `cadre=pile&style=${style}`);
        verifierLeStyle(f, style);
        const colonne = rect(f.$('.carte'));
        const echelleDeLaPile = rect(f.$('.carte-boite')).width / 310;
        const resumes = f.$$('.carte-resume').map((e) => ({ monde: e.dataset.monde, zones: [rect(e), rect(e.querySelector('.resume-scotch'))], milieu: rect(e).left + rect(e).width / 2, centre: rect(e).top + rect(e).height / 2 }));
        attend(resumes.length === MONDES, `${resumes.length} résumés`);
        objetsDuDom(f, '.carte-objet-pile').forEach((e, i) => {
          const o = f.c.objets[style].find((x) => x.nom === modele(f)[i].objet);
          const nom = `${style} ${o.nom}`;
          const r = rect(e);
          if (!proche(r.left + r.width / 2, resumes[i].milieu + o.posePile.x * echelleDeLaPile) || !proche(r.top + r.height / 2, resumes[i].centre + o.posePile.y * echelleDeLaPile)) defauts.push(`${nom} : mauvaise place`);
          if (e.offsetWidth !== o.largeur || e.offsetHeight !== o.hauteur || !proche(variable(e, '--echelle'), o.posePile.echelle * echelleDeLaPile, 0.01) || variable(e, '--rotation') !== o.posePile.rotation) defauts.push(`${nom} : mauvaise taille`);
          if (style === 'serieux') return;
          const points = contour(f, e, { rotation: o.posePile.rotation, echelle: o.posePile.echelle * echelleDeLaPile });
          for (const s of resumes) if (s.zones.some((z) => dedans(points, z))) defauts.push(`${nom} : recouvre le résumé de ${s.monde}`);
          if (points.some(([x]) => x < colonne.left || x > colonne.right)) defauts.push(`${nom} : sort de la colonne`);
        });
      }
      attend(defauts.length === 0, defauts.join(' ; '));
    }],
    ST2: ['vue zoomée, chaque style', async (taille) => {
      const defauts = [];
      for (const style of STYLES) {
        const f = await charger(taille, `cadre=zoom&style=${style}`);
        verifierLeStyle(f, style);
        for (const m of modele(f)) {
          f.c.carte.zoomerSur(m.monde, { transition: false });
          await pause(60);
          const racine = f.$(`.carte-monde[data-monde="${m.monde}"]`);
          const boite = rect(racine.querySelector('.carte-boite'));
          const e = racine.querySelector('.carte-objet');
          const o = f.c.objets[style].find((x) => x.nom === m.objet);
          const points = contour(f, e, { rotation: o.poseZoom.rotation, echelle: boite.width / 310 });
          const nom = `${style} ${o.nom}`;
          if (!points.some(([x, y]) => x > 0 && x < boite.left + boite.width / 2 && y > 0 && y < f.h && Math.hypot(x - boite.left - boite.width / 2, y - boite.top - boite.height / 2) > boite.width / 2)) defauts.push(`${nom} : invisible à gauche`);
          // Dans son monde, l'objet est sous la boîte, qui porte points et scotch ; chez les voisins, il ne doit en toucher aucun.
          if (!(e.compareDocumentPosition(racine.querySelector('.carte-boite')) & 4)) defauts.push(`${nom} : au-dessus de sa boîte`);
          for (const z of f.$$('.carte-monde')) {
            if (z === racine) continue;
            for (const q of z.querySelectorAll('.carte-point, .boite-scotch')) if (dedans(points, rect(q))) defauts.push(`${nom} : recouvre un point ou un scotch de ${z.dataset.monde}`);
          }
        }
      }
      attend(defauts.length === 0, defauts.join(' ; '));
    }],
    ST3: ['menu', async (taille) => {
      const f = await charger(taille, 'cadre=menu&style=cartoon');
      const fiche = rect(f.$('.style-fiche'));
      attend(proche(fiche.bottom, f.h) && fiche.top >= 0, 'fiche hors de l’écran');
      const [a, b] = f.$$('.style-carte').map(rect);
      attend(proche(a.width, b.width, 0.5) && proche(a.height, b.height, 0.5) && proche(a.top, b.top, 0.5), 'cartes de tailles différentes');
      for (const apercu of f.$$('.style-apercu')) {
        const zone = rect(apercu);
        const [tube, tasse] = [...apercu.children].map(rect);
        for (const r of [tube, tasse]) attend(r.left >= zone.left && r.right <= zone.right && r.top >= zone.top && r.bottom <= zone.bottom, 'objet hors de sa case');
        attend(tube.right <= tasse.left, 'objets qui se chevauchent');
      }
      for (const t of f.$$('.style-libelle, .style-explication, .style-titre, .style-fermer')) attend(t.scrollWidth <= t.clientWidth + 1 || t.clientWidth === 0, `texte coupé : ${t.textContent}`);
      const corps = f.$('.fiche-corps');
      attend(corps.scrollWidth <= corps.clientWidth, 'débordement horizontal');
      f.$('.style-fermer').scrollIntoView({ block: 'end' });
      const r = rect(f.$('.style-fermer'));
      attend(r.top >= fiche.top && r.bottom <= f.h, '« Fermer » hors d’atteinte');
      attend(f.d.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.style-fermer'), '« Fermer » recouvert');
    }],
    ST4: ['changement de style : objets seuls', async (taille) => {
      for (const vue of ['pile', 'zoom']) {
        const f = await charger(taille, `cadre=${vue}&style=cartoon&monde=8`);
        const releve = () => JSON.stringify([f.c.carte.vue(), f.c.carte.mondeAffiche(), f.$('.carte-plateau').style.transform, f.$('.carte-resumes').style.transform, f.$('.carte-defilement').scrollTop]);
        const [avant, plateau, bouton] = [releve(), f.$('.carte-plateau'), f.$('.carte-point')];
        attend(f.c.carte.mondeAffiche() === 'MON-08', 'monde 8 attendu');
        verifierLeStyle(f, 'cartoon');
        for (const style of ['serieux', 'cartoon']) {
          f.c.style.definirStyleDesDessins(style);
          verifierLeStyle(f, style);
          attend(releve() === avant, `${vue} : la carte a bougé`);
          await pause(300);
          attend(releve() === avant && plateau.isConnected && bouton.isConnected, `${vue} : la carte a été redessinée`);
          attend(f.$$('.carte-objet, .carte-objet-pile').every((e) => e.children.length === 1), 'objet en double');
        }
      }
    }],
    ST5: ['Profil et menu', async (taille) => {
      const f = await charger(taille, 'cadre=zoom&style=cartoon');
      ouvrirProfil(f);
      attend(lame(f).textContent.trim() === 'Style des dessins : cartoon', `lame : ${lame(f).textContent}`);
      lame(f).click();
      const presses = () => ['serieux', 'cartoon'].map((s) => carteDuMenu(f, s).getAttribute('aria-pressed')).join();
      attend(presses() === 'false,true', `aria-pressed : ${presses()}`);
      carteDuMenu(f, 'serieux').click();
      await f.c.suivi.termine();
      attend(presses() === 'true,false', `aria-pressed : ${presses()}`);
      attend(lame(f).textContent.trim() === 'Style des dessins : sérieux', 'texte de la lame');
      attend(f.c.magasin.get('style-des-dessins')?.style === 'serieux', 'dépôt');
      await pause(500);
      attend(f.$('.style-fiche'), 'le menu s’est fermé');
    }],
    ST6: ['clavier et focus', async (taille) => {
      // Entrée et Espace déclenchent le clic natif d'un bouton : la page ne peut que l'imiter. Tab est celui du navigateur.
      const f = await charger(taille, 'cadre=zoom&style=cartoon');
      ouvrirProfil(f);
      lame(f).focus();
      f.d.activeElement.click();
      await pause(500);
      attend(f.$('.style-fiche').contains(f.d.activeElement), 'focus hors du menu');
      carteDuMenu(f, 'serieux').focus();
      f.d.activeElement.click();
      attend(f.d.activeElement === carteDuMenu(f, 'serieux'), 'le focus a quitté la carte');
      f.d.activeElement.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      await attendreSans(f, '.style-fiche');
      attend(f.d.activeElement === lame(f), 'focus perdu à la fermeture');
      // Sans choix, la lame d'origine est encore là : la fiche lui rend le focus elle-même.
      lame(f).click();
      await pause(500);
      f.$('.style-fermer').click();
      await attendreSans(f, '.style-fiche');
      attend(f.d.activeElement === lame(f), 'focus perdu sans choix');
    }],
    ST7: ['fiche d’un niveau', async (taille) => {
      for (const style of STYLES) {
        const f = await charger(taille, `cadre=zoom&style=${style}`);
        const [m] = modele(f);
        f.c.fiche.ouvrirFicheDuPoint({ niveau: m.points[0].niveau, monde: m.monde, type: m.points[0].type, element: f.c.carte.elementDuPoint(m.points[0].niveau) });
        await pause(700);
        const svg = f.$('.fiche-objet svg');
        attend(svg && svg.getAttribute('viewBox') === vueDe(f.c.objets[style].find((o) => o.nom === m.objet)), `${style} : objet d'un autre style`);
      }
    }],
    ST8: ['console et fioles', async (taille) => {
      const f = await charger(taille, 'cadre=zoom&style=cartoon');
      const fioles = () => [1, 2, 3, 4, 5].map((n) => f.$(`#fiole-${n}`).outerHTML).join('');
      const avant = fioles();
      ouvrirProfil(f);
      lame(f).click();
      carteDuMenu(f, 'serieux').click();
      carteDuMenu(f, 'cartoon').click();
      carteDuMenu(f, 'serieux').click();
      await f.c.suivi.termine();
      attend(fioles() === avant, 'les fioles ont changé');
      attend(f.c.erreurs.length === 0, `erreurs : ${f.c.erreurs.join(' | ')}`);
    }],
  };
  const MISE_EN_PAGE = new Set(['ST1', 'ST2', 'ST3']);

  const resultats = $('#resultats');
  async function lancerUn(cle, taille) {
    const li = document.createElement('li');
    li.textContent = `${cle} — ${CONTROLES[cle][0]} (${taille})`;
    resultats.append(li);
    try {
      await CONTROLES[cle][1](taille);
      li.className = 'ok';
    } catch (erreur) {
      li.className = 'ko';
      li.textContent += ` : ${erreur.message}`;
    }
  }
  async function lancer(seulement = null, tailleDonnee = null) {
    delete document.body.dataset.fini;
    resultats.replaceChildren();
    for (const cle of Object.keys(CONTROLES)) {
      if (seulement && cle !== seulement) continue;
      for (const t of tailleDonnee ? [tailleDonnee] : MISE_EN_PAGE.has(cle) ? TAILLES : ['390x844']) await lancerUn(cle, t);
    }
    const ko = resultats.querySelectorAll('li.ko').length;
    $('#resume').textContent = `${resultats.querySelectorAll('li.ok').length} réussis, ${ko} échec(s)`;
    document.title = ko === 0 ? 'OK style' : 'KO style';
    document.body.dataset.fini = '1';
  }
  for (const c of Object.keys(CONTROLES)) $('#choix').append(new Option(c, c));
  for (const t of TAILLES) $('#taille').append(new Option(t, t, false, t === '390x844'));
  $('#lancer').addEventListener('click', () => lancer($('#choix').value, $('#taille').value));
  $('#tout').addEventListener('click', () => lancer());
  if (params.has('seulement') || params.get('auto') === '1') lancer(params.get('seulement'), params.get('taille'));
}
