// Page de vérification des lots 315 (contrôles O1 à O10) et 316 (O11 à O18) : la vraie navigation, le vrai jeu et les vrais outils du mode test dans un cadre ; paquet « admin » fictif, origine du contenu et serveur en doublures.
// ?seulement=O4, ?taille=390, ?auto=1 ; ?cadre=<état> : l'appli d'essai seule, avec les boutons de réponse du serveur. Aucun contenu médical.
import { ETATS_DU_JEU } from './jeu-etats.js';

const params = new URLSearchParams(location.search);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const reglagesDuMonde = (p, id, n) => { p.mondes.find((m) => m.ID === id)['Questions du boss'] = n; };
// Lot 316 : des questions « À valider », comme au premier remplissage.
function aRevoir(p, ...ids) {
  for (const id of ids) {
    p.questions.find((q) => q.ID === id).Statut = 'À valider';
    p.etatDesQuestions[id] = { servie: false, motifs: ['question_non_validee'] };
  }
}
const faitDe = (p, id) => p.faits.Faits_fictifs.find((f) => f.ID === id);
const TROIS_DU_NIVEAU = ['Q-000001', 'Q-000002', 'Q-000003'];

// États propres à ces lots, en plus de ceux du jeu.
const ETATS = {
  ...ETATS_DU_JEU,
  qcm: { niveau: 'NIV-0010', monde: 'MON-04', retoucher() {} },
  // Archiver une question de NIV-0001 ferme le boss du monde 1 : il lui faudrait ses 6 questions servies.
  bossAuBord: { niveau: 'NIV-0001', monde: 'MON-01', retoucher(p) { reglagesDuMonde(p, 'MON-01', 6); } },
  aValider: { niveau: 'NIV-0001', monde: 'MON-01', retoucher(p) { aRevoir(p, ...TROIS_DU_NIVEAU); } },
  sansSource: {
    niveau: 'NIV-0001',
    monde: 'MON-01',
    retoucher(p) {
      aRevoir(p, ...TROIS_DU_NIVEAU);
      for (const id of ['FF-01', 'FF-02', 'FF-03']) Object.assign(faitDe(p, id), { Source: '', Page: '' });
    },
  },
  qcuAValider: {
    niveau: 'NIV-0003',
    monde: 'MON-01',
    retoucher(p) {
      aRevoir(p, 'Q-000008', 'Q-000009', 'Q-000010');
      for (const q of p.questions) if (['Q-000008', 'Q-000009', 'Q-000010'].includes(q.ID)) q.Explication = 'Explication fictive assez longue pour faire défiler la fiche. '.repeat(12).trim();
      // Le libellé du bouton le plus long qui soit permis : il passe sur deux lignes à 320 px.
      p.sources.find((x) => x.ID === 'S1').Source = 'Réf. fictive longue';
    },
  },
  tri8: {
    niveau: 'NIV-0005',
    monde: 'MON-02',
    retoucher(p) {
      ETATS_DU_JEU.triMaximal.retoucher(p);
      aRevoir(p, 'Q-000011', 'Q-000012');
    },
  },
  // Toutes les phrases du dialogue : une autre question montre la valeur, une réponse à relire, un boss qui ferme.
  dialogueComplet: {
    niveau: 'NIV-0001',
    monde: 'MON-01',
    retoucher(p) {
      reglagesDuMonde(p, 'MON-01', 6);
      const niveau = p.niveaux.find((n) => n.ID === 'NIV-0001');
      const reglages = JSON.parse(niveau['Réglages']);
      reglages.swipe.carte = ['Faits_fictifs:Colonne A'];
      reglages.correspondances['Faits_fictifs:Colonne B'] = { 'Valeur B1': 'Réponse 1' };
      niveau['Réglages'] = JSON.stringify(reglages);
      Object.assign(p.questions.find((q) => q.ID === 'Q-000002'), { Fait: 'Faits_fictifs:FF-01', Champ: 'Colonne B', 'Énoncé': '' });
    },
  },
};

if (params.has('cadre')) await monterLAppli();
else await monterLesControles();

