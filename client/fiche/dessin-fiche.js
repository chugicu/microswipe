// Dessin des fiches de niveau et de boss à partir du modèle (lot 203 § 6.7) : aucune règle ici, seulement ce que dit le modèle.
import { creerObjet } from '../design/objets.js';
import { creerEtoile, creerTrio } from '../design/etoiles.js';
import { creerIcone } from '../design/icones.js';
import { creerMedaillon } from '../design/medaillon.js';
import { creerScotch } from '../design/scotch.js';
import { creerTampon } from '../design/tampon.js';
import { poserMilieu } from '../design/milieux.js';
import { lireJeton } from '../design/mouvement.js';
import { gesteMimeDe } from './gestes-mimes.js';
import { TEXTES_DE_LA_FICHE as T } from './regles-fiche.js';

export const ETOILES_MAX_EN_RANGEE = 15;

function noeud(nom, classe, parent, texte) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (parent) parent.append(e);
  if (texte !== undefined) e.textContent = texte;
  return e;
}

function bandeau(modele, rappels) {
  const b = noeud('div', `fiche-bandeau gelose${modele.sombre ? ' fiche-bandeau-boss' : ''}`);
  b.dataset.poignee = '';
  poserMilieu(b, modele.milieu);
  noeud('span', 'fiche-reflet', b);
  if (modele.sombre) {
    noeud('span', 'fiche-assombri', b);
    noeud('span', 'fiche-lueur', b);
  }
  noeud('span', 'fiche-poignee', b).setAttribute('aria-hidden', 'true');
  const scotch = creerScotch({ texte: modele.scotch, angle: parseFloat(lireJeton('--angle-scotch-fiche')) });
  scotch.classList.add('fiche-scotch');
  b.append(scotch);
  const fermer = noeud('button', `bouton-icone ${modele.sombre ? 'sur-encre' : 'sur-gelose'} fiche-fermer`, b);
  fermer.type = 'button';
  fermer.setAttribute('aria-label', T.fermer);
  fermer.append(creerIcone('fermer', 18));
  fermer.addEventListener('click', () => rappels.fermer());
  return b;
}

function etiquetteDeMecanique(regle) {
  return noeud('span', 'fiche-etiquette-mecanique', null, regle.etiquette);
}

function blocRegle(regle) {
  const bloc = noeud('div', 'fiche-regle');
  bloc.append(etiquetteDeMecanique(regle));
  const fabrique = gesteMimeDe(regle.mecanique);
  let geste = null;
  if (fabrique) {
    geste = fabrique();
    bloc.append(geste.element);
  }
  if (regle.consigne !== '') noeud('p', 'fiche-consigne', bloc, regle.consigne);
  return { bloc, geste };
}

function rangeeDEtoilesDeCondition({ gagnees, requises }) {
  const rangee = noeud('span', 'condition-etoiles');
  rangee.setAttribute('aria-hidden', 'true');
  if (requises === 0) return null;
  if (requises > ETOILES_MAX_EN_RANGEE) {
    rangee.classList.add('condition-etoiles-une');
    rangee.append(creerEtoile({ pleine: true, taille: 12, sombre: true }));
    return rangee;
  }
  for (let i = 0; i < requises; i += 1) rangee.append(creerEtoile({ pleine: i < gagnees, taille: 12, sombre: true }));
  return rangee;
}

function listeDeConditions(conditions) {
  const liste = noeud('ul', 'conditions');
  for (const c of conditions) {
    const ligne = noeud('li', 'condition', liste);
    ligne.dataset.cle = c.cle;
    ligne.dataset.remplie = c.remplie ? 'oui' : 'non';
    const pastille = noeud('span', 'condition-pastille', ligne);
    pastille.setAttribute('aria-hidden', 'true');
    if (c.remplie) pastille.append(creerIcone('coche', 14, 2.4));
    const corps = noeud('span', 'condition-corps', ligne);
    const rangee = c.etoiles ? rangeeDEtoilesDeCondition(c.etoiles) : null;
    const texte = noeud('span', 'condition-texte', null, c.texte);
    texte.setAttribute('aria-hidden', 'true');
    const lu = noeud('span', 'fiche-cache', null, c.libelle);
    // Plus de 15 étoiles requises : une seule étoile devant le texte ; sinon la rangée passe sous le texte.
    if (rangee && rangee.classList.contains('condition-etoiles-une')) corps.append(rangee, texte, lu);
    else corps.append(texte, lu, ...(rangee ? [rangee] : []));
  }
  return liste;
}

function meilleurScore(score) {
  const groupe = noeud('div', 'boss-score');
  noeud('span', 'boss-legende', groupe, T.meilleurScore).setAttribute('aria-hidden', 'true');
  const barre = noeud('div', 'barre-score', groupe);
  barre.setAttribute('role', 'img');
  barre.setAttribute('aria-label', score.libelle);
  const plein = noeud('span', 'barre-score-plein', barre);
  plein.style.transform = `scaleX(${Math.min(100, Math.max(0, score.pourcentage)) / 100})`;
  const seuil = noeud('span', 'barre-score-seuil', barre);
  seuil.style.left = `${score.seuil}%`;
  return groupe;
}

