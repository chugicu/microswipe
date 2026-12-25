// Page de vérification du lot 311 (contrôles G1 à G7) : le vrai jeu, le vrai écran de fin et le vrai formulaire dans un cadre ; synchroniseur, origine du contenu et compte en doublures.
// ?seulement=G3, ?taille=390, ?auto=1 ; ?cadre=<état> : l'appli d'essai seule (&origine=fictif, &compte=nul, &test=1, &retest=1, &sans=1 : questions sans explication). Aucun contenu médical.
import { ETATS_DU_JEU, sourceDEssaiDuJeu } from './jeu-etats.js';

const params = new URLSearchParams(location.search);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

if (params.has('cadre')) await monterLAppli();
else await monterLesControles();

async function monterLAppli() {
  document.body.classList.add('cadre');
  const importer = (chemin) => import(`../../client/${chemin}`);
  const [{ installerMatieres }, { afficherLaNavigation }, { demarrerOrientation }, { definirSourceDeLaCarte }, fiche, jeu, ecran, { emetteurDuJeu }, { optionsDuNiveau }, { demarrerFin }, { demarrerSignalement }, { annoncer }, { ouvrirFiche }] = await Promise.all([
    'design/matieres.js', 'navigation/demarrage.js', 'coquille/orientation.js', 'carte/source.js', 'fiche/fiche-du-niveau.js', 'jeu/ecran/lancement.js', 'jeu/ecran/ecran-de-jeu.js', 'jeu/moteur/evenements.js',
    'jeu/moteur/partie.js', 'jeu/fin/fin.js', 'signalement/signalement.js', 'design/annonce.js', 'design/fiche.js',
  ].map(importer));
  const etat = ETATS_DU_JEU[params.get('cadre')];
  const source = sourceDEssaiDuJeu(params.get('cadre'));
  if (params.get('sans') === '1') for (const q of source.lire().index.questionsParId.values()) q.Explication = '';

  installerMatieres();
  demarrerOrientation({ lireMesures: () => ({ largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'portrait-primary', largeurFenetre: innerWidth, hauteurFenetre: innerHeight }), ecouter() {} });
  definirSourceDeLaCarte(source);
  afficherLaNavigation(document.getElementById('appli'), { etatDeLInstallation: () => ({ installee: true, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });
  fiche.demarrerFiche();
  jeu.demarrerJeu();
  jeu.definirFournisseurDOptions(({ index, idPartie }) => ({ ...optionsDuNiveau(index, idPartie), reTestAutorise: params.get('retest') === '1', modeTest: params.get('test') === '1' }));
  demarrerFin();

  const journal = { reponses: [], fins: [], annonces: [], erreurs: [], enFile: [], envois: 0 };
  demarrerSignalement({
    synchroniseur: {
      mettreSignalementEnFile: async (s) => { journal.enFile.push({ type: 'signalement', ...s }); return { misEnFile: true }; },
      synchroniser: async () => { journal.envois += 1; return { etat: 'ok' }; },
    },
    origineDuContenu: () => params.get('origine') ?? 'serveur',
    compteCourant: () => (params.get('compte') === 'nul' ? null : 'compte-A'),
    annoncer: (texte) => { journal.annonces.push(texte); annoncer(texte); },
    ouvrirFiche,
  });
  emetteurDuJeu.abonnerAuxReponses((e) => journal.reponses.push(e));
  emetteurDuJeu.abonnerAuxFinsDePartie((e) => journal.fins.push(e));
  window.addEventListener('error', (e) => journal.erreurs.push(String(e.message)));
  const erreurDeConsole = console.error;
  console.error = (...a) => { journal.erreurs.push(a.map(String).join(' ')); erreurDeConsole(...a); };
  window.controles = {
    journal,
    ouvrirLaFiche: () => fiche.ouvrirFicheDuPoint({ niveau: etat.niveau, monde: etat.monde, type: 'normal', element: null }),
    retour: () => window.dispatchEvent(new PopStateEvent('popstate', { state: null })),
    partieOuverte: () => Boolean(document.querySelector('.ecran-de-jeu')),
    quitterLaPartie: ecran.quitterLaPartie,
  };
}

async function monterLesControles() {
  const { lancerLaPartie } = await import('./jeu-controles.js');
  const cadre = document.getElementById('cadre');
  const UNE = [[390, 844]];
  const TROIS = [[320, 640], [390, 844], [768, 1024]];
  const attend = (cond, message) => { if (!cond) throw new Error(message); };
  const jusqua = async (cond, quoi, delai = 3000) => {
    const t = performance.now();
    while (!cond()) {
      if (performance.now() - t > delai) throw new Error(`délai dépassé : ${quoi}`);
      await pause(20);
    }
  };

  async function charger(requete, [l, h]) {
    cadre.style.width = `${l}px`;
    cadre.style.height = `${h}px`;
    await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.src = `signalement.html?cadre=${requete}&n=${Math.random()}`; });
    await jusqua(() => cadre.contentWindow.controles, "l'appli d'essai", 10000);
    await pause(300);
    const w = cadre.contentWindow;
    return { w, d: w.document, l, h, c: w.controles, j: w.controles.journal };
  }

  // --- Accès à l'appli du cadre ---
  const $ = (f, s) => f.d.querySelector(s);
  const vue = (f) => $(f, '.vue-de-jeu[data-place="active"]');
  const jouable = (f) => {
    const v = vue(f);
    if (!v || v.inert) return false;
    return (v.querySelector('.swipe-centre') ?? v).getAnimations().length === 0;
  };
  const lienDuBandeau = (f) => $(f, '.bandeau-faux .lien-signaler');
  const fiche = (f) => $(f, '.fiche .signalement-formulaire');
  const evenementPointeur = (f, type, cible) => {
    const r = cible.getBoundingClientRect();
    cible.dispatchEvent(new f.w.PointerEvent(type, { pointerId: 5, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true, isPrimary: true, pointerType: 'touch', button: 0 }));
  };
  // Un vrai toucher : appui, relâchement, puis clic.
  const toucher = (f, cible) => { evenementPointeur(f, 'pointerdown', cible); evenementPointeur(f, 'pointerup', cible); cible.click(); };
  const touche = (f, cible, key) => cible.dispatchEvent(new f.w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  async function repondre(f, juste) {
    await jusqua(() => jouable(f), 'question jouable', 5000);
    const avant = f.j.reponses.length;
    const choix = [...vue(f).querySelectorAll('.choix-qcu')];
    if (choix.length > 0) choix.find((b) => b.querySelector('.choix-qcu-texte').textContent.startsWith('Réponse propre') === juste).click();
    else {
      // Swipe : questions 1 et 2 à gauche, question 3 à droite.
      const aGauche = !vue(f).querySelector('.carte-swipe').textContent.includes('Énoncé fictif 3');
      vue(f).querySelector(`.direction[data-sens="${aGauche === juste ? 'gauche' : 'droite'}"]`).click();
    }
    await jusqua(() => f.j.reponses.length > avant, 'réponse');
    if (!juste) await jusqua(() => $(f, '.bandeau-faux'), 'bandeau Faux');
  }
  // L'appui qui mène à la suite, une fois le temps de lecture passé.
  async function continuer(f) {
    await pause(900);
    evenementPointeur(f, 'pointerdown', $(f, '.ecran-jeu-zone'));
    evenementPointeur(f, 'pointerup', $(f, '.ecran-jeu-zone'));
  }
  async function ouvrir(f, lien) {
    toucher(f, lien);
    await jusqua(() => fiche(f), 'fiche');
    await pause(500);
  }
  const ecrire = (f, formulaire, message, reponse = '') => {
    const [m, r] = formulaire.querySelectorAll('textarea');
    for (const [champ, texte] of [[m, message], [r, reponse]]) { champ.value = texte; champ.dispatchEvent(new f.w.Event('input', { bubbles: true })); }
  };
  const annuler = async (f) => { $(f, '.fiche .signalement-annuler').click(); await jusqua(() => !fiche(f), 'fiche fermée'); };
  const signaler = async (f, lien) => {
    await ouvrir(f, lien);
    ecrire(f, fiche(f), 'Message A', 'Réponse A');
    $(f, '.fiche .signalement-envoyer').click();
    await jusqua(() => !fiche(f), 'fiche fermée');
  };
  const ouvrirLaRevue = async (f) => {
    await jusqua(() => $(f, '.fin-revoir'), 'écran de fin', 8000);
    await pause(1500);
    $(f, '.fin-revoir').click();
    await jusqua(() => $(f, '.fiche .revue'), 'revue');
    await pause(500);
  };

  const CONTROLES = [
    ['G1. QCU : lien du bandeau déplié, la suite attend', UNE, ['qcu4'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, false);
      const v = vue(f);
      const lien = lienDuBandeau(f);
      attend($(f, '.bandeau-deplie') && lien?.textContent === 'Signaler', 'pas de lien dans la tête du bandeau déplié');
      attend(lien.getAttribute('aria-label') === 'Signaler une erreur sur cette question', 'étiquette du lien');
      await pause(1000); // le temps de lecture est passé : un appui compterait
      await ouvrir(f, lien);
      attend($(f, '.fiche').getAttribute('aria-label') === 'Signaler une erreur', 'libellé de la fiche');
      attend(f.d.activeElement === $(f, '.signalement-message'), 'le message n’a pas le focus');
      // Correction 1 de l'auteur : taper dans le formulaire ne passe pas à la suite.
      const [message, reponse] = fiche(f).querySelectorAll('textarea');
      for (const champ of [message, reponse]) for (const key of ['a', ' ', 'Enter', 'ArrowRight', '1']) touche(f, champ, key);
      touche(f, f.d.body, 'a');
      await pause(700);
      attend(vue(f) === v && fiche(f), 'une touche a mené à la suite');
      attend($(f, '.signalement-envoyer').disabled, '« Envoyer » actif sans message');
      ecrire(f, fiche(f), '  \n ');
      attend($(f, '.signalement-envoyer').disabled, '« Envoyer » actif avec des espaces');
      await annuler(f);
      await pause(600);
      touche(f, lienDuBandeau(f), 'Enter');
      await pause(400);
      attend(vue(f) === v && $(f, '.bandeau-faux') && f.j.enFile.length === 0, 'le bandeau n’attend plus après Annuler');
      await continuer(f);
      await jusqua(() => vue(f) && vue(f) !== v && jouable(f), 'question suivante');
    }],
    ['G2. Envoyer : annonce, « Signalé », file, envoi', UNE, ['qcu4'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, false);
      const { question } = f.j.reponses[0];
      await signaler(f, lienDuBandeau(f));
      attend(f.j.annonces.join() === "Merci, c'est noté." && $(f, '.annonce')?.textContent === "Merci, c'est noté.", `annonce ${f.j.annonces}`);
      attend(JSON.stringify(f.j.enFile) === JSON.stringify([{ type: 'signalement', question, message: 'Message A', reponseProposee: 'Réponse A' }]), `file ${JSON.stringify(f.j.enFile)}`);
      attend(f.j.envois === 1, `${f.j.envois} envois`);
      attend(lienDuBandeau(f).textContent === 'Signalé' && lienDuBandeau(f).disabled, 'le lien ne dit pas « Signalé »');
    }],
    ['G3. Swipe : bandeau compact, carte suivante en pause', UNE, ['deux&sans=1'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, false);
      await jusqua(() => jouable(f), 'carte suivante');
      const t0 = performance.now();
      const lien = lienDuBandeau(f);
      attend(lien && !$(f, '.bandeau-deplie'), 'pas de lien dans le bandeau compact');
      const carte = vue(f).querySelector('.carte-swipe');
      evenementPointeur(f, 'pointerdown', lien);
      lien.dispatchEvent(new f.w.PointerEvent('pointermove', { pointerId: 5, clientX: 0, clientY: 400, bubbles: true, isPrimary: true, pointerType: 'touch' }));
      await pause(60);
      attend(['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(f.w.getComputedStyle(carte).transform), 'le geste a commencé sur le lien');
      evenementPointeur(f, 'pointerup', lien);
      lien.click();
      const avantLaFiche = performance.now() - t0;
      await jusqua(() => fiche(f), 'fiche');
      await pause(1500);
      attend($(f, '.plateau-de-jeu').inert, 'la carte suivante n’est pas inerte');
      attend(!$(f, '.bandeau-faux'), 'le bandeau compact est resté');
      touche(f, $(f, '.signalement-message'), 'ArrowLeft');
      touche(f, f.d.body, 'ArrowLeft');
      await pause(300);
      attend(f.j.reponses.length === 1, 'une flèche a répondu sous la fiche');
      await annuler(f);
      const t1 = performance.now();
      attend(!$(f, '.plateau-de-jeu').inert, 'plateau encore inerte');
      await pause(300);
      await repondre(f, true);
      const attendu = avantLaFiche + performance.now() - t1;
      const { temps } = f.j.reponses[1];
      attend(temps <= attendu + 150 && temps >= 300, `temps ${temps} pour ${Math.round(attendu)} ms hors fiche`);
    }],
    // Correction 2 de l'auteur : à la dernière question, la fin toute seule attend la fermeture de la fiche.
    ['G3. dernière question : la fin attend la fiche', UNE, ['deux&sans=1'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, true);
      await repondre(f, true);
      await repondre(f, false);
      await pause(1000);
      await ouvrir(f, lienDuBandeau(f));
      await pause(5500);
      attend(f.c.partieOuverte() && fiche(f), 'la partie s’est finie sous la fiche');
      await annuler(f);
      const t = performance.now();
      attend($(f, '.bandeau-faux'), 'le bandeau de la dernière question a disparu');
      await pause(2000);
      attend(f.c.partieOuverte(), 'le délai n’est pas reparti d’où il était');
      await jusqua(() => !f.c.partieOuverte(), 'fin toute seule', 3500);
      attend(performance.now() - t < 4600, 'le délai est reparti de zéro');
    }],
    ['G4. revue : formulaire sous l’entrée, un seul à la fois', UNE, ['deux'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, false);
      await signaler(f, lienDuBandeau(f));
      await continuer(f);
      await repondre(f, true);
      await repondre(f, true);
      await ouvrirLaRevue(f);
      const entrees = [...f.d.querySelectorAll('.revue-entree')];
      attend(entrees.length === 3 && entrees.every((e) => e.lastElementChild.matches('.lien-signaler')), 'un lien à la fin de chaque entrée');
      const liens = entrees.map((e) => e.lastElementChild);
      attend(liens.map((l) => l.textContent).join() === 'Signalé,Signaler,Signaler', liens.map((l) => l.textContent).join());
      liens[1].click();
      attend(entrees[1].querySelector('.signalement-formulaire'), 'formulaire sous l’entrée 2');
      liens[2].click();
      attend(f.d.querySelectorAll('.signalement-formulaire').length === 1 && entrees[2].querySelector('.signalement-formulaire'), 'deux formulaires dépliés');
      attend(f.d.querySelectorAll('.fiche').length === 1, 'une seconde fiche');
      ecrire(f, entrees[2], 'Message B');
      entrees[2].querySelector('.signalement-envoyer').click();
      attend(liens[2].textContent === 'Signalé' && !$(f, '.signalement-formulaire'), 'pas de « Signalé » après l’envoi');
      attend(f.j.enFile.length === 2 && f.j.enFile[1].message === 'Message B' && f.j.envois === 2, 'file');
      await pause(100);
      attend(f.j.annonces.length === 2, 'annonce');
    }],
    ['G4. re-test : question déjà signalée', UNE, ['deux&retest=1'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, false);
      await signaler(f, lienDuBandeau(f));
      await continuer(f);
      await repondre(f, true);
      const ancien = $(f, '.ecran-de-jeu');
      await repondre(f, true);
      await jusqua(() => $(f, '.ecran-de-jeu') !== ancien && $(f, '.intercalaire-bouton'), 'intercalaire du re-test', 8000);
      await pause(300);
      $(f, '.intercalaire-bouton').click();
      await jusqua(() => !$(f, '.intercalaire') && jouable(f), 're-test');
      await pause(300);
      vue(f).querySelector('.direction[data-sens="droite"]').click();
      await jusqua(() => lienDuBandeau(f), 'lien au re-test');
      attend(lienDuBandeau(f).textContent === 'Signalé', lienDuBandeau(f).textContent);
    }],
    ['G5. aucun lien', UNE, ['deux&test=1', 'deux&origine=fictif', 'deux&compte=nul'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, false);
      attend(!$(f, '.lien-signaler'), 'lien dans le bandeau');
      await continuer(f);
      await repondre(f, true);
      await repondre(f, true);
      await ouvrirLaRevue(f);
      attend(f.d.querySelectorAll('.revue-entree').length === 3 && !$(f, '.lien-signaler'), 'lien dans la revue');
    }],
    ['G6. mise en page : bandeau', TROIS, ['deux&sans=1', 'deux', 'qcu4', 'libelles&sans=1', 'triLames'], async (f, etat) => {
      await lancerLaPartie(f);
      if (etat === 'triLames') await raterUnTri(f); else await repondre(f, false);
      await pause(400);
      const lien = lienDuBandeau(f);
      const tete = lien.closest('.bandeau-correction');
      verifierLaZone(f, lien);
      dansLeCadre(f, tete, lien);
      const faux = tete.querySelector('.bandeau-correction-texte').getBoundingClientRect();
      const mot = f.d.createRange();
      mot.selectNodeContents(lien);
      const texteDuLien = mot.getBoundingClientRect();
      attend(texteDuLien.top >= faux.bottom - 4 && texteDuLien.left < faux.right && texteDuLien.bottom <= tete.getBoundingClientRect().bottom, 'le lien n’est pas sous « Faux »');
      // Le lien ne coupe jamais la bonne réponse.
      const detail = tete.querySelector('.bandeau-detail');
      if (detail) attend(detail.getBoundingClientRect().left >= faux.right, 'la bonne réponse n’est pas à droite de « Faux »');
      if (detail) attend(detail.scrollHeight <= detail.clientHeight + 1, `bonne réponse coupée (${detail.scrollHeight} pour ${detail.clientHeight})`);
      const attendue = parseFloat(f.w.getComputedStyle(f.d.documentElement).getPropertyValue('--hauteur-bandeau-correction'));
      const r = tete.getBoundingClientRect();
      lien.style.display = 'none';
      const sansLien = tete.getBoundingClientRect().height;
      lien.style.display = '';
      attend(Math.abs(r.height - sansLien) <= 1, `tête de ${r.height} px, ${sansLien} px sans le lien (jeton ${attendue})`);
      if ($(f, '.bandeau-deplie') === null) for (const b of vue(f).querySelectorAll('.direction')) attend(b.getBoundingClientRect().bottom <= r.top + 1, 'le bandeau recouvre un bouton');
    }],
    ['G6. mise en page : fiche et revue', TROIS, ['deux'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, false);
      await ouvrir(f, lienDuBandeau(f));
      dansLeCadre(f, $(f, '.fiche'), ...fiche(f).querySelectorAll('*'));
      attend($(f, '.fiche-corps').scrollWidth <= $(f, '.fiche-corps').clientWidth, 'la fiche défile en largeur');
      await annuler(f);
      await continuer(f);
      await repondre(f, true);
      await repondre(f, true);
      await ouvrirLaRevue(f);
      const entree = f.d.querySelectorAll('.revue-entree')[1];
      const lien = entree.querySelector('.lien-signaler');
      verifierLaZone(f, lien);
      lien.click();
      dansLeCadre(f, entree, lien, ...entree.querySelectorAll('.signalement-formulaire *'));
      attend($(f, '.fiche-corps').scrollWidth <= $(f, '.fiche-corps').clientWidth, 'la revue défile en largeur');
    }],
    ['G7. Retour et Échap ferment la fiche, pas la partie', UNE, ['deux&sans=1'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, false);
      await jusqua(() => jouable(f), 'carte suivante');
      let reprises = 0;
      new f.w.MutationObserver((notes) => { reprises += notes.filter((n) => n.oldValue !== null && !n.target.inert).length; }).observe($(f, '.plateau-de-jeu'), { attributes: true, attributeFilter: ['inert'], attributeOldValue: true });
      await ouvrir(f, lienDuBandeau(f));
      f.c.retour();
      await jusqua(() => !fiche(f), 'Retour');
      attend(f.c.partieOuverte() && !$(f, '.dialogue') && reprises === 1, `après Retour : partie ${f.c.partieOuverte()}, reprises ${reprises}`);
      await repondre(f, false);
      await ouvrir(f, lienDuBandeau(f));
      touche(f, $(f, '.signalement-message'), 'Escape');
      await jusqua(() => !fiche(f), 'Échap');
      await pause(400);
      attend(f.c.partieOuverte() && !$(f, '.dialogue') && reprises === 2, `après Échap : partie ${f.c.partieOuverte()}, reprises ${reprises}`);
    }],
  ];

  // Tout dans la première case, puis Valider : une étiquette est mal placée.
  async function raterUnTri(f) {
    await jusqua(() => jouable(f), 'tri jouable');
    for (const etiquette of [...vue(f).querySelectorAll('.tri-etiquette')]) {
      etiquette.click();
      await pause(30);
      vue(f).querySelector('.tri-case-bouton').click();
      await pause(250);
    }
    vue(f).querySelector('.tri-valider').click();
    await jusqua(() => $(f, '.bandeau-faux'), 'bandeau du Tri');
  }
  function verifierLaZone(f, lien) {
    const r = lien.getBoundingClientRect();
    attend(r.width >= 43.5 && r.height >= 43.5, `zone du lien ${Math.round(r.width)} × ${Math.round(r.height)}`);
    const dessus = f.d.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    attend(dessus === lien, `le lien est recouvert par ${dessus?.className}`);
  }
  function dansLeCadre(f, ...elements) {
    for (const e of elements) {
      const r = e.getBoundingClientRect();
      if (r.width === 0) continue;
      attend(r.left >= -0.5 && r.right <= f.l + 0.5, `${e.className || e.tagName} déborde : ${Math.round(r.left)} à ${Math.round(r.right)}`);
      attend(e.scrollWidth <= e.clientWidth + 1 || e.clientWidth === 0, `${e.className || e.tagName} coupé (${e.scrollWidth} pour ${e.clientWidth})`);
    }
    // Dans une tête de bandeau, aucun texte n'en recouvre un autre.
    const tete = elements[0];
    if (!tete.matches('.bandeau-correction')) return;
    // Le lien compte pour son texte : sa zone touchable couvre exprès le bloc de gauche.
    const boiteDuTexte = (e) => { const plage = f.d.createRange(); plage.selectNodeContents(e); return plage.getBoundingClientRect(); };
    const boites = [...tete.children].map((e) => [e.className, e.matches('.lien-signaler') ? boiteDuTexte(e) : e.getBoundingClientRect()]).filter(([, r]) => r.width > 0);
    boites.forEach(([nom, a], i) => boites.slice(i + 1).forEach(([autre, b]) => attend(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1, `${nom} recouvre ${autre}`)));
  }

  const resultats = document.getElementById('resultats');
  const resume = document.getElementById('resume');
  async function lancer() {
    delete document.body.dataset.fini;
    resultats.replaceChildren();
    const filtre = params.get('seulement');
    const largeur = Number(params.get('taille')) || null;
    let ok = 0;
    let ko = 0;
    for (const [nom, tailles, etats, controler] of CONTROLES) {
      if (filtre && !nom.includes(filtre)) continue;
      for (const etat of etats) {
        for (const taille of tailles.filter((t) => largeur === null || t[0] === largeur)) {
          const li = document.createElement('li');
          let detail = '';
          try {
            const f = await charger(etat, taille);
            await controler(f, etat);
            attend(f.j.erreurs.length === 0, `erreurs : ${f.j.erreurs.join(' ; ')}`);
            li.className = 'ok';
            ok += 1;
          } catch (erreur) {
            li.className = 'ko';
            detail = ` : ${erreur.message}`;
            ko += 1;
          }
          li.textContent = `${nom} · ${etat} · ${taille.join(' × ')}${detail}`;
          resultats.append(li);
          resume.textContent = `${ok} réussis, ${ko} en échec`;
        }
      }
    }
    document.body.dataset.fini = '1';
  }
  document.getElementById('lancer').addEventListener('click', lancer);
  if (params.get('auto') === '1') lancer();
}
