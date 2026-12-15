// Doublures des tests du lot 303 : stockage en mémoire, horloge, Carnet Réa, navigator.credentials. Données fictives seulement.
export const JETON_A = 'jeton-fictif-A'.padEnd(45, 'x');
export const MOT_DE_PASSE = 'mot-de-passe-fictif';
export const UTILISATEUR_A = { id: 'compte-A', username: 'prenom.a', prenom: 'Prénom A', nom: 'Nom A' };

// Objet en mémoire de même interface que localStorage.
export function stockageEnMemoire(valeurs = {}) {
  const m = new Map(Object.entries(valeurs));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    cles: () => [...m.keys()],
    valeurs: () => [...m.values()],
    m,
  };
}

// Doublure de Carnet Réa : `reponses` est une fonction (requete) → réponse ou erreur à lever.
export function carnetReaFictif(reponses) {
  const requetes = [];
  const appeler = async (requete, options) => {
    requetes.push({ requete, options });
    const r = reponses(requete);
    if (r instanceof Error) throw r;
    return r;
  };
  return { appeler, requetes };
}

export function rejetReseau(code = 'reseau') {
  const e = new Error(code);
  e.code = code;
  return e;
}

export const reponseDeConnexion = (extra = {}) => ({ ok: true, token: JETON_A, user: UTILISATEUR_A, mustChange: false, ...extra });

// Écouteur de `storage` simulé : `declencher({ key, newValue })`.
export function pageFictive() {
  const ecouteurs = new Set();
  return {
    addEventListener: (nom, fn) => nom === 'storage' && ecouteurs.add(fn),
    removeEventListener: (nom, fn) => ecouteurs.delete(fn),
    declencher: (evenement) => ecouteurs.forEach((fn) => fn(evenement)),
  };
}
