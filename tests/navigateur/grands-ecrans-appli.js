// Page de vérification du lot 109 : monte l'appli comme index.html, avec des mesures d'écran simulées pour l'orientation ; expose ses contrôles à la page qui l'encadre (window.controles).
import { installerMatieres } from '../../client/design/matieres.js';
import { afficherLaNavigation } from '../../client/navigation/demarrage.js';
import { ouvrirOnglet, ouvrirEcranEnfant } from '../../client/navigation/routeur.js';
import { demarrerOrientation, evenements as evenementsOrientation } from '../../client/coquille/orientation.js';
import { ouvrirFiche } from '../../client/design/fiche.js';
import { ouvrirDialogue } from '../../client/design/dialogue.js';

installerMatieres();

const mesures = { largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'portrait-primary', largeurFenetre: 390, hauteurFenetre: 844 };
let notifier = () => {};
demarrerOrientation({ lireMesures: () => ({ ...mesures }), ecouter: (fn) => { notifier = fn; } });

afficherLaNavigation(document.getElementById('appli'), {
  etatDeLInstallation: () => ({ installee: false, moyen: 'bouton' }),
  lancerInstallationNative: async () => 'refusee',
  evenementsDInstallation: new EventTarget(),
  accueilTermine: Promise.resolve(),
});

const evenementsRecus = [];
evenementsOrientation.addEventListener('orientation-change', (e) => evenementsRecus.push(e.detail.bloquee));

const contenu = (texte) => { const p = document.createElement('p'); p.textContent = texte; return p; };

// Le Retour sans geste de l'utilisateur : Chrome ignore alors history.back() dans un cadre ; on rejoue l'événement que la pile écoute.
const retour = () => window.dispatchEvent(new PopStateEvent('popstate', { state: null }));

window.controles = {
  retour,
  evenementsRecus,
  ouvrirOnglet,
  ouvrirFiche: () => ouvrirFiche({ libelle: 'Fiche d’essai', contenu: contenu('Contenu fictif de la fiche.') }),
  ouvrirDialogue: () => ouvrirDialogue({ titre: 'Titre d’essai', texte: 'Texte d’essai.', action: { libelle: 'Confirmer', surAppui() {} } }),
  ouvrirEcranEnfant: () => ouvrirEcranEnfant({ libelle: 'Écran enfant d’essai', contenu: contenu('Contenu fictif.') }),
  telephonePortrait() { Object.assign(mesures, { largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'portrait-primary' }); notifier(); },
  telephonePaysage() { Object.assign(mesures, { largeurEcran: 390, hauteurEcran: 844, typeOrientation: 'landscape-primary' }); notifier(); },
  tabletteGrandPaysage() { Object.assign(mesures, { largeurEcran: 1180, hauteurEcran: 820, typeOrientation: 'landscape-primary' }); notifier(); },
};
