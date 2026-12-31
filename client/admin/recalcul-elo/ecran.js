// Écran « Recalcul de l'ELO » de l'espace Admin : lit l'état, puis appelle le serveur tranche après tranche (lot-403.md § 6.9). Rien n'est gardé sur le téléphone.
import { creerIcone } from '../../design/icones.js';
import {
  DELAI_DES_ACTIONS_DE_RECALCUL_MS, peutLancer, RAPPELS_MAX_DU_RECALCUL, TEXTES_DU_RECALCUL as T, texteDAvancement, texteDErreurDeRecalcul,
  texteDeFin, texteDeLaNote, texteDesDefauts, texteDuDernierRecalcul,
} from './modele.js';

// Même taille que la croix de l'écran de jeu.
const TAILLE_ICONE_FERMER = 18;

function element(nom, classe, texte) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}

function bouton(classe, texte, surAppui) {
  const b = element('button', classe, texte);
  b.type = 'button';
  b.addEventListener('click', surAppui);
  return b;
}

const paragraphe = (texte) => element('p', 'export-texte', texte);

function statut(texte) {
  const p = paragraphe(texte);
  p.setAttribute('role', 'status');
  return p;
}

function encadreDErreur(texte) {
  const encadre = element('p', 'encadre-erreur', texte);
  encadre.setAttribute('role', 'alert');
  return encadre;
}

// Rend { racine, abandonner } ; après abandonner(), la boucle s'arrête et une réponse attendue est ignorée : le serveur garde l'état.
export function creerEcranDuRecalcul({ appelerServeur, ouvrirDialogue, surFermer }) {
  let abandonne = false;

  // Mise en page de l'écran « Résultats des tests » (classes `export`).
  const racine = element('div', 'export');
  const barre = element('div', 'ecran-admin-barre');
  const fermer = bouton('bouton-icone', undefined, () => surFermer());
  fermer.setAttribute('aria-label', T.fermer);
  fermer.append(creerIcone('fermer', TAILLE_ICONE_FERMER));
  barre.append(fermer);
  const colonne = element('div', 'colonne-de-lecture ecran-admin');
  const zone = element('div', 'export-etat');
  colonne.append(element('h1', 'export-titre', T.titre), paragraphe(T.explication), zone);
  racine.append(barre, colonne);

  const montrer = (...elements) => zone.replaceChildren(...elements.filter(Boolean));

  // Rend la réponse, ou { ok: false, erreur } quand l'appel n'a pas abouti.
  async function appeler(action, corps, options) {
    try {
      return await appelerServeur(action, corps, options);
    } catch (erreur) {
      return { ok: false, erreur: erreur?.code };
    }
  }

  function montrerLEtat(etat, fin) {
    const defauts = texteDesDefauts(etat.reglages);
    const note = texteDeLaNote(etat.aRecalculer);
    const enCours = etat.etat === 'en_cours';
    const action = enCours
      ? bouton('bouton-principal', T.boutonReprendre, () => avancer('continuer'))
      : bouton('bouton-principal', T.boutonLancer, () => ouvrirDialogue({
        titre: T.titre, texte: T.confirmation, action: { libelle: T.confirmer, surAppui: () => avancer('lancer') },
      }));
    action.disabled = !enCours && !peutLancer(etat);
    montrer(
      fin === null ? null : statut(fin),
      defauts === '' ? null : encadreDErreur(defauts),
      note === '' ? null : paragraphe(note),
      paragraphe(texteDuDernierRecalcul(etat.dernier)),
      enCours ? paragraphe(T.enCours) : null,
      action,
    );
    if (fin !== null) action.focus();
  }

  async function lireLEtat(fin = null) {
    if (fin === null) montrer(statut(T.ouverture));
    const reponse = await appeler('eloRecalculEtat', {});
    if (abandonne) return;
    if (reponse.ok === true) {
      montrerLEtat(reponse, fin);
      return;
    }
    // Le recalcul fini reste annoncé même si la relecture échoue.
    montrer(
      fin === null ? null : statut(fin),
      encadreDErreur(reponse.erreur === 'droit_refuse' ? texteDErreurDeRecalcul('droit_refuse') : T.ouvertureEnEchec),
      reponse.erreur === 'droit_refuse' ? null : bouton('bouton-secondaire', T.boutonReessayer, () => lireLEtat()),
    );
  }

  function montrerLErreur(code, defauts) {
    const reprendre = code === 'droit_refuse' ? null : bouton('bouton-secondaire', T.boutonReprendre, () => avancer('continuer'));
    montrer(encadreDErreur(texteDErreurDeRecalcul(code, defauts)), reprendre);
    reprendre?.focus();
  }

  async function avancer(premierOrdre) {
    const texte = statut(T.demarrage);
    montrer(texte);
    let ordre = premierOrdre;
    for (let appels = 0; appels < RAPPELS_MAX_DU_RECALCUL; appels += 1) {
      const reponse = await appeler('eloRecalculTranche', { ordre }, { delaiMaxMs: DELAI_DES_ACTIONS_DE_RECALCUL_MS });
      if (abandonne) return;
      if (reponse.ok !== true) {
        // Rien à reprendre : le lancement n'était pas arrivé, ou la fin s'était perdue en route. L'état du serveur le dit.
        if (reponse.erreur === 'recalcul_non_lance') lireLEtat();
        else montrerLErreur(reponse.erreur, reponse.defauts);
        return;
      }
      if (reponse.termine) {
        lireLEtat(texteDeFin(reponse.resume));
        return;
      }
      texte.textContent = texteDAvancement(reponse.avancement);
      ordre = 'continuer';
    }
    montrerLErreur('interrompu');
  }

  lireLEtat();
  return { racine, abandonner: () => { abandonne = true; } };
}
