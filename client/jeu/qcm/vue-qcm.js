// Vue du QCM (lot-205.md § 6.4) : l'énoncé, 2 à 5 choix empilés sous le pouce, la correction sur les choix.
// Un toucher sur un choix est la réponse ; seules transform et opacity s'animent ; les valeurs viennent des jetons.

import { creerIcone } from '../../design/icones.js';
import { lireDuree, lireLongueur, lireNombre, mouvementReduit } from '../../design/mouvement.js';
import { texte } from '../moteur/lecture.js';
import { TEXTES_DU_JEU } from '../ecran/regles-ecran.js';
import { balisageDeLaCarte } from './dessins-cartes.js';
import { etatsApresCorrection, lireReglagesDuQcm, saisieDuQcm, TEXTES_DU_QCM, tirerLesChoix } from './regles-qcm.js';

const TAILLE_ICONE_CHOIX = 16;

function noeud(nom, classe, parent) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (parent) parent.append(e);
  return e;
}

export function creerVueQcm(contexte) {
  const { question, ligne, niveau, zone, aleatoire, surReponse } = contexte;
  const { choix: nombreDeChoix, aspect } = lireReglagesDuQcm(niveau['Réglages']);
  const cartes = aspect === 'cartes';
  const choix = tirerLesChoix({ question, choix: nombreDeChoix, aleatoire });
  const enonceTexte = texte(ligne['Énoncé']);
  const reduit = () => mouvementReduit();

  const element = noeud('div', `vue-de-jeu vue-qcm${cartes ? ' qcm-aspect-cartes' : ''}`);
  const colonne = noeud('div', 'colonne-de-lecture qcm-colonne', element);

  // Énoncé : repris par l'écran (région lue à chaque nouvelle question) ; défile dans son cadre s'il reste trop long.
  const cadre = noeud('div', 'qcm-enonce', colonne);
  cadre.setAttribute('role', 'group');
  cadre.setAttribute('aria-label', enonceTexte);
  noeud('span', 'qcm-enonce-grain', cadre).setAttribute('aria-hidden', 'true');
  const defilement = noeud('div', 'qcm-enonce-defilement', cadre);
  noeud('p', 'qcm-enonce-texte', defilement).textContent = enonceTexte;

  const groupe = noeud('div', cartes ? 'qcm-choix qcm-cartes' : 'qcm-choix', colonne);
  groupe.dataset.nombre = String(nombreDeChoix);
  groupe.setAttribute('role', 'group');
  groupe.setAttribute('aria-label', TEXTES_DU_QCM.groupeChoix);
  const boutons = choix.map((c, rang) => {
    const bouton = noeud('button', cartes ? 'choix-qcm choix-carte' : 'bouton-secondaire choix-qcm', groupe);
    bouton.type = 'button';
    const place = noeud('span', 'choix-qcm-icone', bouton);
    place.setAttribute('aria-hidden', 'true');
    if (cartes) noeud('span', 'choix-carte-dessin', bouton).innerHTML = balisageDeLaCarte(rang);
    noeud('span', 'choix-qcm-texte', bouton).textContent = c.texte;
    const marque = noeud('span', 'choix-qcm-marque', bouton);
    return { bouton, place, marque };
  });

  let actif = false;
  let repondu = false;
  let detruite = false;
  let rangChoisi = null;
  let tenu = false;
  let appuiAnnule = false;
  const animations = new Set();

  // --- Énoncé long ---

  function ajusterLEnonce() {
    cadre.classList.remove('carte-longue');
    if (defilement.scrollHeight > defilement.clientHeight + 1) cadre.classList.add('carte-longue');
  }
  const observateur = new ResizeObserver(ajusterLEnonce);
  observateur.observe(cadre);
  observateur.observe(colonne);

  // --- Réponse ---

  function choisir(rang) {
    if (!actif || repondu || detruite) return;
    actif = false;
    repondu = true;
    rangChoisi = rang;
    const saisie = saisieDuQcm({ choisi: choix[rang], nombreDeChoix, temps: 0 });
    surReponse({ reponse: saisie.reponse, reponsesProposees: saisie.reponsesProposees });
  }

  boutons.forEach(({ bouton }, rang) => {
    bouton.addEventListener('pointerdown', () => {
      tenu = true;
      appuiAnnule = false;
    });
    bouton.addEventListener('click', () => {
      if (appuiAnnule) {
        appuiAnnule = false;
        return;
      }
      choisir(rang);
    });
  });
  const finDAppui = () => setTimeout(() => {
    tenu = false;
    appuiAnnule = false;
    element.classList.remove('qcm-appui-annule');
  }, 0);
  document.addEventListener('pointerup', finDAppui);
  document.addEventListener('pointercancel', finDAppui);

  // Chiffres 1 à `choix` : le choix de ce rang (la vue active seulement, jamais dans un dialogue).
  const ecran = () => zone.closest('.ecran-enfant') ?? zone;
  function surTouche(evenement) {
    if (!actif || evenement.defaultPrevented || evenement.altKey || evenement.ctrlKey || evenement.metaKey) return;
    if (!/^[1-9]$/.test(evenement.key)) return;
    const rang = Number(evenement.key) - 1;
    if (rang >= boutons.length) return;
    const cible = evenement.target;
    if (!(cible instanceof Node) || !(ecran().contains(cible) || cible === document.body)) return;
    evenement.preventDefault();
    choisir(rang);
  }
  document.addEventListener('keydown', surTouche);

  // --- Correction ---

  function etatDuChoix(entree, etat, marque) {
    entree.bouton.classList.remove('choix-juste', 'choix-faux', 'choix-ecarte');
    entree.place.replaceChildren();
    entree.marque.textContent = '';
    if (!etat) return;
    entree.bouton.classList.add(`choix-${etat}`);
    if (etat === 'ecarte') return;
    const icone = creerIcone(etat === 'juste' ? 'coche' : 'fermer', TAILLE_ICONE_CHOIX);
    icone.setAttribute('aria-hidden', 'true');
    entree.place.append(icone);
    if (!reduit()) animations.add(icone.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lireDuree('--duree-courte'), easing: 'linear' }));
    entree.marque.textContent = marque;
  }

  function secouer(bouton) {
    if (reduit()) return;
    const amplitude = lireLongueur('--amplitude-secousse');
    const allers = Math.max(1, Math.round(lireNombre('--allers-retours-secousse')));
    const images = [{ transform: 'translateX(0)' }];
    for (let i = 0; i < allers; i += 1) images.push({ transform: `translateX(${amplitude}px)` }, { transform: `translateX(${-amplitude}px)` });
    images.push({ transform: 'translateX(0)' });
    animations.add(bouton.animate(images, { duration: lireDuree('--duree-moyenne'), easing: 'linear' }));
  }

  function montrerCorrection({ juste, correction }) {
    void juste;
    void correction;
    if (rangChoisi === null) return;
    const etats = etatsApresCorrection({ choix, rangChoisi });
    etats.forEach((etat, rang) => {
      let marque = '';
      if (rang === rangChoisi) marque = TEXTES_DU_JEU.taReponseMarque;
      else if (etat === 'juste') marque = TEXTES_DU_JEU.bonneReponseMarque;
      etatDuChoix(boutons[rang], etat, marque);
      if (etat === 'ecarte' && !reduit()) {
        // Atténuation en fondu : la classe pose l'opacité finale, l'animation part de 1.
        animations.add(boutons[rang].bouton.animate([{ opacity: 1 }, { opacity: lireNombre('--opacite-choix-ecarte') }], { duration: lireDuree('--duree-courte'), easing: 'linear' }));
      }
    });
    if (etats[rangChoisi] === 'faux') secouer(boutons[rangChoisi].bouton);
  }

  function effacerCorrection() {
    boutons.forEach((entree) => etatDuChoix(entree, null, ''));
    rangChoisi = null;
  }

  // --- Cycle de vie ---

  function activer() {
    if (detruite) return Promise.resolve();
    element.dataset.place = 'active';
    repondu = false;
    groupe.inert = false;
    actif = true;
    ajusterLEnonce();
    return Promise.resolve();
  }

  // Après une réponse, le groupe garde le focus : il n'est rendu inerte que tant que la vue n'a pas servi.
  function desactiver() {
    actif = false;
    if (!repondu) groupe.inert = true;
  }

  // Un appui tenu (téléphone tourné, page cachée) est annulé : rien n'est émis au relâchement.
  function annulerGeste() {
    if (tenu) {
      appuiAnnule = true;
      element.classList.add('qcm-appui-annule');
    }
    if (repondu && rangChoisi !== null && !detruite) {
      // Réponse refusée par l'écran : les choix reviennent à leur repos.
      repondu = false;
      effacerCorrection();
    }
  }

  function detruire() {
    detruite = true;
    actif = false;
    document.removeEventListener('keydown', surTouche);
    document.removeEventListener('pointerup', finDAppui);
    document.removeEventListener('pointercancel', finDAppui);
    observateur.disconnect();
    for (const a of animations) a.cancel();
    animations.clear();
    element.remove();
  }

  desactiver();

  return {
    element,
    activer,
    desactiver,
    montrerCorrection,
    effacerCorrection,
    annulerGeste,
    detruire,
    libelleDeLAttendu: () => question.attendu[0],
  };
}