async function monterLAppli() {
  document.body.classList.add('cadre');
  const importer = (chemin) => import(`../../client/${chemin}`);
  const [{ installerMatieres }, { afficherLaNavigation }, { demarrerOrientation }, fiche, jeu, { demarrerFin }, acces, { demarrerModeTest }, { modeTestDuJeu }, { paquetAdminFictif }, regles, { emetteurDuJeu }] = await Promise.all([
    'design/matieres.js', 'navigation/demarrage.js', 'coquille/orientation.js', 'fiche/fiche-du-niveau.js', 'jeu/ecran/lancement.js', 'jeu/fin/fin.js',
    'mode-test/acces.js', 'mode-test/demarrage.js', 'mode-test/mode-test.js', 'donnees-fictives/paquets-fictifs.js', 'mode-test/outils/regles-outils.js', 'jeu/moteur/evenements.js',
  ].map(importer));
  const etat = ETATS[params.get('cadre')];

  const journal = { demandes: [], erreurs: [], attendues: [], reponses: [] };
  window.addEventListener('error', (e) => journal.erreurs.push(String(e.message)));
  const erreurDeConsole = console.error;
  console.error = (...a) => {
    const ligne = a.map(String).join(' ');
    // « Outils : code » est la trace voulue d'un échec du serveur.
    (ligne.startsWith('Outils :') ? journal.attendues : journal.erreurs).push(ligne);
    erreurDeConsole(...a);
  };

  // Serveur en doublure : « ok », un code d'erreur, ou « attente » (la demande reste en l'air jusqu'à `liberer`).
  const serveur = { reponse: 'ok', enAttente: null };
  const ligneActuelle = (id) => modeTestDuJeu.archiveesDeLaSession().get(id)?.ligne ?? modeTestDuJeu.indexAdmin().questionsParId.get(id);
  function repondreOk(action, corps) {
    if (action === 'suggererCorrection') return { ok: true };
    const faitActuel = (cle) => modeTestDuJeu.indexAdmin().faitsParCle.get(cle)[0];
    // Lot 316 : les lignes telles que le serveur les rendrait.
    if (action === 'validerQuestion') {
      return {
        ok: true,
        questions: [{ ...ligneActuelle(corps.question), Statut: 'Validé' }],
        faits: corps.vu.faits.map(({ fait, colonnes }) => ({ onglet: fait.split(':')[0], ligne: { ...faitActuel(fait), 'Champs validés': Object.keys(colonnes).join(';') } })),
      };
    }
    if (action === 'corrigerReponse') {
      return {
        ok: true,
        questions: [ligneActuelle(corps.question)],
        faits: [{ onglet: corps.fait.split(':')[0], ligne: { ...faitActuel(corps.fait), [corps.champ]: corps.apres, Statut: 'À valider', 'Champs validés': 'Libellé' } }],
      };
    }
    const ligne = ligneActuelle(corps.question);
    if (action === 'corrigerQuestion') return { ok: true, ligne: regles.ligneApresCorrection(ligne, corps.changements) };
    return { ok: true, ligne: { ...ligne, 'Archivé le': action === 'archiverQuestion' ? '2026-12-26T12:00:00.000Z' : '' } };
  }
  async function appelerServeur(action, corps) {
    journal.demandes.push({ action, corps: structuredClone(corps) });
    let choix = serveur.reponse;
    if (choix === 'attente') choix = await new Promise((r) => { serveur.enAttente = r; });
    else await pause(30);
    return choix === 'ok' ? repondreOk(action, corps) : { ok: false, erreur: choix };
  }

  // La progression lit les lignes d'un compte : un compte fictif, en mémoire seulement (la session déjà là, s'il y en a une, n'est pas touchée).
  const [partagee, session] = await Promise.all([importer('compte/session-partagee.js'), importer('compte/session.js')]);
  const dejaLa = partagee.lireLaSessionPartagee() !== null;
  if (!dejaLa) partagee.ecrireLaSessionPartagee('jeton-essai', { id: 'compte-A', username: 'compte-a', prenom: 'Essai' });
  session.restaurer();
  if (!dejaLa) partagee.effacerLaSessionPartagee();

  installerMatieres();
  demarrerOrientation({ lireMesures: () => ({ largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'portrait-primary', largeurFenetre: innerWidth, hauteurFenetre: innerHeight }), ecouter() {} });
  afficherLaNavigation(document.getElementById('appli'), { etatDeLInstallation: () => ({ installee: true, moyen: 'aucun' }), lancerInstallationNative: async () => 'refusee', evenementsDInstallation: new EventTarget(), accueilTermine: Promise.resolve() });
  fiche.demarrerFiche();
  jeu.demarrerJeu();
  demarrerFin();
  emetteurDuJeu.abonnerAuxReponses((e) => journal.reponses.push(e));
  acces.definirFournisseurDeDroits(async () => ({ contenu: true, resultats: false }));
  acces.definirChargeurDuPaquetAdmin(async () => { const p = paquetAdminFictif(); etat.retoucher(p); return p; });
  await demarrerModeTest({ origineDuContenu: () => 'serveur', appelerServeur });
  await modeTestDuJeu.entrer();

  window.controles = {
    journal,
    serveur,
    liberer: (choix) => serveur.enAttente?.(choix),
    index: () => modeTestDuJeu.indexAdmin(),
    modeActif: () => modeTestDuJeu.estActif(),
    ouvrirLaFiche: () => fiche.ouvrirFicheDuPoint({ niveau: etat.niveau, monde: etat.monde, type: 'normal', element: null }),
    // Un vrai retour : l'appli a posé sa propre entrée dans l'historique.
    retour: () => window.history.back(),
  };

  // Ouverte seule, la page offre le choix de la réponse du serveur.
  if (window.parent === window) {
    const choix = document.createElement('select');
    choix.setAttribute('aria-label', 'Réponse du serveur');
    choix.style.cssText = 'position:fixed;left:4px;bottom:4px;z-index:9999;font:12px system-ui';
    for (const code of ['ok', 'attente', 'reseau', 'occupe', 'import_en_cours', 'question_modifiee', 'droit_refuse', 'relecture_differente', 'erreur_interne']) choix.add(new Option(`serveur : ${code}`, code));
    choix.addEventListener('change', () => { if (serveur.enAttente && choix.value !== 'attente') serveur.enAttente(choix.value); serveur.reponse = choix.value; });
    document.body.append(choix);
  }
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
    await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.contentWindow.location.replace(`outils.html?cadre=${requete}&n=${Math.random()}`); });
    await jusqua(() => cadre.contentWindow.controles, "l'appli d'essai", 10000);
    await pause(500);
    const w = cadre.contentWindow;
    return { w, d: w.document, l, h, c: w.controles, j: w.controles.journal };
  }

  // --- Accès à l'appli du cadre ---
  const $ = (f, s) => f.d.querySelector(s);
  const tous = (f, s) => [...f.d.querySelectorAll(s)];
  const vue = (f) => $(f, '.vue-de-jeu[data-place="active"]');
  const jouable = (f) => {
    const v = vue(f);
    if (!v || v.inert) return false;
    return (v.querySelector('.swipe-centre') ?? v).getAnimations().length === 0;
  };
  const enonce = (f) => (vue(f)?.querySelector('.qcu-enonce-texte') ?? vue(f)?.querySelector('.carte-swipe'))?.textContent ?? '';
  const boutonOutils = (f) => $(f, '.banniere-test-outils');
  const ficheOutils = (f) => $(f, '.fiche .outils');
  const etatDeBanniere = (f) => $(f, '.banniere-test-etat')?.textContent ?? '';
  const evenementPointeur = (f, type, cible) => {
    const r = cible.getBoundingClientRect();
    cible.dispatchEvent(new f.w.PointerEvent(type, { pointerId: 5, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true, isPrimary: true, pointerType: 'touch', button: 0 }));
  };
  const touche = (f, cible, key) => {
    const e = new f.w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    cible.dispatchEvent(e);
    return e;
  };
  async function repondre(f, juste) {
    await jusqua(() => jouable(f) && vue(f) !== f.repondue, 'question jouable', 8000);
    await pause(250); // la carte promue ne prend la main qu'à la fin de son animation
    const v = vue(f);
    const avant = f.j.reponses.length;
    f.repondue = v;
    const cible = () => {
      const choix = [...v.querySelectorAll('.choix-qcu')];
      if (choix.length > 0) return choix.find((b) => b.querySelector('.choix-qcu-texte').textContent.startsWith('Réponse propre') === juste);
      // Swipe : questions 1 et 2 à gauche, question 3 à droite.
      const aGauche = !v.querySelector('.carte-swipe').textContent.includes('Énoncé fictif 3');
      return v.querySelector(`.direction[data-sens="${aGauche === juste ? 'gauche' : 'droite'}"]`);
    };
    // Volet caché, une animation peut tarder : un appui tombé trop tôt est refait.
    const debut = performance.now();
    while (f.j.reponses.length === avant && performance.now() - debut < 8000) {
      cible().click();
      for (let i = 0; i < 40 && f.j.reponses.length === avant; i += 1) await pause(25);
    }
    attend(f.j.reponses.length > avant, `réponse ${avant + 1}`);
    if (!juste) await jusqua(() => $(f, '.bandeau-faux'), 'bandeau Faux');
  }
  async function continuer(f) {
    await pause(900);
    evenementPointeur(f, 'pointerdown', $(f, '.ecran-jeu-zone'));
    evenementPointeur(f, 'pointerup', $(f, '.ecran-jeu-zone'));
  }
  async function ouvrirLesOutils(f) {
    await jusqua(() => boutonOutils(f) && !boutonOutils(f).hidden, 'bouton « Outils »');
    boutonOutils(f).click();
    await jusqua(() => ficheOutils(f), 'fiche des outils');
    await pause(500);
  }
  async function fermerLaFiche(f) {
    $(f, '.fiche-voile').click();
    await jusqua(() => !$(f, '.fiche'), 'fiche fermée');
    await pause(100);
  }
  const boutonOutil = (f, libelle) => tous(f, '.fiche .outils-ligne').find((b) => b.textContent === libelle);
  const outil = async (f, libelle) => {
    attend(boutonOutil(f, libelle), `pas de ligne « ${libelle} »`);
    boutonOutil(f, libelle).click();
    await pause(150);
  };
  const champ = (f, libelle) => {
    const etiquette = tous(f, '.fiche .champ-libelle').find((l) => l.textContent === libelle);
    return etiquette ? f.d.getElementById(etiquette.htmlFor) : null;
  };
  const libelles = (f) => tous(f, '.fiche .champ-libelle').map((l) => l.textContent);
  const saisir = (f, cible, texte) => { cible.value = texte; cible.dispatchEvent(new f.w.Event('input', { bubbles: true })); };
  const choisir = (f, id) => {
    const liste = $(f, '.fiche .outils-choix');
    liste.value = id;
    liste.dispatchEvent(new f.w.Event('change', { bubbles: true }));
  };
  const principal = (f) => $(f, '.fiche .outils-principal');
  const dialogue = (f) => $(f, '.dialogue-voile:not(.se-ferme) .dialogue');
  async function accepter(f) {
    await jusqua(() => dialogue(f), 'dialogue');
    await pause(400);
    dialogue(f).querySelector('.dialogue-boutons button').click();
  }
  // Enregistre et attend la fermeture de la fiche ; un dialogue est accepté s'il se présente.
  async function enregistrer(f) {
    attend(!principal(f).disabled, '« Enregistrer » inactif');
    principal(f).click();
    await pause(50);
    if (dialogue(f)) await accepter(f);
    await jusqua(() => !$(f, '.fiche'), 'fiche fermée après enregistrement');
    await pause(200);
  }
  async function corrigerEnonce(f, texte) {
    await outil(f, 'Corriger la rédaction');
    saisir(f, champ(f, 'Énoncé'), texte);
    await enregistrer(f);
  }
  async function ouvrirLaFicheDuNiveau(f) {
    f.c.ouvrirLaFiche();
    await jusqua(() => $(f, '.fiche .bloc-admin'), 'bloc Admin');
    await pause(500);
  }
  const lignesTouchables = (f) => tous(f, '.fiche button.bloc-admin-ligne');
  async function quitterLaPartie(f) {
    f.c.retour();
    await jusqua(() => dialogue(f) || !$(f, '.ecran-de-jeu'), 'sortie');
    if (dialogue(f)) await accepter(f);
    await jusqua(() => !$(f, '.ecran-de-jeu'), 'partie fermée');
    await pause(400);
  }

  function dansLeCadre(f, ...elements) {
    for (const e of elements) {
      const r = e.getBoundingClientRect();
      if (r.width === 0) continue;
      attend(r.left >= -0.5 && r.right <= f.l + 0.5, `${e.className || e.tagName} déborde : ${Math.round(r.left)} à ${Math.round(r.right)}`);
      // Un champ ou une liste coupe son contenu par construction.
      if (['TEXTAREA', 'SELECT'].includes(e.tagName)) continue;
      attend(e.scrollWidth <= e.clientWidth + 1 || e.clientWidth === 0, `${e.className || e.tagName} coupé (${e.scrollWidth} pour ${e.clientWidth})`);
    }
  }
  const zoneTouchable = (e, nom) => {
    const r = e.getBoundingClientRect();
    attend(r.width >= 43.5 && r.height >= 43.5, `zone de « ${nom} » ${Math.round(r.width)} × ${Math.round(r.height)}`);
  };
  const ficheSaine = (f) => {
    dansLeCadre(f, $(f, '.fiche'), ...ficheOutils(f).querySelectorAll('*'));
    attend($(f, '.fiche-corps').scrollWidth <= $(f, '.fiche-corps').clientWidth, 'la fiche défile en largeur');
  };

  async function magasins(f) {
    const base = await new Promise((r, x) => { const d = f.w.indexedDB.open('microbio'); d.onsuccess = () => r(d.result); d.onerror = () => x(d.error); });
    const noms = ['file', 'reprise', 'progression', 'bestiaire'].filter((n) => base.objectStoreNames.contains(n));
    const lus = {};
    for (const nom of noms) lus[nom] = await new Promise((r) => { const d = base.transaction(nom).objectStore(nom).getAll(); d.onsuccess = () => r(d.result); });
    base.close();
    return { noms, contenu: JSON.stringify(lus) };
  }

  // --- Lot 316 ---
  const entete = (f) => $(f, '.fiche .outils-identifiant')?.textContent ?? '';
  const corps = (f) => $(f, '.fiche-corps');
  const passer = (f) => $(f, '.fiche .outils-passer');
  async function ouvrirValider(f) {
    await lancerLaPartie(f);
    await ouvrirLesOutils(f);
    await outil(f, 'Valider');
    await pause(100);
  }
  const boutonSurSesLignes = (f) => {
    const b = principal(f);
    return Math.round(b.getBoundingClientRect().height);
  };
  async function appuyerValider(f) {
    principal(f).click();
    await pause(150);
  }
  async function jouerLeNiveau(f) {
    for (let i = 0; i < 3; i += 1) { await repondre(f, true); await pause(400); }
    await jusqua(() => $(f, '.fin-rejouer'), 'écran de fin', 8000);
    await pause(1500);
  }
  const choisirValeur = async (f, valeur) => {
    const listes = tous(f, '.fiche select');
    const liste = listes[listes.length - 1];
    liste.value = valeur;
    liste.dispatchEvent(new f.w.Event('change', { bubbles: true }));
    await pause(50);
  };
  const boutonDans = (f, e) => {
    const r = e.getBoundingClientRect();
    const c = corps(f).getBoundingClientRect();
    return r.top >= c.top - 1 && r.bottom <= c.bottom + 1;
  };

  const CONTROLES = [
    ['O1. bannière et liste des outils', TROIS, ['deux'], async (f) => {
      await lancerLaPartie(f);
      const outils = boutonOutils(f);
      const quitter = $(f, '.banniere-test-quitter');
      attend(!outils.hidden && outils.textContent === 'Outils', 'pas de bouton « Outils »');
      zoneTouchable(outils, 'Outils');
      zoneTouchable(quitter, 'Quitter');
      attend(outils.getBoundingClientRect().right <= quitter.getBoundingClientRect().left + 0.5, 'les deux boutons se recouvrent');
      dansLeCadre(f, $(f, '.banniere-test'), $(f, '.banniere-test-ligne'), outils, quitter);
      await ouvrirLesOutils(f);
      const lignes = tous(f, '.fiche .outils-ligne');
      attend(lignes.map((l) => l.textContent).join('|') === 'Corriger la rédaction|Corriger la réponse|Suggérer une correction|Archiver la question', lignes.map((l) => l.textContent).join('|'));
      lignes.forEach((l) => zoneTouchable(l, l.textContent));
      ficheSaine(f);
    }],
    ['O2. corriger la rédaction : champs, erreur, envoi, échec', TROIS, ['qcu4', 'qcm', 'triLames', 'deux'], async (f, etat) => {
      await lancerLaPartie(f);
      await ouvrirLesOutils(f);
      await outil(f, 'Corriger la rédaction');
      const attendus = {
        qcu4: 'Énoncé|Explication|Bonne réponse|Leurres, un par ligne',
        qcm: 'Énoncé|Explication|Bonnes réponses, une par ligne|Leurres, un par ligne',
        triLames: 'Énoncé|Explication|Leurres, un par ligne',
        deux: 'Énoncé|Explication',
      }[etat];
      attend(libelles(f).join('|') === attendus, libelles(f).join('|'));
      attend(principal(f).disabled, '« Enregistrer » actif sans changement');
      ficheSaine(f);
      const leurres = champ(f, 'Leurres, un par ligne');
      if (leurres) {
        const avant = leurres.value;
        saisir(f, leurres, 'Leurre ; fictif');
        attend($(f, '.outils-erreur-champ:not([hidden])')?.textContent === 'Pas de point-virgule dans une réponse ou un leurre.' && principal(f).disabled, 'pas d’erreur de saisie');
        ficheSaine(f);
        saisir(f, leurres, avant);
      }
      const texte = 'Énoncé fictif corrigé';
      saisir(f, champ(f, 'Énoncé'), texte);
      f.c.serveur.reponse = 'attente';
      principal(f).click();
      await pause(100);
      attend(principal(f).textContent === 'Enregistrement…' && principal(f).disabled && $(f, '.fiche .indicateur'), 'pas d’état « en cours »');
      attend(champ(f, 'Énoncé').disabled && $(f, '.fiche .outils-retour').disabled, 'champs ou « Retour » actifs pendant l’envoi');
      ficheSaine(f);
      f.c.liberer('reseau');
      await jusqua(() => $(f, '.fiche .encadre-erreur:not([hidden])'), 'encadré d’erreur');
      attend($(f, '.fiche .encadre-erreur').textContent === 'Le serveur n\'a pas répondu. Ta saisie est gardée : réessaie.', $(f, '.fiche .encadre-erreur').textContent);
      attend(champ(f, 'Énoncé').value === texte && !principal(f).disabled, 'saisie perdue');
      await pause(300);
      ficheSaine(f);
    }],
    ['O3. dialogue d’archivage : un boss ferme', TROIS, ['bossAuBord'], async (f) => {
      await lancerLaPartie(f);
      await ouvrirLesOutils(f);
      await outil(f, 'Archiver la question');
      await jusqua(() => dialogue(f), 'dialogue');
      await pause(500);
      const texte = dialogue(f).querySelector('.dialogue-texte').textContent;
      attend(texte.includes('fermera') && texte.includes('rétablir'), texte);
      dansLeCadre(f, dialogue(f), ...dialogue(f).querySelectorAll('*:not(.dialogue-titre-enveloppe, .dialogue-titre)'));
      const r = dialogue(f).getBoundingClientRect();
      attend(r.top >= 0 && r.bottom <= f.h, `dialogue de ${Math.round(r.top)} à ${Math.round(r.bottom)} pour ${f.h}`);
      attend(f.j.demandes.length === 0, 'demande partie avant l’accord');
    }],
    ['O3. fiche du niveau : lignes touchables', TROIS, ['leurresInsuffisants'], async (f) => {
      await ouvrirLaFicheDuNiveau(f);
      const lignes = lignesTouchables(f);
      attend(lignes.length === 1 && lignes[0].textContent.startsWith('Q-000010 : '), lignes.map((l) => l.textContent).join(' | '));
      lignes[0].scrollIntoView({ block: 'nearest' });
      zoneTouchable(lignes[0], lignes[0].textContent);
      dansLeCadre(f, $(f, '.fiche'), ...$(f, '.fiche .bloc-admin').querySelectorAll('*'));
    }],
    ['O4. QCU raté, outils ouverts : taper ne mène pas à la suite', UNE, ['qcu4'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, false);
      const v = vue(f);
      await pause(1000);
      await ouvrirLesOutils(f);
      await outil(f, 'Corriger la rédaction');
      const cible = champ(f, 'Énoncé');
      cible.focus();
      for (const key of ['a', ' ', 'Enter', 'ArrowRight', '1']) { touche(f, cible, key); touche(f, f.d.body, key); }
      await pause(700);
      attend(vue(f) === v && $(f, '.bandeau-faux') && ficheOutils(f), 'une touche a mené à la suite');
      await fermerLaFiche(f);
      attend(vue(f) === v && $(f, '.bandeau-faux'), 'la suite est venue à la fermeture');
      await continuer(f);
      await jusqua(() => vue(f) && vue(f) !== v && jouable(f), 'question suivante');
    }],
    ['O5. Entrée sur « Outils »', UNE, ['qcu4'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, false);
      const v = vue(f);
      await pause(1000);
      boutonOutils(f).focus();
      const e = touche(f, boutonOutils(f), 'Enter');
      // Un événement fabriqué ne clique pas tout seul : le navigateur le ferait ici.
      if (!e.defaultPrevented) boutonOutils(f).click();
      await jusqua(() => ficheOutils(f), 'fiche des outils');
      await pause(500);
      attend(vue(f) === v && $(f, '.bandeau-faux'), 'la question a changé');
    }],
    ['O6. dernière réponse juste : la fin attend la fiche', UNE, ['deux'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, true);
      await repondre(f, true);
      await repondre(f, true);
      boutonOutils(f).click();
      await jusqua(() => ficheOutils(f), 'fiche');
      await pause(5000);
      attend(!$(f, '.fin-rejouer'), 'écran de fin sous la fiche');
      await fermerLaFiche(f);
      await jusqua(() => $(f, '.fin-rejouer'), 'écran de fin', 8000);
      await pause(1500);
      f.c.retour();
      await jusqua(() => !$(f, '.fin-rejouer'), 'Retour après la fin');
    }],
    ['O6. dernière réponse fausse : la fin attend la fiche', UNE, ['deux'], async (f) => {
      await lancerLaPartie(f);
      await repondre(f, true);
      await repondre(f, true);
      await repondre(f, false);
      boutonOutils(f).click();
      await jusqua(() => ficheOutils(f), 'fiche');
      await pause(5500);
      attend(!$(f, '.fin-rejouer') && !$(f, '.intercalaire') && $(f, '.bandeau-faux'), 'la partie s’est finie sous la fiche');
      await fermerLaFiche(f);
      attend($(f, '.bandeau-faux'), 'le bandeau a disparu');
      await continuer(f);
      // Une erreur : la fin passe d'abord par le re-test.
      await jusqua(() => $(f, '.intercalaire-bouton'), 'intercalaire du re-test', 8000);
      await pause(300);
      $(f, '.intercalaire-bouton').click();
      await jusqua(() => !$(f, '.intercalaire'), 're-test');
      await pause(300);
      await repondre(f, true);
      await jusqua(() => $(f, '.fin-rejouer'), 'écran de fin', 8000);
      await pause(1500);
      f.c.retour();
      await jusqua(() => !$(f, '.fin-rejouer'), 'Retour après la fin');
    }],
    ['O7. swipe : corriger la question précédente', UNE, ['deux'], async (f) => {
      await lancerLaPartie(f);
      const premier = enonce(f);
      await repondre(f, true);
      await jusqua(() => jouable(f) && enonce(f) !== premier, 'carte suivante');
      await pause(300);
      const enJeu = enonce(f);
      await ouvrirLesOutils(f);
      const options = [...$(f, '.fiche .outils-choix').options].map((o) => o.textContent);
      attend(options.length === 2 && options[0].includes(enJeu) && options[1].includes(premier), options.join(' | '));
      choisir(f, options[1].slice(0, 8));
      await corrigerEnonce(f, 'Énoncé fictif corrigé');
      attend(enonce(f) === enJeu, `la carte en jeu a changé : ${enonce(f)}`);
      attend(f.j.demandes.length === 1 && f.j.demandes[0].corps.question === options[1].slice(0, 8), JSON.stringify(f.j.demandes));
    }],
    ['O8. correction enregistrée : « Rejouer », bannière, carte', UNE, ['deux'], async (f) => {
      let redessins = 0;
      new f.w.MutationObserver((notes) => { redessins += notes.length; }).observe($(f, '#appli'), { childList: true, subtree: true });
      await lancerLaPartie(f);
      await ouvrirLesOutils(f);
      const id = $(f, '.fiche .outils-choix').value;
      redessins = 0;
      await corrigerEnonce(f, 'Énoncé fictif neuf');
      attend(redessins > 0, 'la carte n’a pas été redessinée');
      attend(f.c.index().questionsParId.get(id)['Énoncé'] === 'Énoncé fictif neuf', 'index inchangé');
      attend($(f, '.annonce')?.textContent === 'Enregistré', 'pas d’annonce');
      for (let i = 0; i < 3; i += 1) { await repondre(f, true); await pause(400); }
      await jusqua(() => $(f, '.fin-rejouer'), 'écran de fin', 8000);
      await pause(1500);
      $(f, '.fin-rejouer').click();
      const vus = [];
      for (let i = 0; i < 3; i += 1) {
        await jusqua(() => jouable(f) && !vus.includes(enonce(f)), 'carte', 8000);
        await pause(200);
        vus.push(enonce(f));
        await repondre(f, true);
      }
      attend(vus.some((t) => t.includes('Énoncé fictif neuf')), vus.join(' | '));
    }],
    ['O8. leurre corrigé : la bannière suit', UNE, ['qcu4'], async (f) => {
      await lancerLaPartie(f);
      await jusqua(() => etatDeBanniere(f) !== '', 'état de la question');
      attend(!etatDeBanniere(f).includes('non servie'), etatDeBanniere(f));
      await ouvrirLesOutils(f);
      await outil(f, 'Corriger la rédaction');
      saisir(f, champ(f, 'Leurres, un par ligne'), 'Leurre 7\nLeurre 8\nLeurre 9');
      await enregistrer(f);
      attend(etatDeBanniere(f).includes('non servie : question_non_validee'), etatDeBanniere(f));
    }],
    ['O9. archiver puis rétablir', UNE, ['deux'], async (f) => {
      await lancerLaPartie(f);
      await ouvrirLesOutils(f);
      const id = $(f, '.fiche .outils-choix').value;
      await outil(f, 'Archiver la question');
      await accepter(f);
      await jusqua(() => !$(f, '.fiche'), 'fiche fermée');
      attend(!f.c.index().questionsParId.has(id), 'question encore dans l’index');
      await pause(400);
      await ouvrirLesOutils(f);
      attend(tous(f, '.fiche .outils-ligne').map((l) => l.textContent).join() === 'Rétablir la question', 'pas le seul « Rétablir »');
      await outil(f, 'Rétablir la question');
      await jusqua(() => !$(f, '.fiche'), 'fiche fermée');
      attend(f.c.index().questionsParId.has(id), 'question non rétablie');
      // Depuis la fiche du niveau.
      await pause(400);
      await ouvrirLesOutils(f);
      await outil(f, 'Archiver la question');
      await accepter(f);
      await jusqua(() => !$(f, '.fiche'), 'fiche fermée');
      await quitterLaPartie(f);
      await ouvrirLaFicheDuNiveau(f);
      const ligne = lignesTouchables(f).find((l) => l.textContent === `${id} · archivée`);
      attend(ligne, 'pas de ligne « archivée »');
      ligne.click();
      await jusqua(() => ficheOutils(f), 'outils depuis la fiche');
      await pause(500);
      await outil(f, 'Rétablir la question');
      await jusqua(() => !$(f, '.fiche'), 'fiche fermée');
      attend(f.c.index().questionsParId.has(id), 'question non rétablie depuis la fiche');
    }],
    ['O9. question écartée corrigée depuis la fiche → jouable', UNE, ['leurresInsuffisants'], async (f) => {
      await ouvrirLaFicheDuNiveau(f);
      lignesTouchables(f)[0].click();
      await jusqua(() => ficheOutils(f), 'outils');
      await pause(500);
      await outil(f, 'Corriger la rédaction');
      saisir(f, champ(f, 'Leurres, un par ligne'), 'Leurre 7\nLeurre 8\nLeurre 9');
      await enregistrer(f);
      await ouvrirLaFicheDuNiveau(f);
      attend(lignesTouchables(f).length === 0, lignesTouchables(f).map((l) => l.textContent).join(' | '));
    }],
    ['O10. « Quitter » avec la fiche ouverte', UNE, ['deux'], async (f) => {
      await lancerLaPartie(f);
      const avant = await magasins(f);
      attend(avant.noms.length > 0, 'aucun magasin lu');
      await ouvrirLesOutils(f);
      await outil(f, 'Corriger la rédaction');
      saisir(f, champ(f, 'Énoncé'), 'Énoncé fictif abandonné');
      const quitter = $(f, '.banniere-test-quitter');
      const r = quitter.getBoundingClientRect();
      attend(f.d.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === quitter, '« Quitter » est recouvert');
      quitter.click();
      await pause(900);
      attend(!f.c.modeActif(), 'mode test encore actif');
      for (const s of ['.fiche', '.fiche-voile', '.dialogue', '.banniere-test', '.ecran-de-jeu', '.ecran-enfant']) attend(!$(f, s), `${s} reste`);
      attend(!f.d.documentElement.classList.contains('mode-test-actif'), 'décalage de la bannière resté');
      const apres = await magasins(f);
      attend(apres.contenu === avant.contenu, 'un magasin a changé');
    }],
    ['O11. « Valider » : mise en page', TROIS, ['sansSource', 'qcuAValider', 'tri8'], async (f, etat) => {
      await ouvrirValider(f);
      attend(/ · encore \d+ à valider$/.test(entete(f)), entete(f));
      if (etat === 'sansSource') attend(ficheOutils(f).textContent.includes('Aucune source notée') && principal(f).textContent === 'Valider', principal(f).textContent);
      if (etat === 'qcuAValider') attend(principal(f).textContent.startsWith('Valider · Réf. fictive longue'), principal(f).textContent);
      if (etat === 'tri8') attend(tous(f, '.fiche .outils-fait').length === 8, 'huit faits attendus');
      ficheSaine(f);
      tous(f, '.fiche .outils-toute-la-ligne').forEach((e) => { e.open = true; });
      await pause(100);
      ficheSaine(f);
      zoneTouchable($(f, '.fiche summary'), 'Voir toute la ligne');
      principal(f).scrollIntoView({ block: 'nearest' });
      zoneTouchable(principal(f), principal(f).textContent);
      attend(boutonSurSesLignes(f) <= 80, `bouton de ${boutonSurSesLignes(f)} px`);
      dansLeCadre(f, principal(f), passer(f));
    }],
    ['O12. « Corriger la réponse » : liste, autre valeur, choix du fait', TROIS, ['deux', 'tri8'], async (f, etat) => {
      await lancerLaPartie(f);
      await ouvrirLesOutils(f);
      await outil(f, 'Corriger la réponse');
      attend(principal(f).disabled, '« Enregistrer » actif sans changement');
      if (etat === 'tri8') attend(champ(f, 'Fait à corriger')?.options.length === 8, 'choix du fait');
      ficheSaine(f);
      await choisirValeur(f, 'autre');
      const autre = champ(f, 'Autre valeur');
      attend(autre && autre.getBoundingClientRect().height > 0, 'pas de champ « Autre valeur »');
      saisir(f, autre, 'Valeur fictive que personne ne lit');
      await pause(50);
      attend(!principal(f).disabled, '« Enregistrer » inactif');
      attend(tous(f, '.fiche .outils-note').some((n) => !n.hidden && n.getBoundingClientRect().height > 0), 'pas de note « valeur inconnue »');
      ficheSaine(f);
    }],
    ['O12. « Corriger la réponse » : dialogue complet', TROIS, ['dialogueComplet'], async (f) => {
      await lancerLaPartie(f);
      await ouvrirLesOutils(f);
      await outil(f, 'Corriger la réponse');
      await choisirValeur(f, 'autre');
      saisir(f, champ(f, 'Autre valeur'), 'Valeur fictive que personne ne lit');
      await pause(50);
      principal(f).click();
      await jusqua(() => dialogue(f), 'dialogue');
      await pause(500);
      const texte = dialogue(f).querySelector('.dialogue-texte').textContent;
      for (const attendu of ['Cette correction touche', 'montre', 'relire', 'plus posée', 'fermera']) attend(texte.includes(attendu), `« ${attendu} » manque : ${texte}`);
      dansLeCadre(f, dialogue(f), ...dialogue(f).querySelectorAll('*:not(.dialogue-titre-enveloppe, .dialogue-titre)'));
      const r = dialogue(f).getBoundingClientRect();
      attend(r.top >= 0 && r.bottom <= f.h, `dialogue de ${Math.round(r.top)} à ${Math.round(r.bottom)} pour ${f.h}`);
      attend(f.j.demandes.length === 0, 'demande partie avant l’accord');
    }],
    ['O13. ligne « validée », envoi en cours, échec', TROIS, ['aValider'], async (f) => {
      await ouvrirValider(f);
      // Ouvert pendant le jeu : une seule question vue. La partie jouée en donne trois.
      await fermerLaFiche(f);
      await jouerLeNiveau(f);
      await ouvrirLesOutils(f);
      await outil(f, 'Valider');
      await appuyerValider(f);
      await jusqua(() => $(f, '.fiche .outils-confirmation').textContent !== '', 'ligne « validée »');
      ficheSaine(f);
      f.c.serveur.reponse = 'attente';
      await appuyerValider(f);
      await appuyerValider(f);
      attend(principal(f).textContent === 'Enregistrement…' && principal(f).disabled, 'pas d’état « en cours »');
      ficheSaine(f);
      f.c.liberer('reseau');
      await jusqua(() => $(f, '.fiche .encadre-erreur:not([hidden])'), 'encadré d’erreur');
      attend(!principal(f).disabled, 'bouton resté inactif');
      await pause(300);
      ficheSaine(f);
    }],
    ['O14. toute la partie validée à la suite', UNE, ['aValider'], async (f) => {
      await lancerLaPartie(f);
      await jouerLeNiveau(f);
      await ouvrirLesOutils(f);
      await outil(f, 'Valider');
      const vues = [];
      for (let i = 0; i < 3; i += 1) {
        await jusqua(() => $(f, '.fiche .outils-principal') && !vues.includes(entete(f).slice(0, 8)), 'écran suivant');
        attend(corps(f).scrollTop === 0, `écran ${i + 1} pas en haut`);
        vues.push(entete(f).slice(0, 8));
        corps(f).scrollTop = corps(f).scrollHeight;
        await appuyerValider(f);
      }
      await jusqua(() => !$(f, '.fiche'), 'fiche fermée');
      attend($(f, '.annonce')?.textContent === 'Plus rien à valider', $(f, '.annonce')?.textContent);
      attend(f.j.demandes.length === 3 && new Set(f.j.demandes.map((x) => x.corps.question)).size === 3, JSON.stringify(f.j.demandes.map((x) => x.corps.question)));
    }],
    ['O15. serveur lent : suivante tout de suite, une demande à la fois, échec', UNE, ['aValider'], async (f) => {
      await lancerLaPartie(f);
      await jouerLeNiveau(f);
      await ouvrirLesOutils(f);
      await outil(f, 'Valider');
      f.c.serveur.reponse = 'attente';
      const premiere = entete(f).slice(0, 8);
      await appuyerValider(f);
      const deuxieme = entete(f).slice(0, 8);
      attend(deuxieme !== premiere, 'la suivante n’est pas là');
      await appuyerValider(f);
      await appuyerValider(f);
      attend(f.j.demandes.length === 1, `${f.j.demandes.length} demandes en même temps`);
      f.c.liberer('ok');
      await jusqua(() => f.j.demandes.length === 2, 'appui retenu envoyé');
      attend(f.j.demandes[1].corps.question === deuxieme, 'mauvaise question envoyée');
      f.c.liberer('reseau');
      await jusqua(() => $(f, '.fiche .encadre-erreur:not([hidden])'), 'encadré d’erreur');
      attend($(f, '.fiche .encadre-erreur').textContent.includes(deuxieme), $(f, '.fiche .encadre-erreur').textContent);
      attend(f.j.demandes.length === 2, 'un appui oublié est parti');
      await fermerLaFiche(f);
      await ouvrirLesOutils(f);
      choisir(f, deuxieme);
      await pause(100);
      attend(boutonOutil(f, 'Valider'), 'la question n’est plus à valider');
      choisir(f, premiere);
      await pause(100);
      attend(!boutonOutil(f, 'Valider'), 'la question validée reste à valider');
    }],
    ['O16. tri à huit faits : le bouton s’atteint en faisant défiler', UNE, ['tri8'], async (f) => {
      await ouvrirValider(f);
      attend(corps(f).scrollTop === 0 && !boutonDans(f, principal(f)), 'bouton visible dès l’ouverture');
      corps(f).scrollTop = corps(f).scrollHeight;
      await pause(200);
      attend(boutonDans(f, principal(f)), 'bouton hors d’atteinte');
      attend($(f, '.fiche') && getComputedStyle(principal(f)).position !== 'sticky', 'fiche fermée ou bouton collé');
    }],
    ['O17. valeur corrigée, « Rejouer » : nouvelle réponse, bannière à jour', UNE, ['deux'], async (f) => {
      await lancerLaPartie(f);
      await jusqua(() => etatDeBanniere(f) !== '', 'état de la question');
      await ouvrirLesOutils(f);
      await outil(f, 'Corriger la réponse');
      await choisirValeur(f, 'v:Valeur A3');
      principal(f).click();
      await accepter(f);
      await jusqua(() => passer(f), 'écran « Valider » à la suite de la correction');
      attend(entete(f).startsWith('Q-000001'), entete(f));
      await fermerLaFiche(f);
      attend(etatDeBanniere(f).includes('non servie'), etatDeBanniere(f));
      await jouerLeNiveau(f);
      $(f, '.fin-rejouer').click();
      for (let i = 0; i < 3; i += 1) {
        await jusqua(() => jouable(f) && vue(f) !== f.repondue, 'carte', 8000);
        await pause(250);
        if (!enonce(f).includes('Énoncé fictif 1')) { await repondre(f, true); continue; }
        // La réponse de cette carte est passée à droite.
        const v = vue(f);
        const avant = f.j.reponses.length;
        v.querySelector('.direction[data-sens="droite"]').click();
        await jusqua(() => f.j.reponses.length > avant, 'réponse à droite');
        await pause(300);
        attend(!$(f, '.bandeau-faux'), 'ancienne réponse encore attendue');
        return;
      }
      throw new Error('carte corrigée non rejouée');
    }],
    ['O18. « Quitter » pendant une validation', UNE, ['aValider'], async (f) => {
      await lancerLaPartie(f);
      const avant = await magasins(f);
      attend(avant.noms.length > 0, 'aucun magasin lu');
      await ouvrirLesOutils(f);
      await outil(f, 'Valider');
      f.c.serveur.reponse = 'attente';
      await appuyerValider(f);
      $(f, '.banniere-test-quitter').click();
      await pause(900);
      f.c.liberer('ok');
      await pause(300);
      attend(!f.c.modeActif(), 'mode test encore actif');
      for (const s of ['.fiche', '.fiche-voile', '.dialogue', '.banniere-test', '.ecran-de-jeu', '.ecran-enfant']) attend(!$(f, s), `${s} reste`);
      const apres = await magasins(f);
      attend(apres.contenu === avant.contenu, 'un magasin a changé');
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
    for (const [nom, tailles, etats, controler] of CONTROLES) {
      if (filtre && !nom.startsWith(`${filtre}.`)) continue;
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
