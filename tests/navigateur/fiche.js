// Page de vérification du lot 203 (contrôles 15 à 25) : la carte et la fiche dans cinq cadres, sur les états fictifs de fiche-etats.js.
// Sans paramètre : la page de contrôle. Avec ?cadre=<état> : la carte seule avec sa fiche, comme dans l'appli.
import { ETATS_DE_FICHE, sourceDEssaiDeFiche } from './fiche-etats.js';

const params = new URLSearchParams(location.search);

if (params.has('cadre')) {
  document.body.classList.add('cadre');
  if (params.get('reduit') === '1') {
    // Mouvement réduit émulé : seule la requête prefers-reduced-motion répond « oui ».
    const natif = window.matchMedia.bind(window);
    window.matchMedia = (q) => (q.includes('prefers-reduced-motion') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : natif(q));
  }
  const { installerMatieres } = await import('../../client/design/matieres.js');
  const { creerCarte } = await import('../../client/carte/carte.js');
  const { definirSourceDeLaCarte, lireLaSource } = await import('../../client/carte/source.js');
  const fiche = await import('../../client/fiche/fiche-du-niveau.js');
  const { pileDeRetour } = await import('../../client/design/retour.js');
  const { gesteMimeDe } = await import('../../client/fiche/gestes-mimes.js');
  installerMatieres();
  const ecran = document.createElement('div');
  ecran.className = 'ecran-onglet ecran-carte';
  document.getElementById('appli').append(ecran);
  const journal = { lancements: [], erreurs: [] };
  window.addEventListener('error', (e) => journal.erreurs.push(String(e.message)));
  definirSourceDeLaCarte(sourceDEssaiDeFiche(params.get('cadre')));
  fiche.demarrerFiche();
  if (params.get('lancement') === 'essai') fiche.definirLancementDuNiveau((a) => { journal.lancements.push(a); fiche.fermerLaFiche(); });
  const carte = creerCarte(ecran, { basculerBarres() {}, definirTitreDeLaCarte() {}, definirTotalEtoiles() {}, evenementsDesBarres: new EventTarget(), barresVisibles: () => false });
  window.controles = { carte, journal, fiche, pileDeRetour, gesteMimeDe, lireLaSource };
} else {
  document.body.classList.add('controle');
  const TAILLES = [[390, 844], [600, 960], [768, 1024], [1180, 820], [320, 640]];
  const ECHELLE = 0.3;
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const select = document.getElementById('etat');
  for (const [cle, e] of Object.entries(ETATS_DE_FICHE)) select.append(new Option(e.libelle, cle));
  select.value = 'en-cours';
  const pageDeControles = import('./fiche-controles.js');

  async function charger(etat, [l, h], { reduit = false, essai = false } = {}) {
    const fig = document.createElement('figure');
    fig.innerHTML = `<figcaption>${etat} ${l} × ${h}${reduit ? ' (réduit)' : ''}</figcaption><div class="vitrine"><iframe></iframe></div>`;
    const cadre = fig.querySelector('iframe');
    cadre.style.width = `${l}px`; cadre.style.height = `${h}px`; cadre.style.transform = `scale(${ECHELLE})`;
    const vitrine = fig.querySelector('.vitrine');
    vitrine.style.width = `${l * ECHELLE}px`; vitrine.style.height = `${h * ECHELLE}px`;
    document.getElementById('cadres').append(fig);
    await new Promise((r) => { cadre.addEventListener('load', r, { once: true }); cadre.src = `fiche.html?cadre=${etat}${reduit ? '&reduit=1' : ''}${essai ? '&lancement=essai' : ''}`; });
    for (let i = 0; i < 100 && !cadre.contentWindow.controles; i += 1) await pause(50);
    fig.scrollIntoView({ block: 'center' });
    await pause(300);
    const w = cadre.contentWindow;
    return { cadre, fig, w, d: w.document, l, h, c: w.controles, supprimer: () => fig.remove() };
  }

  const resultats = document.getElementById('resultats');
  const resume = document.getElementById('resume');
  // ?seulement=24 (lot 216) : ces contrôles seuls (numéros séparés par des virgules) ; &taille=390x844 : ce cadre seul.
  const seulement = params.has('seulement') ? new Set(params.get('seulement').split(',')) : null;
  const tailles = params.has('taille') ? [params.get('taille').split('x').map(Number)] : TAILLES;
  document.getElementById('lancer').addEventListener('click', async () => {
    delete document.body.dataset.fini;
    resultats.replaceChildren();
    document.getElementById('cadres').replaceChildren();
    const { controler } = await pageDeControles;
    let ok = 0;
    let ko = 0;
    const noter = (nom, reussi, detail = '') => {
      const li = document.createElement('li');
      li.className = reussi ? 'ok' : 'ko';
      li.textContent = `${nom}${detail ? ` : ${detail}` : ''}`;
      resultats.append(li);
      if (reussi) ok += 1; else ko += 1;
      resume.textContent = `${ok} réussis, ${ko} en échec`;
    };
    await controler({ charger, noter, TAILLES: tailles, etat: select.value, reduit: document.getElementById('reduit').checked, pause, seulement });
    document.body.dataset.fini = '1';
  });
  if (seulement) document.getElementById('lancer').click();
}
