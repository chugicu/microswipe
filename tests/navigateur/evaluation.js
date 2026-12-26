// Page de vérification du lot 313 (contrôles V1 à V10) : la vraie appli dans un cadre, le vrai déroulement et les vraies pages ; serveur et compte en doublures, base d'essai à part.
// ?seulement=V6, ?taille=390, ?auto=1 ; ?cadre=1 : l'appli d'essai seule (&mode=pre|post|retard|aucun, &lire=ok|attente|erreur|horsligne, &rendre=ok|coupe, &neuf=1, &campagne=1). Aucun contenu médical.

const params = new URLSearchParams(location.search);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
// La base de l'appli n'est jamais touchée : le cadre ouvre celle-ci à sa place.
const BASE_D_ESSAI = 'microbio-essai-313';
const NIVEAUX_MODELES = ['NIV-0001', 'NIV-0003', 'NIV-0010', 'NIV-0005'];
const QUESTIONS_DU_TEST = ['Q-000001', 'Q-000008', 'Q-000018', 'Q-000011', 'Q-000012'];

if (params.has('cadre')) await monterLAppli();
else await monterLesControles();

async function monterLAppli() {
  document.body.classList.add('cadre');
  const ouvrir = indexedDB.open.bind(indexedDB);
  indexedDB.open = (nom, ...suite) => ouvrir(nom === 'microbio' ? BASE_D_ESSAI : nom, ...suite);
  if (params.get('neuf') === '1') {
    await new Promise((r) => { const q = indexedDB.deleteDatabase(BASE_D_ESSAI); q.onsuccess = q.onerror = q.onblocked = () => r(); });
  }

  const journal = { erreurs: [], evenements: [], demandes: [], rendus: [], secousses: 0, marques: 0 };
  window.addEventListener('error', (e) => journal.erreurs.push(String(e.message)));
  window.addEventListener('unhandledrejection', (e) => journal.erreurs.push(String(e.reason?.message ?? e.reason)));
  const erreurDeConsole = console.error;
  console.error = (...a) => { journal.erreurs.push(a.map((x) => String(x?.stack ?? x)).join(" ")); erreurDeConsole(...a); };

  const importer = (chemin) => import(`../../client/${chemin}`);
  const [matieres, navigation, orientation, carte, fiche, jeu, ecran, mecaniques, reglesEcran, fin, reprise, synchro, profil, retour, animations, partie, lecture, contenu, evaluationJs, pagesJs, attente, depots, evenementsDuMoteur] = await Promise.all([
    'design/matieres.js', 'navigation/demarrage.js', 'coquille/orientation.js', 'carte/source.js', 'fiche/fiche-du-niveau.js', 'jeu/ecran/lancement.js', 'jeu/ecran/ecran-de-jeu.js', 'jeu/ecran/mecaniques.js', 'jeu/ecran/regles-ecran.js',
    'jeu/fin/fin.js', 'reprise/demarrage.js', 'sync/declencheurs.js', 'ecrans/profil.js', 'design/retour.js', 'carte/animations.js', 'jeu/moteur/partie.js', 'jeu/moteur/lecture.js',
    'donnees-fictives/paquets-fictifs.js', 'evaluation/evaluation.js', 'evaluation/pages.js', 'evaluation/attente.js', 'vibration/depot-indexeddb.js', 'jeu/moteur/evenements.js',
  ].map(importer));
  const [{ etatProvisoire }, { preparerNiveau }] = await Promise.all([import('../client/carte/etat-tout-ouvert.js'), import('../../client/jeu/moteur/niveau.js')]);

  const index = lecture.indexerPaquet(contenu.paquetInternesFictif());
  const source = { index, etat: etatProvisoire(index, (id) => preparerNiveau(index, id)), apparence: 'normale', etoilesVisibles: false };

  // Le niveau de test : les réglages des quatre niveaux modèles réunis.
  const reglages = { v: 1, correspondances: {} };
  for (const id of NIVEAUX_MODELES) {
    const r = JSON.parse(index.niveauxParId.get(id)['Réglages'] || '{}');
    const correspondances = { ...reglages.correspondances, ...r.correspondances };
    Object.assign(reglages, r, { correspondances });
  }
  const niveauDeTest = { ID: 'NIV-0900', Titre: 'Test fictif', Consigne: '', 'Réglages': JSON.stringify(reglages) };

  const serveur = { mode: params.get('mode') ?? 'pre', lire: params.get('lire') ?? 'ok', rendre: params.get('rendre') ?? 'ok', fait: false };
  const testDu = () => (serveur.fait || serveur.mode === 'aucun' ? null : {
    mode: serveur.mode === 'pre' ? 'pré-test' : 'post-test',
    bloquant: serveur.mode !== 'post',
    cloture: serveur.mode === 'pre' ? null : '2027-04-20',
    versionContenu: index.versionContenu,
    niveau: niveauDeTest,
    questions: QUESTIONS_DU_TEST,
  });
  async function appelerServeur(action, corps) {
    journal.demandes.push(action);
    if (action === 'lireEvaluation') {
      if (serveur.lire === 'attente') return new Promise(() => {});
      if (serveur.lire === 'horsligne') throw Object.assign(new Error('reseau'), { code: 'reseau' });
      if (serveur.lire === 'erreur') return { ok: false, erreur: 'erreur_interne' };
      return { ok: true, test: testDu() };
    }
    if (action === 'rendreEvaluation') {
      if (serveur.rendre === 'coupe') throw Object.assign(new Error('reseau'), { code: 'reseau' });
      journal.rendus.push(structuredClone(corps));
      serveur.fait = true;
      return { ok: true, bilan: corps.mode === 'post-test' ? { avant: 0.4, apres: 0.8 } : null };
    }
    // La file de synchronisation reste hors ligne : rien ne doit y entrer pendant un test.
    throw Object.assign(new Error('reseau'), { code: 'reseau' });
  }

  matieres.installerMatieres();
  orientation.demarrerOrientation({ lireMesures: () => ({ largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'portrait-primary', largeurFenetre: innerWidth, hauteurFenetre: innerHeight }), ecouter() {} });
  carte.definirSourceDeLaCarte({ lire: () => source, ecouter: () => () => {} });
  navigation.afficherLaNavigation(document.getElementById('appli'), { etatDeLInstallation: () => ({ installee: true, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });
  fiche.demarrerFiche();
  jeu.demarrerJeu();
  fin.demarrerFin();

  const emettre = ecran.evenementsDuJeu.dispatchEvent.bind(ecran.evenementsDuJeu);
  ecran.evenementsDuJeu.dispatchEvent = (e) => { journal.evenements.push(e.type); return emettre(e); };
  evenementsDuMoteur.emetteurDuJeu.abonnerAuxReponses(() => journal.evenements.push('reponse-du-moteur'));
  evenementsDuMoteur.emetteurDuJeu.abonnerAuxFinsDePartie(() => journal.evenements.push('fin-du-moteur'));
  // Les vrais abonnés qui enregistrent : ils écriraient si un événement leur parvenait.
  const [{ creerProgression }, { creerDepotIndexedDB }, { creerBestiaire }, { creerDepotDuBestiaire }] = await Promise.all(
    ['progression/suivi.js', 'progression/depot-indexeddb.js', 'bestiaire/suivi.js', 'bestiaire/depot-indexeddb.js'].map(importer),
  );
  creerProgression({ depot: creerDepotIndexedDB(), compteCourant: () => 'compte-A', demanderInvitation: () => {} });
  creerBestiaire({ depot: creerDepotDuBestiaire(), compteCourant: () => 'compte-A', lireIndex: () => index });
  synchro.demarrerSynchronisation({
    appelerServeur,
    session: { sessionCourante: () => ({ jeton: 'jeton-fictif', compte: { id: 'compte-A' } }), compteCourant: () => 'compte-A', evenements: new EventTarget() },
    origineDuContenu: () => 'serveur',
    versionContenuLocale: () => index.versionContenu,
    demanderRechargementDuContenu: () => {},
    definirReponsesEnAttente: () => {},
  });
  carte.definirSourceDeLaCarte({ lire: () => source, ecouter: () => () => {} });
  jeu.definirFournisseurDOptions(({ idPartie }) => partie.optionsDuNiveau(index, idPartie));

  if (params.get('campagne') === '1') {
    reprise.demarrerReprise({ accueilTermine: Promise.resolve(), indexEnCours: () => index, evenementsDeLIndex: new EventTarget(), compteCourant: () => 'compte-A' });
  }

  const depot = depots.creerDepotDesPreferences();
  const horloge = { decalage: 0 };
  let numero = 0;
  const evaluation = evaluationJs.creerEvaluation({
    appelerServeur,
    compteCourant: () => 'compte-A',
    deconnecter: () => journal.demandes.push('deconnexion'),
    origineDuContenu: () => 'serveur',
    lirePreference: (cle) => depot.lire(cle),
    ecrirePreference: (ligne) => depot.ecrire(ligne),
    pages: pagesJs.creerPagesDeLEvaluation(),
    regler: attente.reglerLEvaluation,
    indexEnCours: () => index,
    chargerLeContenu: async () => {},
    preparerNiveau: (i, id) => reglesEcran.preparerNiveauPourLeJeu(i, id, mecaniques.registreDesMecaniques()),
    ouvrirUnDeroule: jeu.ouvrirUnDeroule,
    genererPartie: () => partie.genererIdPartie(crypto.getRandomValues(new Uint8Array(9))) || `ppartie00${numero += 1}`,
    carteLibre: () => retour.pileDeRetour().nombre() === 0 && !jeu.partieEnCours() && animations.carteAuRepos() && !ecran.pauseDuVerrou.actif,
    ajouterLigneProfil: profil.ajouterLigneProfil,
    rafraichirProfil: profil.rafraichirProfil,
    maintenant: () => Date.now() + horloge.decalage,
    dateIso: () => new Date().toISOString(),
  });

  // Toute marque de correction et toute secousse posées dans la page, même un instant.
  const MARQUES = '.bandeau-correction, .choix-juste, .choix-faux, .direction-juste, .direction-faux, .tri-juste, .tri-faux, .tri-bonne-case';
  new MutationObserver((notes) => {
    for (const n of notes) {
      const touches = n.type === 'attributes' ? [n.target] : [...n.addedNodes].filter((e) => e.nodeType === 1);
      journal.marques += touches.filter((e) => e.matches(MARQUES) || e.querySelector(MARQUES)).length;
    }
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  const animer = Element.prototype.animate;
  Element.prototype.animate = function animate(images, options) {
    if (this.matches('.direction, .choix-qcu, .choix-qcm, .qcm-choix button') && JSON.stringify(images).includes('translateX')) journal.secousses += 1;
    return animer.call(this, images, options);
  };

  const compter = async () => {
    const base = await (await importer('stockage/base-locale.js')).ouvrirBaseDuJeu();
    const resultat = {};
    for (const magasin of ['file', 'reprise', 'progression', 'bestiaire']) resultat[magasin] = JSON.stringify(await base.lireTout(magasin, {}));
    return resultat;
  };

  window.controles = {
    journal,
    serveur,
    horloge,
    evaluation,
    compter,
    lirePreference: (cle) => depot.lire(cle),
    oublierLEtat: () => depot.ecrire({ cle: 'evaluation' }),
    ouvrirLaFiche: () => fiche.ouvrirFicheDuPoint({ niveau: 'NIV-0001', monde: 'MON-01', type: 'normal', element: null }),
    partieOuverte: () => Boolean(document.querySelector('.ecran-de-jeu')),
  };
  evaluation.demarrer();
}

async function monterLesControles() {
  const { lancerLaPartie } = await import('./jeu-controles.js');
  const cadre = document.getElementById('cadre');
  const UNE = [[390, 844]];
  const TROIS = [[320, 640], [390, 844], [768, 1024]];
  const attend = (cond, message) => { if (!cond) throw new Error(message); };
  const jusqua = async (cond, quoi, delai = 5000) => {
    const t = performance.now();
    while (!cond()) {
      if (performance.now() - t > delai) throw new Error(`délai dépassé : ${quoi}`);
      await pause(20);
    }
  };

  async function charger(requete, [l, h]) {
    cadre.style.width = `${l}px`;
    cadre.style.height = `${h}px`;
    await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.src = `evaluation.html?cadre=1&${requete}&n=${Math.random()}`; });
    await jusqua(() => cadre.contentWindow.controles, "l'appli d'essai", 10000);
    await pause(200);
    const w = cadre.contentWindow;
    return { w, d: w.document, l, h, c: w.controles, j: w.controles.journal };
  }

  // --- Accès à l'appli du cadre ---
  const $ = (f, s) => f.d.querySelector(s);
  const page = (f) => $(f, '.ecran-enfant .evaluation');
  const titre = (f) => page(f)?.querySelector('h1')?.textContent ?? '';
  const textePage = (f) => page(f)?.textContent ?? '';
  const boutonDe = (f, texte) => [...(page(f)?.querySelectorAll('button') ?? [])].find((b) => b.textContent === texte);
  const attendreLaPage = async (f, texte) => {
    await jusqua(() => textePage(f).includes(texte), `page « ${texte} »`, 8000);
    await pause(400);
  };
  const appuyer = (f, texte) => { const b = boutonDe(f, texte); attend(b, `pas de bouton « ${texte} »`); b.click(); };

  const vue = (f) => $(f, '.vue-de-jeu[data-place="active"]');
  const jouable = (f) => {
    const v = vue(f);
    if (!v || v.inert || $(f, '.intercalaire')) return false;
    return (v.querySelector('.swipe-centre') ?? v).getAnimations().length === 0;
  };
  const compteur = (f) => $(f, '.compteur-partie')?.textContent.replace(/\s/g, '') ?? '';

  // Répond à la question affichée, quelle que soit la mécanique ; rend le nombre de réponses affichées.
  async function repondre(f) {
    await jusqua(() => jouable(f), 'question jouable', 8000);
    await pause(250);
    const v = vue(f);
    let affichees;
    if (v.querySelector('.tri-etiquette')) {
      affichees = v.querySelectorAll('.tri-case').length;
      for (const etiquette of [...v.querySelectorAll('.tri-etiquette')]) {
        etiquette.click();
        await pause(40);
        v.querySelector('.tri-case-bouton').click();
        await pause(250);
      }
      v.querySelector('.tri-valider').click();
    } else if (v.querySelector('.qcm-valider')) {
      const choix = [...v.querySelectorAll('button:not(.qcm-valider)')];
      affichees = choix.length;
      choix[0].click();
      await pause(60);
      v.querySelector('.qcm-valider').click();
    } else if (v.querySelector('.choix-qcu')) {
      const choix = v.querySelectorAll('.choix-qcu');
      affichees = choix.length;
      choix[0].click();
    } else {
      const directions = v.querySelectorAll('.direction');
      affichees = directions.length;
      directions[0].click();
    }
    await jusqua(() => vue(f) !== v || !$(f, '.ecran-de-jeu'), 'question suivante', 8000);
    return affichees;
  }

  async function ouvrirLeTest(f, bouton = 'Commencer') {
    appuyer(f, bouton);
    await jusqua(() => $(f, '.ecran-de-jeu') && jouable(f), 'écran de jeu', 8000);
  }
  async function finir(f) {
    const affichees = [];
    while ($(f, '.ecran-de-jeu')) affichees.push(await repondre(f));
    return affichees;
  }
  async function quitter(f) {
    $(f, '.barre-de-partie-quitter').click();
    const confirmer = () => [...f.d.querySelectorAll('button')].find((b) => b.textContent === 'Quitter' && !b.classList.contains('barre-de-partie-quitter'));
    await jusqua(() => confirmer() || !$(f, '.ecran-de-jeu'), 'sortie du jeu');
    confirmer()?.click();
    await jusqua(() => !$(f, '.ecran-de-jeu'), 'écran de jeu fermé', 8000);
    await pause(400);
  }

  function verifierLaMiseEnPage(f) {
    const p = page(f);
    attend(p, 'pas de page');
    const r = p.getBoundingClientRect();
    attend(Math.abs(r.left) <= 0.5 && Math.abs(r.top) <= 0.5 && Math.abs(r.width - f.l) <= 0.5 && Math.abs(r.height - f.h) <= 0.5, `la page ne remplit pas l'écran : ${Math.round(r.width)} × ${Math.round(r.height)} à ${Math.round(r.left)}, ${Math.round(r.top)}`);
    attend(p.scrollWidth <= p.clientWidth + 1, 'la page défile en largeur');
    for (const e of p.querySelectorAll('h1, p, button, dt, dd')) {
      const b = e.getBoundingClientRect();
      attend(b.left >= -0.5 && b.right <= f.l + 0.5, `${e.textContent} déborde`);
      attend(e.scrollWidth <= e.clientWidth + 1 || e.clientWidth === 0, `${e.textContent} coupé`);
    }
    for (const b of p.querySelectorAll('button')) {
      const z = b.getBoundingClientRect();
      attend(z.width >= 43.5 && z.height >= 43.5, `zone de « ${b.textContent} » ${Math.round(z.width)} × ${Math.round(z.height)}`);
    }
    // Si la page défile, le haut reste atteignable.
    p.scrollTop = 0;
    attend(p.querySelector('.evaluation-bloc').getBoundingClientRect().top >= -0.5, 'le haut de la page est coupé');
  }

  const CONTROLES = [
    ['V1. mise en page : les trois introductions', TROIS, async (taille) => {
      for (const [mode, titreAttendu, bouton] of [['pre', 'Avant de jouer : le pré-test', 'Me déconnecter'], ['post', 'Le post-test', 'Plus tard'], ['retard', 'Le post-test', 'Me déconnecter']]) {
        const f = await charger(`mode=${mode}&neuf=1`, taille);
        await attendreLaPage(f, 'Commencer');
        attend(titre(f) === titreAttendu, `${mode} : titre ${titre(f)}`);
        attend(boutonDe(f, bouton), `${mode} : pas de « ${bouton} »`);
        attend(textePage(f).includes('5 questions'), `${mode} : nombre de questions`);
        if (mode === 'post') attend(textePage(f).includes('À faire au plus tard le 20 avril.'), 'échéance');
        if (mode === 'retard') attend(textePage(f).includes('La date limite est passée') && !boutonDe(f, 'Plus tard'), 'retard');
        verifierLaMiseEnPage(f);
        attend(f.j.erreurs.length === 0, f.j.erreurs.join(' ; '));
      }
    }],
    ['V2. mise en page : attente, erreur, envoi raté', TROIS, async (taille) => {
      let f = await charger('lire=attente&neuf=1', taille);
      await attendreLaPage(f, 'Chargement…');
      verifierLaMiseEnPage(f);
      for (const [lire, texte] of [['erreur', 'Le serveur ne répond pas comme prévu.'], ['horsligne', 'Ce test demande une connexion à Internet.']]) {
        f = await charger(`lire=${lire}&neuf=1`, taille);
        await attendreLaPage(f, texte);
        attend(boutonDe(f, 'Réessayer') && boutonDe(f, 'Me déconnecter'), 'boutons de l’erreur');
        verifierLaMiseEnPage(f);
        attend(f.j.erreurs.length === 0, f.j.erreurs.join(' ; '));
      }
      f = await charger('mode=pre&rendre=coupe&neuf=1', taille);
      await attendreLaPage(f, 'Commencer');
      await ouvrirLeTest(f);
      await finir(f);
      await attendreLaPage(f, 'Pas encore envoyé');
      verifierLaMiseEnPage(f);
      attend(f.j.erreurs.length === 0, f.j.erreurs.join(' ; '));
    }],
    ['V3. mise en page : les deux pages de fin', TROIS, async (taille) => {
      for (const [mode, attendu] of [['pre', 'Tes réponses sont enregistrées.'], ['post', 'Post-test terminé']]) {
        const f = await charger(`mode=${mode}&neuf=1`, taille);
        await attendreLaPage(f, 'Commencer');
        await ouvrirLeTest(f);
        await finir(f);
        await attendreLaPage(f, attendu);
        if (mode === 'post') attend(/Pré-test\s*40 %\s*Post-test\s*80 %/.test(textePage(f)), `scores : ${textePage(f)}`);
        else attend(!textePage(f).includes('%'), 'un score au pré-test');
        verifierLaMiseEnPage(f);
        attend(f.j.erreurs.length === 0, f.j.erreurs.join(' ; '));
      }
    }],
    ['V4. un test entier : ni bandeau, ni marque, ni secousse', UNE, async (taille) => {
      const f = await charger('mode=pre&neuf=1', taille);
      await attendreLaPage(f, 'Commencer');
      await ouvrirLeTest(f);
      const affichees = await finir(f);
      await attendreLaPage(f, 'Merci');
      attend(affichees.length === 5, `${affichees.length} questions jouées`);
      attend(f.j.marques === 0, `${f.j.marques} marques de correction`);
      attend(f.j.secousses === 0, `${f.j.secousses} secousses`);
      const [rendu] = f.j.rendus;
      attend(f.j.rendus.length === 1 && rendu.reponses.length === 5 && rendu.ecartees.length === 0, `rendu ${JSON.stringify(rendu)}`);
      const proposees = rendu.reponses.map((r) => r.reponsesProposees);
      attend(JSON.stringify(proposees) === JSON.stringify(affichees), `reponsesProposees ${proposees} pour ${affichees} affichées`);
      attend(f.j.erreurs.length === 0, f.j.erreurs.join(' ; '));
    }],
    ['V5. aucun événement, aucun magasin touché', UNE, async (taille) => {
      const f = await charger('mode=pre&neuf=1&campagne=1', taille);
      await attendreLaPage(f, 'Commencer');
      await pause(500);
      const avant = await f.c.compter();
      f.j.evenements.length = 0;
      await ouvrirLeTest(f);
      await finir(f);
      await attendreLaPage(f, 'Merci');
      await pause(500);
      attend(f.j.evenements.length === 0, `événements : ${f.j.evenements}`);
      const apres = await f.c.compter();
      for (const magasin of Object.keys(avant)) attend(avant[magasin] === apres[magasin], `magasin ${magasin} changé : ${apres[magasin]}`);
      attend(f.j.erreurs.length === 0, f.j.erreurs.join(' ; '));
    }],
    ['V6. croix, rechargement, reprise à la bonne question', UNE, async (taille) => {
      let f = await charger('mode=pre&neuf=1', taille);
      await attendreLaPage(f, 'Commencer');
      await ouvrirLeTest(f);
      await repondre(f);
      await repondre(f);
      await jusqua(() => jouable(f), 'troisième question');
      await quitter(f);
      await attendreLaPage(f, 'Tu en es à la question 3 sur 5.');
      f = await charger('mode=pre', taille);
      await attendreLaPage(f, 'Tu en es à la question 3 sur 5.');
      await ouvrirLeTest(f, 'Reprendre');
      attend(compteur(f).startsWith('3'), `compteur ${compteur(f)}`);
      await finir(f);
      await attendreLaPage(f, 'Merci');
      const [rendu] = f.j.rendus;
      attend(rendu.reponses.map((r) => r.question).join() === 'Q-000001,Q-000008,Q-000018,Q-000011,Q-000012', `réponses ${rendu.reponses.map((r) => r.question)}`);
      attend(f.j.erreurs.length === 0, f.j.erreurs.join(' ; '));
    }],
    ['V7. Retour et clavier', UNE, async (taille) => {
      let f = await charger('mode=pre&neuf=1', taille);
      await attendreLaPage(f, 'Commencer');
      f.w.history.back();
      await pause(600);
      attend(titre(f) === 'Avant de jouer : le pré-test', 'le Retour a fermé la page bloquante');
      const atteignables = [...f.d.querySelectorAll('button, a[href], input, textarea, select, [tabindex]:not([tabindex="-1"])')]
        .filter((e) => !e.closest('[inert]') && !e.disabled && e.getClientRects().length > 0 && f.w.getComputedStyle(e).visibility !== 'hidden');
      attend(atteignables.every((e) => e.closest('.evaluation')), `atteignable derrière : ${atteignables.filter((e) => !e.closest('.evaluation')).map((e) => e.className)}`);
      attend(f.j.erreurs.length === 0, f.j.erreurs.join(' ; '));
      f = await charger('mode=post&neuf=1', taille);
      await attendreLaPage(f, 'Commencer');
      f.w.history.back();
      await jusqua(() => !page(f), 'Retour sur la page non bloquante');
      attend(f.j.rendus.length === 0, 'un envoi');
      attend(f.j.erreurs.length === 0, f.j.erreurs.join(' ; '));
    }],
    ['V8. envoi coupé puis rétabli', UNE, async (taille) => {
      const f = await charger('mode=pre&rendre=coupe&neuf=1', taille);
      await attendreLaPage(f, 'Commencer');
      await ouvrirLeTest(f);
      await finir(f);
      await attendreLaPage(f, 'Pas encore envoyé');
      appuyer(f, 'Réessayer');
      await attendreLaPage(f, 'Pas encore envoyé');
      f.c.serveur.rendre = 'ok';
      appuyer(f, 'Réessayer');
      await attendreLaPage(f, 'Merci');
      attend(f.j.rendus.length === 1 && f.j.rendus[0].reponses.length === 5, `${f.j.rendus.length} envois reçus`);
      attend(f.j.erreurs.length === 0, f.j.erreurs.join(' ; '));
    }],
    ['V9. partie en attente : le test d’abord', UNE, async (taille) => {
      let f = await charger('mode=aucun&neuf=1&campagne=1', taille);
      await lancerLaPartie(f);
      await repondre(f);
      await pause(500);
      // Comme à une ouverture où la dernière réponse connue bloquait le jeu.
      await f.c.oublierLEtat();
      f = await charger('mode=pre&campagne=1', taille);
      await attendreLaPage(f, 'Commencer');
      await pause(1000);
      attend(!$(f, '.ecran-de-jeu'), 'la partie s’est rouverte sous le test');
      await ouvrirLeTest(f);
      await finir(f);
      await attendreLaPage(f, 'Merci');
      attend(!$(f, '.ecran-de-jeu'), 'la partie s’est rouverte avant « Jouer »');
      appuyer(f, 'Jouer');
      await jusqua(() => $(f, '.ecran-de-jeu'), 'partie rouverte', 8000);
      attend(f.j.erreurs.length === 0, f.j.erreurs.join(' ; '));
    }],
    ['V10. post-test reçu pendant une partie, puis Profil', UNE, async (taille) => {
      const f = await charger('mode=aucun&neuf=1', taille);
      await pause(300);
      await lancerLaPartie(f);
      f.c.serveur.mode = 'post';
      f.c.horloge.decalage = 13 * 3600 * 1000;
      f.c.evaluation.auPremierPlan();
      await pause(1500);
      attend(f.c.evaluation.test()?.mode === 'post-test', 'le test n’a pas été reçu');
      attend(!page(f) && $(f, '.ecran-de-jeu'), 'la page est passée par-dessus la partie');
      await quitter(f);
      await attendreLaPage(f, 'Commencer');
      appuyer(f, 'Plus tard');
      await jusqua(() => !page(f), 'page fermée');
      await pause(500);
      const onglet = [...f.d.querySelectorAll('button, a')].find((b) => b.textContent.trim() === 'Profil');
      attend(onglet, 'pas d’onglet Profil');
      onglet.click();
      await jusqua(() => $(f, '[data-ligne="evaluation"]'), 'ligne de Profil');
      const ligne = $(f, '[data-ligne="evaluation"]');
      attend(ligne.textContent.includes('Post-test : au plus tard le 20 avril'), ligne.textContent);
      (ligne.matches('button') ? ligne : ligne.querySelector('button') ?? ligne).click();
      await attendreLaPage(f, 'Commencer');
      attend(titre(f) === 'Le post-test', titre(f));
      attend(f.j.erreurs.length === 0, f.j.erreurs.join(' ; '));
    }],
  ];

  const resultats = document.getElementById('resultats');
  const resume = document.getElementById('resume');
  async function lancer() {
    delete document.body.dataset.fini;
    resultats.replaceChildren();
    const filtre = params.get('seulement');
    const largeur = Number(params.get('taille')) || null;
    let ok = 0;
    let ko = 0;
    for (const [nom, tailles, controler] of CONTROLES) {
      if (filtre && !nom.startsWith(`${filtre}.`)) continue;
      for (const taille of tailles.filter((t) => largeur === null || t[0] === largeur)) {
        const li = document.createElement('li');
        let detail = '';
        try {
          await controler(taille);
          li.className = 'ok';
          ok += 1;
        } catch (erreur) {
          li.className = 'ko';
          detail = ` : ${erreur.message}`;
          ko += 1;
        }
        li.textContent = `${nom} · ${taille.join(' × ')}${detail}`;
        resultats.append(li);
        resume.textContent = `${ok} réussis, ${ko} en échec`;
      }
    }
    document.body.dataset.fini = '1';
  }
  document.getElementById('lancer').addEventListener('click', lancer);
  document.getElementById('ouvrir').addEventListener('click', () => {
    const [mode, lire, rendre] = ['mode', 'lire', 'rendre'].map((n) => document.getElementById(`choix-${n}`).value);
    cadre.style.width = '390px';
    cadre.style.height = '844px';
    cadre.src = `evaluation.html?cadre=1&mode=${mode}&lire=${lire}&rendre=${rendre}&neuf=1&n=${Math.random()}`;
  });
  if (params.get('auto') === '1') lancer();
}
