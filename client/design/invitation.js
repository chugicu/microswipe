// Carte d'invitation à installer l'appli (design system § 9.13 ; spec du lot 106 § 6.12) : utilisée par Profil, puis par l'écran de fin (lot 207).
import { TEXTES_INSTALLATION } from '../coquille/regles.js';
import { creerIcone } from './icones.js';

export const TEXTES_ETAPES_IPHONE = Object.freeze({
  partager: 'Partager',
  ecranDAccueil: "Sur l'écran d'accueil",
});

export function contenuDeLInvitation(moyen) {
  const commun = { titre: TEXTES_INSTALLATION.titre, texte: TEXTES_INSTALLATION.texte };
  if (moyen === 'bouton') {
    return Object.freeze({ ...commun, bouton: TEXTES_INSTALLATION.boutonInstaller, etapes: null, consignes: null, plusTard: TEXTES_INSTALLATION.boutonPlusTard });
  }
  if (moyen === 'consignes') {
    return Object.freeze({
      ...commun,
      bouton: null,
      etapes: Object.freeze([TEXTES_ETAPES_IPHONE.partager, TEXTES_ETAPES_IPHONE.ecranDAccueil]),
      consignes: TEXTES_INSTALLATION.consignesIphone,
      plusTard: TEXTES_INSTALLATION.boutonPlusTard,
    });
  }
  const e = new Error('invitation_sans_moyen');
  e.code = 'invitation_sans_moyen';
  throw e;
}

// Icônes des étiquettes : 16 px (design system § 9.13).
const TAILLE_ICONE_ETIQUETTE = 16;
let compteur = 0;

export function creerCarteInvitation({ moyen, surInstaller, surPlusTard }) {
  const contenu = contenuDeLInvitation(moyen);
  const identifiant = `invitation-${++compteur}`;
  const carte = document.createElement('section');
  carte.className = 'carte-invitation paillasse-claire';
  carte.setAttribute('aria-labelledby', `${identifiant}-titre`);

  const titre = document.createElement('h2');
  titre.id = `${identifiant}-titre`;
  titre.className = 'carte-invitation-titre';
  titre.tabIndex = -1;
  titre.textContent = contenu.titre;
  const texte = document.createElement('p');
  texte.className = 'carte-invitation-texte';
  texte.textContent = contenu.texte;
  carte.append(titre, texte);

  if (contenu.bouton) {
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'bouton-principal carte-invitation-bouton';
    bouton.textContent = contenu.bouton;
    bouton.addEventListener('click', () => surInstaller());
    carte.append(bouton);
  } else {
    // Les deux étiquettes miment l'interface de l'iPhone : décoratives, le texte dessous dit la même chose.
    const etapes = document.createElement('div');
    etapes.className = 'carte-invitation-etapes';
    etapes.setAttribute('aria-hidden', 'true');
    const icones = ['partager', 'ajouter'];
    contenu.etapes.forEach((libelle, i) => {
      if (i > 0) {
        const fleche = creerIcone('fleche', TAILLE_ICONE_ETIQUETTE);
        fleche.classList.add('carte-invitation-fleche');
        etapes.append(fleche);
      }
      const etiquette = document.createElement('span');
      etiquette.className = 'etiquette-encre';
      etiquette.append(creerIcone(icones[i], TAILLE_ICONE_ETIQUETTE), document.createTextNode(libelle));
      etapes.append(etiquette);
    });
    const consignes = document.createElement('p');
    consignes.className = 'carte-invitation-consignes';
    consignes.textContent = contenu.consignes;
    carte.append(etapes, consignes);
  }

  const plusTard = document.createElement('button');
  plusTard.type = 'button';
  plusTard.className = 'lien-action carte-invitation-plus-tard';
  plusTard.textContent = contenu.plusTard;
  plusTard.addEventListener('click', () => surPlusTard());
  carte.append(plusTard);
  return carte;
}