function enjeu(e) {
  const groupe = noeud('div', 'boss-enjeu');
  groupe.setAttribute('role', 'group');
  groupe.setAttribute('aria-label', e.libelle);
  const colonne = (chiffre, legende, accent) => {
    const c = noeud('div', 'boss-enjeu-colonne', groupe);
    const n = noeud('span', `boss-chiffre chiffres${accent ? ' boss-chiffre-accent' : ''}`, c, chiffre);
    n.setAttribute('aria-hidden', 'true');
    noeud('span', 'boss-legende', c, legende).setAttribute('aria-hidden', 'true');
  };
  colonne(e.questions, T.enjeuQuestions, false);
  colonne(e.seuil, T.enjeuSeuil, true);
  return groupe;
}

function objetDeLaFiche(modele) {
  const o = noeud('span', 'fiche-objet');
  o.setAttribute('aria-hidden', 'true');
  o.append(creerObjet(modele.objet));
  return o;
}

// rappels : { fermer, jouer, nuance ({ libelle, ouvrir } ou null, lot 211), fichesEspeces (fonction ou null), complement (fonction → nœud ou null) }.
// → { contenu, centre, geste, jouerApparition } ; `centre` est l'élément que vise la continuité.
export function creerContenuDeFiche(modele, rappels) {
  const contenu = noeud('div', `fiche-contenu ${modele.sombre ? 'fiche-contenu-boss' : 'fiche-contenu-niveau'}`);
  contenu.dataset.type = modele.type;
  contenu.append(bandeau(modele, rappels));

  const colonne = noeud('div', 'colonne-de-lecture fiche-colonne', contenu);
  const medaillon = creerMedaillon({ cas: modele.medaillon.cas, milieu: modele.milieu, aspect: modele.medaillon.aspect ?? undefined });
  const zone = noeud('div', 'fiche-zone-medaillon', colonne);
  zone.append(medaillon.element);
  if (modele.tampon) zone.append(creerTampon());

  if (modele.sombre) noeud('p', 'fiche-surtitre', colonne, T.surtitreBoss).setAttribute('aria-hidden', 'true');
  if (modele.titre !== '') noeud('h2', 'fiche-titre', colonne, modele.titre);
  else if (modele.sombre) noeud('h2', 'fiche-titre fiche-cache', colonne, modele.libelle);

  let geste = null;
  if (!modele.sombre) {
    if (modele.mention === 'simplifiee') noeud('p', 'fiche-mention fiche-mention-simplifiee', colonne, T.mentionSimplifiee);
    const trio = creerTrio({ nombre: modele.trio.nombre, pourcentages: modele.trio.pourcentages ?? undefined, variante: 'fiche', libelle: modele.trio.libelle });
    noeud('div', 'fiche-trio', colonne).append(trio);
    const regle = blocRegle(modele.regle);
    geste = regle.geste;
    colonne.append(regle.bloc);
    noeud('p', 'fiche-reperes', colonne, modele.reperes.join(' · '));
  } else {
    const boss = modele.boss;
    if (boss.cas === 'ouvert') {
      colonne.append(enjeu(boss.enjeu));
      if (boss.score) colonne.append(meilleurScore(boss.score));
    } else if (boss.cas === 'verrouille') {
      const cadre = noeud('div', 'conditions-cadre', colonne);
      cadre.append(listeDeConditions(boss.conditions));
      if (boss.phrase) noeud('p', 'boss-phrase', colonne, boss.phrase);
      if (boss.score) colonne.append(meilleurScore(boss.score));
    } else {
      noeud('p', 'boss-phrase', colonne, boss.phrase);
    }
  }

  const complement = typeof rappels.complement === 'function' ? rappels.complement() : null;
  if (complement) {
    const place = noeud('div', 'fiche-complement', colonne);
    place.append(complement);
  }

  const bouton = modele.sombre ? modele.boss.bouton : modele.bouton;
  if (bouton) {
    const b = noeud('button', bouton.variante === 'boss' ? 'bouton-boss fiche-jouer' : 'bouton-principal fiche-jouer', colonne, bouton.texte);
    b.type = 'button';
    b.addEventListener('click', () => rappels.jouer());
  }
  // 9 bis (lot 211) : « Revoir la nuance », avant le lien des fiches espèces ; jamais sur la fiche du boss.
  if (!modele.sombre && rappels.nuance && typeof rappels.nuance.ouvrir === 'function') {
    const lien = noeud('button', 'lien-action fiche-lien fiche-lien-nuance', colonne, rappels.nuance.libelle);
    lien.type = 'button';
    lien.addEventListener('click', () => rappels.nuance.ouvrir());
  }
  if (!modele.sombre && typeof rappels.fichesEspeces === 'function') {
    const lien = noeud('button', 'lien-action fiche-lien', colonne, T.fichesEspeces);
    lien.type = 'button';
    lien.addEventListener('click', () => rappels.fichesEspeces());
  }
  contenu.append(objetDeLaFiche(modele));
  return { contenu, centre: medaillon.centre, geste, jouerApparition: medaillon.jouerApparition };
}
