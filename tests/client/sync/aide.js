// Aides des tests de la synchronisation : événements fictifs, faux serveur, monde de doublures. Aucun test n'attend réellement.
import { creerSynchroniseur } from '../../../client/sync/synchroniseur.js';
import { creerDepotMemoire } from './depot-memoire.js';

export function evenement(surcharge = {}) {
  return {
    question: 'Q-000001', mode: 'campagne', niveau: 'NIV-0001', partie: 'pabcde1234', questionsDeLaPartie: 10, resultat: 1,
    reponseDonnee: 'Réponse A', temps: 2400, reponsesProposees: 2, certitude: '', reTest: false, modeTest: false, ...surcharge,
  };
}

// Faux serveur : dernier numéro reçu par installation, comme le lot 308.
export function fauxServeur() {
  const s = { appels: [], nouveaux: [], derniers: {}, elo: null, versionContenu: 37, motifDe: () => null, avant: null, apres: null };
  s.appeler = async (action, corps, options) => {
    s.appels.push({ action, corps: structuredClone(corps), options });
    if (s.avant) {
      const rendu = await s.avant(s.appels.length);
      if (rendu) return rendu;
    }
    const resultats = corps.elements.map((e) => {
      const numero = Number(e.id.split('-')[1]);
      if (numero <= (s.derniers[corps.installation] ?? 0)) return { id: e.id, statut: 'deja_recu' };
      s.derniers[corps.installation] = numero;
      const motif = s.motifDe(e);
      if (motif) return { id: e.id, statut: 'refuse', motif };
      s.nouveaux.push(e);
      return { id: e.id, statut: 'accepte' };
    });
    if (s.apres) await s.apres(s.appels.length);
    return { ok: true, recuLe: '2027-01-12T14:03:22.000Z', resultats, elo: s.elo, versionContenu: s.versionContenu };
  };
  return s;
}

export async function monde({ depot, ...surcharge } = {}) {
  const m = {
    depot: depot ?? (await creerDepotMemoire()), serveur: fauxServeur(), compte: 'compte-A', session: 'compte-A', enLigne: true,
    plans: [], annules: 0, sessionsInvalides: 0, rechargements: 0, emis: [], graine: 0,
  };
  const synchroniseur = creerSynchroniseur({
    depot: m.depot,
    appelerServeur: (...a) => m.serveur.appeler(...a),
    sessionCourante: () => (m.session ? { jeton: 'jeton', idCompte: m.session } : null),
    compteCourant: () => m.compte,
    versionContenuLocale: () => 37,
    demanderRechargementDuContenu: () => { m.rechargements += 1; },
    signalerSessionInvalide: () => { m.sessionsInvalides += 1; },
    estEnLigne: () => m.enLigne,
    maintenant: () => '2027-01-12T14:03:20.000Z',
    planifier: (fn, secondes) => m.plans.push({ fn, secondes }),
    annuler: () => { m.annules += 1; },
    octetsAleatoires: (n) => { m.graine += 1; return Uint8Array.from({ length: n }, (_, i) => i * 7 + m.graine); },
    avecVerrouOnglets: (fn) => fn(),
    ...surcharge,
  });
  for (const nom of ['file-changee', 'sync-terminee']) synchroniseur.evenements.addEventListener(nom, () => m.emis.push(nom));
  m.s = synchroniseur;
  m.jouer = async (n, champs = {}) => {
    for (let i = 0; i < n; i += 1) await synchroniseur.mettreEnFile(evenement(champs));
  };
  m.demarrage = await synchroniseur.demarrer();
  return m;
}
