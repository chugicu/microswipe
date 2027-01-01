// Écoute de l'appli (lot 713) : traduit les événements du jeu, de la navigation et des écrans en morceaux, mélanges et bruits. N'enregistre rien.
import {
  bruitDeLaCorrection, bruitDuToucher, bruitsDeLaCarte, bruitsDeLaFin, entreeDuBoss, numeroDuMonde, serieApres, situationDuBoss, themeDuBoss, themeDuMonde,
} from './regles.js';

// Un monde traversé en faisant défiler la carte ne lance pas sa musique : il faut s'y arrêter.
const ARRET_SUR_UN_MONDE_MS = 700;
const RETARD_DU_COUP = 0.06;
const RETARD_DE_LA_COLLECTION = 0.1; // après le clic de l'onglet

export function creerEcoute({
  moteur, jeu, navigation, son, lireIndex, lireDurees, mouvementReduit = () => false,
  apres = (fn, ms) => { const id = setTimeout(fn, ms); return () => clearTimeout(id); },
}) {
  let onglet = 'carte';
  let lieu = { numero: null, vue: 'zoom' };
  let partie = null; // { boss, numero, mecanique }
  let serie = 0;
  let annulerLeChangement = () => {};
  const abonnements = [];
  const ecouter = (emetteur, nom, fn) => {
    const recevoir = (evenement) => {
      // Une erreur de son ne doit jamais gêner le jeu.
      try { fn(evenement.detail ?? {}); } catch (erreur) { console.error(erreur); }
    };
    emetteur.addEventListener(nom, recevoir);
    abonnements.push(() => emetteur.removeEventListener(nom, recevoir));
  };

  function themeDuLieu() {
    if (partie?.boss) return themeDuBoss(partie.numero);
    if (onglet === 'collection') return 'collection';
    if (partie) return themeDuMonde(partie.numero ?? lieu.numero);
    return onglet !== 'carte' || lieu.vue === 'pile' ? 'accueil' : themeDuMonde(lieu.numero);
  }
  const situationDuLieu = () => (onglet === 'carte' ? 'carte' : 'menu');
  function rejoindreLeLieu() {
    annulerLeChangement();
    moteur.theme(themeDuLieu());
    moteur.situation(situationDuLieu());
  }

  const ligneDuMonde = (id) => lireIndex()?.mondes?.find((l) => l.ID === id) ?? null;

  // --- Jeu ---
  ecouter(jeu, 'partie-ouverte', ({ niveau: id }) => {
    const niveau = lireIndex()?.niveauxParId?.get(id) ?? null;
    partie = { boss: niveau?.Type === 'boss', numero: numeroDuMonde({ ligne: ligneDuMonde(niveau?.Monde) }), mecanique: niveau?.['Mécanique'] ?? '' };
    serie = 0;
    annulerLeChangement();
    if (partie.boss) moteur.bruit(entreeDuBoss(partie.numero));
    moteur.theme(themeDuLieu());
    moteur.situation(partie.boss ? 'boss' : 'question');
  });
  ecouter(jeu, 'question-affichee', ({ rang, total }) => {
    moteur.situation(partie?.boss ? situationDuBoss({ rang, total }) : 'question');
    moteur.bruit(partie?.mecanique === 'swipe' ? 'carte-arrive' : 'question-suivante');
  });
  ecouter(jeu, 'reponse-appliquee', () => { if (partie?.mecanique === 'swipe') moteur.bruit('glisse'); });
  ecouter(jeu, 'correction', ({ juste }) => {
    serie = serieApres(serie, juste === true);
    if (partie?.boss && !juste) { moteur.bruit('boss-riposte'); return; }
    moteur.bruit(bruitDeLaCorrection({ juste: juste === true, serie }));
    if (partie?.boss) moteur.bruit('boss-coup', { debut: RETARD_DU_COUP });
  });
  ecouter(jeu, 'partie-fermee', ({ raison }) => {
    // Après une partie terminée, l'écran de fin prend la suite ; sinon on revient au lieu d'avant.
    if (raison !== 'terminee') { partie = null; rejoindreLeLieu(); }
  });

  // --- Écrans ---
  ecouter(son, 'fin', ({ boss, reussi, etoiles }) => {
    moteur.situation('fin');
    if (boss) moteur.theme(null);
    for (const { nom, debut } of bruitsDeLaFin({ boss, reussi, etoiles, durees: lireDurees(), reduit: mouvementReduit() })) moteur.bruit(nom, { debut });
    partie = null;
  });
  ecouter(son, 'carte-animee', ({ etapes }) => {
    if (mouvementReduit()) return;
    for (const { nom, debut } of bruitsDeLaCarte(etapes)) moteur.bruit(nom, { debut });
  });
  ecouter(son, 'monde', ({ monde, rang, vue }) => {
    const numero = numeroDuMonde({ ligne: ligneDuMonde(monde), rang });
    const change = numero !== lieu.numero || vue !== lieu.vue;
    lieu = { numero, vue };
    if (!change || partie || onglet !== 'carte') return;
    annulerLeChangement();
    annulerLeChangement = apres(() => { if (!partie && onglet === 'carte') moteur.theme(themeDuLieu()); }, ARRET_SUR_UN_MONDE_MS);
  });
  ecouter(son, 'fiche', ({ ouverte }) => {
    moteur.bruit(ouverte ? 'fiche-ouvre' : 'fiche-ferme');
    if (!partie) moteur.situation(ouverte ? 'fiche' : situationDuLieu());
  });
  ecouter(son, 'dialogue', () => moteur.bruit('dialogue'));
  ecouter(son, 'nuance', () => moteur.bruit('revelation'));

  // --- Navigation ---
  ecouter(navigation, 'onglet-change', ({ id }) => {
    if (id === 'collection' && onglet !== id) moteur.bruit('collection-ouvre', { debut: RETARD_DE_LA_COLLECTION });
    onglet = id;
    if (!partie) rejoindreLeLieu();
  });
  ecouter(navigation, 'carte-visible', () => { partie = null; rejoindreLeLieu(); });
  ecouter(navigation, 'ecran-enfant-change', ({ ouvert }) => {
    // Pré-test et post-test n'émettent rien : leur écran suffit pour alléger la musique.
    if (partie) return;
    if (ouvert) moteur.situation('question');
    else moteur.situation(situationDuLieu());
  });

  return {
    toucher(bouton) {
      const nom = bruitDuToucher({
        classes: [...bouton.classList],
        inactif: bouton.disabled === true || bouton.getAttribute('aria-disabled') === 'true',
        reglageDuSon: (bouton.dataset?.ligne ?? '').startsWith('son.'),
      });
      const coche = bouton.getAttribute('aria-checked') ?? bouton.getAttribute('aria-pressed');
      if (nom === 'toucher' && coche !== null) moteur.bruit(coche === 'true' ? 'choix-coche' : 'choix-decoche');
      else if (nom) moteur.bruit(nom);
    },
    commencer: rejoindreLeLieu,
    arreter: () => { annulerLeChangement(); abonnements.splice(0).forEach((f) => f()); },
  };
}
