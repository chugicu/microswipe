// Bloc « Sauvegardes » de l'écran Admin : état lu à chaque ouverture, alerte, rappel du téléchargement mensuel (lot-317.md § 6.10).
import { modeleDuBloc, TEXTES_DES_SAUVEGARDES as T } from './regles.js';

function element(balise, classe, texte) {
  const e = document.createElement(balise);
  e.className = classe;
  if (texte) e.textContent = texte;
  return e;
}

// Rend une section, cachée jusqu'à la réponse du serveur.
export function creerBlocDesSauvegardes({ appelerServeur, ouvrirDialogue, annoncer }) {
  const section = element('section', 'sauvegardes');
  section.hidden = true;

  function noter(rappel, bouton) {
    bouton.disabled = true;
    Promise.resolve()
      .then(() => appelerServeur('noterTelechargement', {}))
      .catch(() => null)
      .then((reponse) => {
        if (reponse?.ok === true) {
          rappel.remove();
          annoncer(T.note);
        } else {
          bouton.disabled = false;
          annoncer(T.echec);
        }
      });
  }

  function creerRappel(texte) {
    const rappel = element('div', 'sauvegardes-rappel');
    const bouton = element('button', 'bouton-secondaire', T.boutonFait);
    bouton.type = 'button';
    bouton.addEventListener('click', () => {
      if (bouton.disabled) return;
      ouvrirDialogue({ titre: T.titreDialogue, texte: T.texteDialogue, action: { libelle: T.confirmer, surAppui: () => noter(rappel, bouton) } });
    });
    rappel.append(element('p', 'sauvegardes-texte', texte), bouton);
    return rappel;
  }

  Promise.resolve()
    .then(() => appelerServeur('etatDesSauvegardes', {}))
    .catch(() => null)
    .then((reponse) => {
      const { etat, alerte, rappel } = modeleDuBloc(reponse);
      section.append(element('h2', 'sauvegardes-titre', T.titre), element('p', 'sauvegardes-texte', etat));
      if (alerte) {
        const encadre = element('p', 'encadre-erreur', alerte);
        encadre.setAttribute('role', 'alert');
        section.append(encadre);
      }
      if (rappel) section.append(creerRappel(rappel));
      section.hidden = false;
    });

  return section;
}
